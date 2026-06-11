# M0 기반 설계 (Scaffolding)

> 상태: **초안 (논의용)** · 기준 스펙: [SPEC.md](./SPEC.md)
> M0의 목표는 **빈 모노레포 → 인증·DB·스키마·스캐폴드가 갖춰진 개발 가능 상태**다. 기능 구현(M1+)은 이 위에서 진행한다.

---

## 1. M0 산출물

- pnpm 모노레포(앱/워커/공유 패키지) 골격.
- 공유 타입·enum 패키지(`packages/shared`).
- Supabase 프로젝트 + 1차 마이그레이션(enum·테이블·RLS·스토리지·확장).
- `apps/worker` 스캐폴드(HTTP API + 큐 + 스케줄러 + 외부 클라이언트 스텁).
- `apps/mobile` 스캐폴드(Expo dev client, iOS, Supabase 인증, 기본 내비게이션).
- 린트/타입체크/테스트/CI 기본 설정 + 로컬 개발 런북.
- Meta 개발자 앱·심사 트랙 착수(코드와 병렬).

---

## 2. 모노레포 구조

```
selfceleb/
├─ pnpm-workspace.yaml
├─ package.json                  # 루트 스크립트(lint/test/typecheck/dev)
├─ apps/
│  ├─ mobile/                    # Expo (dev client), iOS 우선
│  │  └─ src/                    # PascalCase 파일, index.ts 금지
│  └─ worker/                    # Node + TS(tsx 런타임, emit 없음): HTTP API(Hono) + pg-boss + node-cron
│     └─ src/
│        ├─ Api/                 # 라우트 핸들러
│        ├─ Pipeline/            # 선별→편집→캡션 오케스트레이션
│        ├─ Providers/           # Llm / ImageEditing / InstagramGraph 클라이언트
│        ├─ Queue/               # pg-boss 작업 정의·소비자
│        └─ Scheduler/           # node-cron EOD 트리거
├─ packages/
│  ├─ shared/                    # 공유 타입·enum·DTO (앱·워커 공용)
│  │  └─ src/
│  │     ├─ enums/               # JobState.ts, PostMode.ts ... (string enum, 파일당 1개)
│  │     └─ types/               # ToneProfile.ts, ImageEditingProvider.ts, Dto/*.ts
│  └─ config/                    # tsconfig·eslint 베이스
├─ supabase/
│  ├─ migrations/                # SQL 마이그레이션
│  └─ config.toml
└─ docs/
   ├─ SPEC.md
   └─ Scaffolding.md
```

- **툴링**: pnpm workspaces(모노레포), TypeScript 프로젝트 레퍼런스, ESLint/Prettier 공통(`packages/config`). 캐싱이 필요해지면 Turborepo 추가(M0엔 불필요).
- **컨벤션**: 소스 파일 PascalCase, `index.ts` 금지, 화살표 함수, string enum은 별도 파일, re-export 금지(글로벌 규칙 준수).

---

## 3. 런타임 데이터 흐름 (구체화)

스펙 §6을 구체적 요청 경로로 확정. **모바일은 Supabase와 직접(인증·Realtime·Storage 업로드), 파이프라인 액션은 Worker API**로 분리.

```
1) 인증        Mobile ──(Supabase Auth)──▶ JWT 획득
2) IG 연동     Mobile ──(Facebook OAuth)──▶ Worker /ig/connect ──▶ 토큰 Vault 저장
3) 후보 업로드  Mobile ─(서명 업로드 URL)─▶ Supabase Storage(photos/{uid}/{date}/…)
              Mobile ──▶ Worker /jobs/:dateKey/candidates (메타데이터 등록)
4) 처리        Worker(스케줄러/요청) ─enqueue▶ pg-boss "prepare-draft"
              소비자: 2차 선별(Claude Vision) → 편집(NoOp/M4) → 캡션(Claude)
              결과를 daily_jobs/drafts/media 에 기록, state 갱신
5) 진행/검토   Mobile ─(Supabase Realtime 구독: daily_jobs.state)─▶ 실시간 반영
6) 대화 수정   Mobile ──▶ Worker /drafts/:id/chat (Claude tool use → 액션 적용)
7) 게시        Mobile ──▶ Worker /drafts/:id/publish
              Worker: 편집본 서명 공개 URL 발급 → Graph API 컨테이너→publish
              결과를 publish_records 기록, state=PUBLISHED
```

