-- selfceleb pg_cron 확장 (선택 마이그레이션)
-- 출처: docs/Scaffolding.md §4.5 / §3 (EOD 스케줄러)
--
-- 이 마이그레이션은 "선택(optional)"이며 EOD 스케줄의 대안 경로(pg_cron + pg_net → Worker 웹훅)용이다.
-- 기본 스케줄은 Worker의 node-cron이므로 이 확장 없이도 시스템은 정상 동작한다.
-- pg_cron을 지원하지 않는 환경(일부 로컬 스택·관리형 권한 제약)에서는 이 줄이 실패할 수 있다.
-- 그래서 init(0001)에서 분리했다 — 실패해도 핵심 스키마 마이그레이션이 롤백되지 않게 하기 위함이다.
-- 대안 경로를 쓰지 않는다면 이 마이그레이션을 적용하지 않아도 된다.

create extension if not exists pg_cron;
