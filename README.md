# selfceleb

**AI 기반 Instagram 게시물 자동 준비 앱**

하루 동안 촬영한 사진을 밤 시간에 모아, 벤치마킹 대상 인플루언서의 톤·분위기에 맞춰 AI가 사진을 선별·편집하고 캡션을 작성해 Instagram 게시물 초안을 자동으로 준비해 주는 React Native 앱입니다. iOS 우선, Expo 기반, Supabase 백엔드.

## 모노레포 구조

```
selfceleb/
├─ apps/
│  ├─ mobile/           # React Native (Expo dev client), iOS 우선
│  └─ worker/           # Node AI 오케스트레이션 서비스 (Hono, pg-boss, node-cron)
├─ packages/
│  ├─ shared/           # 공유 타입·enum·DTO (모바일·워커 공용)
│  └─ config/           # tsconfig·eslint 베이스 설정
├─ supabase/            # 데이터베이스 마이그레이션·설정
└─ docs/
   ├─ SPEC.md           # 전체 기능·설계 사양
   └─ Scaffolding.md    # M0 스캐폴드 설계
```

## 설계·아키텍처

- **상세 설계**: [docs/SPEC.md](docs/SPEC.md) — 전체 기능 요구사항, 시나리오, 데이터 모델
- **스캐폴드 설계**: [docs/Scaffolding.md](docs/Scaffolding.md) — M0 기반 모노레포 구조, Supabase 스키마, 로컬 개발 가이드

## 로컬 개발 런북

### 초기 설정

**1. 의존성 설치**

```bash
# 워크트리에서 개발할 경우, 메인 워크스페이스 node_modules를 심링크로 재사용:
ln -s ../../../node_modules apps/mobile/node_modules
ln -s ../../../node_modules apps/worker/node_modules

# 또는 새로 설치 (권장되지 않음):
pnpm install
```

**2. 환경변수 설정**

각 앱의 `.env.example`을 복사해 `.env` 파일 생성:

```bash
# Worker (서버)
cp apps/worker/.env.example apps/worker/.env
# 필수: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, META_APP_ID 등

# Mobile (클라이언트)
cp apps/mobile/.env.example apps/mobile/.env
# 필수: SUPABASE_URL, SUPABASE_ANON_KEY
# 주의: Worker의 서버 시크릿(ANTHROPIC_API_KEY, META_APP_SECRET)은 절대 포함 금지
```

**3. Supabase 로컬 스택 시작 (선택)**

```bash
cd supabase
supabase start
# Docker 필요. 마이그레이션은 자동 적용됨.
```

### 개발 서버 실행

**Worker (Node API + 큐 + 스케줄러)**

```bash
# 포트 충돌 주의! 기본 포트 다르게 설정
WORKER_PORT=3001 pnpm --filter @selfceleb/worker dev

# 또는 따로 검증
pnpm --filter @selfceleb/worker typecheck
pnpm --filter @selfceleb/worker test
```

**Mobile (Expo, iOS)**

```bash
# 필요시 의존성 수정
npx expo install --fix

# iOS 시뮬레이터 실행 (HTTPS 필수)
pnpm --filter @selfceleb/mobile ios

# 타입 검사 / 테스트
pnpm --filter @selfceleb/mobile typecheck
pnpm --filter @selfceleb/mobile test
```

**공유 패키지 및 린트**

```bash
# 전체 린트
pnpm lint

# shared 타입체크
pnpm --filter @selfceleb/shared exec tsc --noEmit
```

### 개발 팁

- **HTTPS 인증서**: 로컬 dev 서버(특히 OAuth 콜백)는 HTTPS 필수. 인증서가 없으면 `mkcert` 또는 자체 서명 인증서 발급.
- **포트 충돌**: 이미 3000번대 포트가 사용 중이면, 환경변수로 다른 포트 지정 (예: `WORKER_PORT=3002`).
- **Supabase 로컬 vs 클라우드**: 로컬 스택 사용 시 마이그레이션 자동 적용. 클라우드 사용 시 `supabase/migrations/` 확인.
- **환경변수 보관 정책**:
  - Mobile: 클라이언트 노출 안전한 키만 (SUPABASE_ANON_KEY)
  - Worker: 모든 시크릿 보관 (SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, META 토큰)
  - 절대 mobile 번들에 worker 시크릿 포함하지 말 것!

### 검증 / 배포 전 체크리스트

```bash
# 1. 린트
pnpm lint

# 2. 타입 검사 (shared + worker)
pnpm --filter @selfceleb/shared exec tsc --noEmit
pnpm --filter @selfceleb/worker exec tsc --noEmit

# 3. 테스트 (worker)
pnpm --filter @selfceleb/worker test

# 4. CI 시뮬레이션 (아래 .github/workflows/ci.yml 참고)
pnpm lint && \
  pnpm --filter @selfceleb/shared --filter @selfceleb/worker exec tsc --noEmit && \
  pnpm --filter @selfceleb/worker test
```

## 기여 가이드

1. **스펙 우선**: 기능 구현 전 [docs/SPEC.md](docs/SPEC.md)에서 요구사항 확인
2. **테스트 작성**: 구현 전 실패 테스트 작성 (TDD)
3. **코드 컨벤션**: [docs/Scaffolding.md §2](docs/Scaffolding.md) 및 `.eslintrc` 참고
4. **커밋·PR**: 이슈 번호 포함 브랜치(`feature/NDRIVESUS-XXXXX-...`) → PR(`@me` assignee)