- **인증 경계**: Worker는 모바일이 보낸 Supabase JWT를 검증(JWKS). 무거운 작업·시크릿(서비스 롤 키, Anthropic 키, Meta 토큰)은 Worker 전용.
- **EOD 스케줄러**: Worker의 node-cron이 1분 간격으로 "현재 시각이 사용자 tz의 `eod_time`에 해당 + 오늘 작업이 종료 상태 아님"인 사용자를 찾아 `prepare-draft` enqueue. 멱등성은 `daily_jobs(user_id,date_key)` 유니크로 보장. (대안: pg_cron + pg_net → Worker 웹훅.)

---

## 4. Supabase 스키마 (1차 마이그레이션 설계)

> Postgres enum + RLS + Storage. 자식 테이블에 `user_id`를 비정규화해 RLS를 단순화(소유자=`auth.uid()`). Worker는 서비스 롤로 RLS 우회.

### 4.1 확장 · Enum

```sql
create extension if not exists pgcrypto;   -- gen_random_uuid
-- pg_cron은 별도 선택 마이그레이션(0003_pg_cron_optional.sql)로 분리 — 미지원 환경에서 init 전체 롤백 방지.

create type account_type     as enum ('BUSINESS','CREATOR');
create type post_mode        as enum ('REVIEW','AUTO');
create type app_language      as enum ('KO');                 -- 확장 여지
create type job_state        as enum (
  'COLLECTING','UPLOADING','PROCESSING','READY','EDITING',
  'PUBLISHING','PUBLISHED','UPLOAD_FAILED','PROCESSING_FAILED','PUBLISH_FAILED'
);
create type candidate_status as enum ('PENDING','UPLOADED','SELECTED','REJECTED');
create type publish_status   as enum ('PENDING','SUCCESS','FAILED');
create type chat_role        as enum ('USER','ASSISTANT');
```

### 4.2 테이블

```sql
-- 사용자 설정 (auth.users 1:1)
create table user_settings (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  eod_time       time        not null default '22:00',
  timezone       text        not null default 'Asia/Seoul',
  post_mode      post_mode   not null default 'REVIEW',
  language       app_language not null default 'KO',
  upload_wifi_only boolean    not null default true,
  max_candidates int         not null default 30,   -- §15.2 N
  final_count    int         not null default 5,    -- §15.2 K
  updated_at     timestamptz not null default now()
);

-- 연동된 IG 프로 계정 (MVP: 사용자당 1개)
create table ig_accounts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  ig_user_id    text not null,
  username      text,
  account_type  account_type not null,             -- PERSONAL은 연동 차단(F1.3)
  token_secret_id uuid not null,                    -- Supabase Vault 시크릿 참조
  connected_at  timestamptz not null default now(),
  unique (user_id)
);

-- 벤치마킹 톤 프로필
create table tone_profiles (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  source_username text not null,
  profile        jsonb not null,                    -- ToneProfile 구조(§5.3)
  ref_image_urls text[] not null default '{}',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- 하루 단위 작업(파이프라인 상태머신 보유 = Realtime 구독 대상)
create table daily_jobs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  date_key   date not null,
  state      job_state not null default 'COLLECTING',
  error      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date_key)
);

-- 업로드된 후보 사진
create table candidates (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  job_id         uuid not null references daily_jobs(id) on delete cascade,
  storage_path   text not null,                     -- photos 버킷 경로
  exif_taken_at  timestamptz,
  prefilter_score real,
  status         candidate_status not null default 'PENDING',
  created_at     timestamptz not null default now()
);

-- 초안(작업당 1개)
create table drafts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  job_id     uuid not null references daily_jobs(id) on delete cascade unique,
  caption    text,
  hashtags   text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 선택·편집된 미디어(순서 포함)
create table media (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  draft_id      uuid not null references drafts(id) on delete cascade,
  candidate_id  uuid references candidates(id) on delete set null,
  original_path text not null,
  edited_path   text,                               -- 편집 전엔 null(NoOp)
  vision_score  real,
  edit_params   jsonb,
  position      int not null,
  created_at    timestamptz not null default now()
);

-- 게시 결과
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

-- 대화형 수정 메시지
create table chat_messages (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  draft_id   uuid not null references drafts(id) on delete cascade,
  role       chat_role not null,
  content    text not null,
  tool_calls jsonb,
  created_at timestamptz not null default now()
);

create index on candidates (job_id);
create index on media (draft_id);
create index on chat_messages (draft_id);
create index on daily_jobs (user_id, date_key);
```

