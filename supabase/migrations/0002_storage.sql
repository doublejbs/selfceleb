-- selfceleb M0 Storage 설정
-- 출처: docs/Scaffolding.md §4.4 / SPEC §11.1
-- 사진 바이너리는 photos 버킷(private)에 보관하고, 공개 노출은 서명 URL로만 한다.
-- 경로 규약: {user_id}/{date_key}/candidates/{candidate_id}, {user_id}/{date_key}/media/{media_id}/{original|edited}

-- =====================================================================
-- 1. 버킷 (private)
-- =====================================================================
-- public=false → 익명 직접 접근 불가. 게시/미리보기는 서명 URL을 발급해 사용.
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

-- =====================================================================
-- 2. Storage RLS 정책 (소유자 전용)
-- =====================================================================
-- 객체 이름(name)의 첫 폴더가 본인 uid인 객체만 read/write 허용.
-- storage.foldername(name) 은 경로를 폴더 배열로 분해한다(1-기반 인덱스).
-- storage.objects 테이블은 기본적으로 RLS가 활성화되어 있다.
-- 공개(public) 정책은 만들지 않는다 — 공개 노출은 서명 URL로만 처리.

-- 조회: 본인 폴더 객체만.
create policy "own photos select" on storage.objects
  for select
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 업로드: 본인 폴더 경로로만 생성 가능.
create policy "own photos insert" on storage.objects
  for insert
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 수정: 본인 폴더 객체만(USING = 대상 행 가시성, WITH CHECK = 변경 후 제약).
create policy "own photos update" on storage.objects
  for update
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 삭제: 본인 폴더 객체만(사용자 데이터 즉시 삭제 요청 지원, F11.2).
create policy "own photos delete" on storage.objects
  for delete
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
