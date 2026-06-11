-- selfceleb M0 초기 스키마
-- 출처: docs/Scaffolding.md §4 (확장 · enum · 테이블 · 인덱스 · RLS)
-- 설계 원칙:
--   - 자식 테이블에 user_id를 비정규화해 RLS를 단순화(소유자 = auth.uid()).
--   - Worker는 서비스 롤 키로 접속해 RLS를 우회하고 모든 사용자 작업을 처리한다.
-- 식별자는 Postgres 표준 snake_case(앱의 PascalCase 규칙은 TS 소스에만 적용).

-- =====================================================================
-- 1. 확장
-- =====================================================================

-- gen_random_uuid() 제공. UUID 기본키에 사용.
create extension if not exists pgcrypto;

-- pg_cron(EOD 대안 스케줄 경로용)은 별도 선택 마이그레이션(0003_pg_cron_optional.sql)로 분리했다.
-- 일부 환경에서 pg_cron 생성이 실패해 init 전체가 롤백되는 위험을 제거하기 위함이다.
-- 기본 스케줄은 Worker의 node-cron이며, 이 init 마이그레이션은 pg_cron에 의존하지 않는다.

-- =====================================================================
-- 2. Enum (§4.1)
-- =====================================================================
-- 주의: create type 은 if not exists 를 지원하지 않으므로 마이그레이션에서 그대로 선언한다.

-- IG 프로 계정 유형(PERSONAL은 연동 차단 → enum에 포함하지 않음).
create type account_type as enum ('BUSINESS', 'CREATOR');

-- 게시 모드(검토 후 게시 / 완전 자동).
create type post_mode as enum ('REVIEW', 'AUTO');

-- 앱 언어. MVP는 한국어. 확장 여지 있음.
create type app_language as enum ('KO');

-- 하루 단위 작업의 상태머신(Realtime 구독 대상). SPEC §4.3 상태 전이 반영.
create type job_state as enum (
  'COLLECTING', 'UPLOADING', 'PROCESSING', 'READY', 'EDITING',
  'PUBLISHING', 'PUBLISHED', 'UPLOAD_FAILED', 'PROCESSING_FAILED', 'PUBLISH_FAILED'
);

-- 후보 사진 상태.
create type candidate_status as enum ('PENDING', 'UPLOADED', 'SELECTED', 'REJECTED');

-- 게시 결과 상태.
create type publish_status as enum ('PENDING', 'SUCCESS', 'FAILED');

-- 대화형 수정 메시지 역할.
create type chat_role as enum ('USER', 'ASSISTANT');

-- =====================================================================
-- 3. 테이블 (§4.2)
-- =====================================================================

-- 사용자 설정 (auth.users 1:1). PK가 곧 소유자 user_id.
create table user_settings (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  eod_time         time not null default '22:00',
  timezone         text not null default 'Asia/Seoul',
  post_mode        post_mode not null default 'REVIEW',
  language         app_language not null default 'KO',
  upload_wifi_only boolean not null default true,
  max_candidates   int not null default 30,   -- §15.2 N (후보 상한)
  final_count      int not null default 5,     -- §15.2 K (최종 선택 장수)
  updated_at       timestamptz not null default now()
);

-- 연동된 IG 프로 계정 (MVP: 사용자당 1개).
create table ig_accounts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  ig_user_id      text not null,
  username        text,
  account_type    account_type not null,        -- PERSONAL은 연동 차단(F1.3)
  token_secret_id uuid not null,                 -- Supabase Vault 시크릿 참조(원문 토큰 비저장)
  connected_at    timestamptz not null default now(),
  unique (user_id)
);

-- 벤치마킹 톤 프로필.
create table tone_profiles (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  source_username text not null,
  profile         jsonb not null,                -- ToneProfile 구조(§5.3)
  ref_image_urls  text[] not null default '{}',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- 하루 단위 작업(파이프라인 상태머신 보유 = Realtime 구독 대상).
create table daily_jobs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  date_key   date not null,
  state      job_state not null default 'COLLECTING',
  error      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date_key)   -- EOD 처리 멱등성 보장
);

-- 업로드된 후보 사진.
create table candidates (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  job_id         uuid not null references daily_jobs(id) on delete cascade,
  storage_path   text not null,                  -- photos 버킷 경로
  exif_taken_at  timestamptz,
  prefilter_score real,
  status         candidate_status not null default 'PENDING',
  created_at     timestamptz not null default now()
);

-- 초안(작업당 1개).
create table drafts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  job_id     uuid not null references daily_jobs(id) on delete cascade unique,
  caption    text,
  hashtags   text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 선택·편집된 미디어(순서 포함).
create table media (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  draft_id      uuid not null references drafts(id) on delete cascade,
  candidate_id  uuid references candidates(id) on delete set null,
  original_path text not null,
  edited_path   text,                            -- 편집 전엔 null(NoOp)
  vision_score  real,
  edit_params   jsonb,
  position      int not null,
  created_at    timestamptz not null default now()
);

-- 게시 결과.
create table publish_records (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  draft_id     uuid not null references drafts(id) on delete cascade,
  ig_media_id  text,
  permalink    text,
  status       publish_status not null default 'PENDING',
  error        text,
  published_at timestamptz,
  created_at   timestamptz not null default now()
);

-- 대화형 수정 메시지.
create table chat_messages (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  draft_id   uuid not null references drafts(id) on delete cascade,
  role       chat_role not null,
  content    text not null,
  tool_calls jsonb,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- 4. 인덱스 (§4.2)
-- =====================================================================

create index on candidates (job_id);
create index on media (draft_id);
create index on chat_messages (draft_id);
create index on daily_jobs (user_id, date_key);

-- =====================================================================
-- 5. RLS 활성화 (§4.3) — 9개 public 테이블 전부
-- =====================================================================

alter table user_settings   enable row level security;
alter table ig_accounts     enable row level security;
alter table tone_profiles   enable row level security;
alter table daily_jobs      enable row level security;
alter table candidates      enable row level security;
alter table drafts          enable row level security;
alter table media           enable row level security;
alter table publish_records enable row level security;
alter table chat_messages   enable row level security;

-- =====================================================================
-- 6. RLS 정책 (소유자 전용) — 전 테이블 동일 패턴 "own rows"
-- =====================================================================
-- user_settings는 PK가 user_id, 나머지 자식 테이블은 비정규화된 user_id 컬럼 기준.
-- Worker는 서비스 롤 키로 접속하므로 RLS를 우회한다(정책 영향 없음).

create policy "own rows" on user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows" on ig_accounts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows" on tone_profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows" on daily_jobs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows" on candidates
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows" on drafts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows" on media
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows" on publish_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own rows" on chat_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =====================================================================
-- 7. 민감 컬럼 보호 — ig_accounts.token_secret_id (§4.3)
-- =====================================================================
-- Vault 시크릿 참조는 클라이언트(anon/authenticated)에 노출될 필요가 없다.
-- 컬럼 단위 select 권한을 회수해, RLS로 행이 보이더라도 이 컬럼만은 클라이언트가 읽지 못하게 한다.
-- (Worker의 서비스 롤은 별도 롤이라 영향받지 않는다.)
-- 주의: SELECT * 쿼리는 권한 없는 컬럼 포함 시 에러가 나므로, 클라이언트는 명시적 컬럼 목록으로 조회해야 한다.
revoke select (token_secret_id) on ig_accounts from anon, authenticated;