### 4.3 RLS (소유자 전용)

```sql
alter table user_settings   enable row level security;
alter table ig_accounts     enable row level security;
alter table tone_profiles   enable row level security;
alter table daily_jobs      enable row level security;
alter table candidates      enable row level security;
alter table drafts          enable row level security;
alter table media           enable row level security;
alter table publish_records enable row level security;
alter table chat_messages   enable row level security;

-- 각 테이블 공통 패턴(예: daily_jobs). 나머지도 동일하게 user_id 기준.
create policy "own rows" on daily_jobs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- ig_accounts.token_secret_id 등 민감 컬럼은 클라이언트에서 select되지 않도록
-- 컬럼 권한/뷰로 추가 제한(설계 시 확정).
```

> Worker는 **서비스 롤 키**로 접속해 RLS를 우회하고 모든 사용자 작업을 처리한다.

### 4.4 Storage

- 버킷 `photos` (**private**). 경로: `{user_id}/{date_key}/candidates/{candidate_id}`, `.../media/{media_id}/{original|edited}`.
- Storage RLS: 경로 prefix가 `auth.uid()`인 객체만 사용자 읽기/쓰기. 공개 노출은 **서명 URL로만**.
- 게시용 서명 공개 URL: Meta 서버가 컨테이너 생성 중 가져가야 하므로 TTL을 넉넉히(**~1시간**) 두고, 게시 확정 후 폐기. (스펙 §15.2의 15분은 일반 미리보기용, 게시용은 1h로 분리.)

### 4.5 스케줄/큐

- **pg-boss**가 사용하는 큐 스키마는 Worker 기동 시 자동 생성(동일 Postgres). 별도 Redis 불필요.
- 스케줄은 §3의 node-cron(worker) 경로 채택. pg_cron은 별도 선택 마이그레이션 `0003_pg_cron_optional.sql`로 분리(대안 경로용, 미지원 환경에선 스킵).

---

## 5. 공유 타입 · 인터페이스 (`packages/shared`)

string enum은 파일당 1개(글로벌 규칙). DB enum과 1:1 매핑.

```ts
// enums/JobState.ts
export enum JobState {
  COLLECTING = 'COLLECTING',
  UPLOADING = 'UPLOADING',
  PROCESSING = 'PROCESSING',
  READY = 'READY',
  EDITING = 'EDITING',
  PUBLISHING = 'PUBLISHING',
  PUBLISHED = 'PUBLISHED',
  UPLOAD_FAILED = 'UPLOAD_FAILED',
  PROCESSING_FAILED = 'PROCESSING_FAILED',
  PUBLISH_FAILED = 'PUBLISH_FAILED',
}

// enums/PostMode.ts   → REVIEW | AUTO
// enums/AccountType.ts → BUSINESS | CREATOR
// enums/CandidateStatus.ts, PublishStatus.ts, ChatRole.ts (동일 패턴)
```

```ts
// types/ToneProfile.ts — 벤치마킹 분석 결과(F2.3)
export interface ToneProfile {
  sourceUsername: string;
  voice: string;            // 어조·문체 요약
  themes: string[];         // 주제·소재
  hashtagStyle: {
    typical: string[];
    countRange: [number, number];
  };
  emojiDensity: EmojiDensity; // enums/EmojiDensity.ts (string enum)
  captionLength: { minChars: number; maxChars: number };
  moodKeywords: string[];   // 색감·무드 디스크립터(편집·캡션 공용)
  referenceImageUrls: string[];
}
```

```ts
// types/ImageEditingProvider.ts — M4 격리 지점(그 전엔 NoOp)
export interface EditRequest {
  sourceUrl: string;
  toneProfile: ToneProfile;
  referenceImageUrls?: string[];
  strength?: number;        // 0~1 편집 강도
}

export interface EditResult {
  editedUrl: string;
  params: Record<string, unknown>;
}

export interface ImageEditingProvider {
  edit: (req: EditRequest) => Promise<EditResult>;
}

// Providers/NoOpImageEditingProvider.ts (M0~M3): sourceUrl을 그대로 반환
```

- LLM 호출은 **Anthropic SDK(Claude)** 래퍼로 격리(`Providers/LlmClient`). 모델 ID는 구현 시 핀 고정(캡션·대화·톤 분석 / Vision 선별).
- Instagram Graph는 `Providers/InstagramGraphClient`로 격리(게시·Business Discovery).

---

## 6. 환경변수 · 시크릿

| 키 | 위치 | 용도 |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | mobile | 인증·Realtime·Storage |
| `SUPABASE_SERVICE_ROLE_KEY` | **worker 전용** | RLS 우회 작업 |
| `SUPABASE_JWT_JWKS_URL` | worker | 모바일 JWT 검증 |
| `ANTHROPIC_API_KEY` | **worker 전용** | Claude |
| `META_APP_ID`, `META_APP_SECRET`, `META_REDIRECT_URI` | **worker 전용** | Facebook OAuth / Graph |
| `DATABASE_URL` | worker | pg-boss(직접 Postgres) |

> 시크릿은 절대 mobile 번들에 포함하지 않는다. IG/FB 토큰은 Supabase Vault에 저장하고 `token_secret_id`만 참조.

---

## 7. 테스트 전략 (테스트 우선 원칙)

- **worker**: Vitest. 파이프라인 단계·프로바이더는 인터페이스 모킹으로 단위 테스트. Supabase는 로컬 스택(`supabase start`)으로 통합 테스트.
- **mobile**: Jest + React Native Testing Library(상태 훅·뷰). E2E는 추후 Maestro.
- M1+ 각 기능은 **AC(스펙) → 실패 테스트 작성 → 서브에이전트 구현 → 검증(lint/tsc/test) → 2단계 리뷰** 순서.

---

## 8. 로컬 개발 런북 (글로벌 규칙 반영)

- 워크트리에서 띄울 때 `node_modules`는 메인 워크스페이스에서 **심링크 연결**(새 설치 금지).
- 이미 떠 있는 dev 서버와 **포트 충돌 금지**(다른 포트 사용).
- 로컬 dev 서버는 **HTTPS**로 기동(인증서 없으면 먼저 발급).
- Supabase는 로컬 스택 또는 클라우드 프로젝트 선택. OAuth 리다이렉트는 HTTPS 필요.

---

## 9. M0 작업 체크리스트 (구현 단계에서 수행)

1. pnpm 모노레포 + `packages/config`(tsconfig/eslint) 초기화.
2. `packages/shared`: enum·ToneProfile·ImageEditingProvider·DTO 정의.
3. `supabase/`: init + 1차 마이그레이션(§4: 확장·enum·테이블·RLS·Storage).
4. `apps/worker`: Hono API 골격 + pg-boss + node-cron + Supabase/Anthropic/Graph 클라이언트 스텁 + NoOp 편집 프로바이더.
5. `apps/mobile`: Expo dev client(iOS) + Supabase 인증 + 기본 내비게이션 + 환경설정.
6. 린트/타입체크/테스트/CI 기본 + 로컬 런북 적용.
7. (병렬) Meta 개발자 앱 생성·권한 신청·비즈니스 인증 착수.

---

## 10. M0 확인 필요한 소소한 선택 (제안값, 이의 없으면 채택)

1. Worker HTTP 프레임워크: **Hono**(TS 네이티브·경량). 대안 Fastify.
2. 스케줄러: **node-cron(worker)**. 대안 pg_cron+pg_net.
3. worker 테스트 러너: **Vitest**. 대안 Jest.
4. IG 계정: **사용자당 1개(MVP)**.
5. 토큰 저장: **Supabase Vault** + 참조 컬럼.
6. 게시용 서명 URL TTL: **~1시간**(미리보기용 15분과 분리).
