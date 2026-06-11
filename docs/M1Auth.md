# M1 설계 — 인증 · Instagram 연동 (SPEC F1)

> 상태: **초안(논의용)** · 기준: [SPEC.md](./SPEC.md) F1/§10, [Scaffolding.md](./Scaffolding.md)
> M0 스캐폴드의 인증/연동 스텁을 실제 동작으로 채운다.

## 1. 범위 (이번 증분)

- 앱 인증: Supabase **이메일 OTP** 로그인(모바일).
- worker **Supabase JWT 검증**(`AuthMiddleware`) — 보호 라우트 활성화.
- **Instagram 연동 백엔드**: OAuth code → 토큰 교환 → 프로 계정 조회 → **계정 유형 검증(F1.3)** → Vault 저장 → `ig_accounts` upsert.
- API: `POST /ig/connect`, `GET /ig/status`.
- 모바일: 로그인 화면 + IG 연동 플로우 + 개인 계정 안내(다음 단계).

### 검증 정책 (M0와 동일)
- worker는 **단위 테스트로 완전 검증**(jose 로컬 키쌍, Graph/Supabase 목).
- **이연(라이브)**: 실제 Meta OAuth/디스커버리, Vault 실호출, 모바일 E2E — Meta 앱 심사·자격증명 확보 후.

## 2. 결정

| 항목 | 결정 | 비고 |
|---|---|---|
| 앱 인증 방식 | 이메일 OTP | `signInWithOtp` → `verifyOtp`. 딥링크 불필요. Apple/Google은 후속(App Store 대비). |
| JWT 검증 | `jose` + JWKS | `createRemoteJWKSet({SUPABASE_URL}/auth/v1/.well-known/jwks.json)` + `jwtVerify(issuer={SUPABASE_URL}/auth/v1, audience='authenticated')`. 키 리졸버 주입 가능(테스트 hermetic). HS256 시크릿 방식은 대체 경로 주석. |
| Meta 연동 타입 | `InstagramGraphClient`로 격리 | 가정 경로 = "Instagram API with Instagram Login"(프로 계정·게시·디스커버리). 실제 엔드포인트·스코프는 **심사 단계 확정** → 클라이언트 내부 `TODO(M-review)`. M1 검증 코드를 막지 않음. |
| 토큰 저장 | Supabase Vault | `vault.create_secret` → `ig_accounts.token_secret_id`. 실호출은 플래그. |

## 3. API 계약

```
POST /ig/connect   (authed)
  req:  { code: string, redirectUri: string }
  200:  { igUserId: string, username: string, accountType: 'BUSINESS'|'CREATOR' }
  422:  { error: 'NOT_PROFESSIONAL', message }      // F1.3: 개인 계정
  401:  인증 실패 / 5xx: 교환·저장 실패

GET  /ig/status    (authed)
  200:  { connected: boolean, accountType?, username? }
```

DTO: `packages/shared/src/types/Dto/{IgConnectRequest,IgConnectResponse,IgStatusResponse}.ts` (subpath export `./types/Dto/*` 추가).

## 4. 흐름

- **로그인**: 모바일 `signInWithOtp({email})` → 코드 입력 → `verifyOtp` → 세션(JWT).
- **IG 연동**: 모바일 `expo-auth-session`으로 Meta OAuth → `code` 획득 → JWT 포함해 worker `POST /ig/connect`.
- **worker `IgConnectService`**: 토큰 교환 → `getProfessionalAccount` → null이면 `NotProfessionalError`(422) → 아니면 Vault 저장 → `ig_accounts` upsert → 응답.
- **개인 계정**: 422 → 모바일에서 "프로 계정 전환 안내".

## 5. 테스트 (우선 작성)

- `AuthMiddleware`: 유효 토큰 → userId 세팅·통과 / 만료 / 위조 서명 / Bearer 누락 → 401. (jose 로컬 ES256 키 주입)
- `IgConnectService`: 프로 계정 → Vault 저장 + 응답 / `getProfessionalAccount` null → `NotProfessionalError` / 토큰 교환 throw → 전파. (Graph·Supabase 목)

## 6. 후속 (이연)

- `InstagramGraphClient`의 실제 Meta HTTP(엔드포인트·스코프·장기 토큰 갱신) — 심사 단계 검증.
- Vault 실호출 검증, 모바일 화면 라이브 테스트, 토큰 만료 자동 갱신/재연동 유도(F1 AC).

### 리뷰 후속 (M1 통과 — 머지 후 권고)

- `AuthMiddleware` 음성 테스트 보강: audience 불일치 → 401, `sub` 누락 → 401.
- `jwtVerify` 알고리즘 화이트리스트 명시(예: ES256/RS256) — Supabase 실제 서명 alg 확인 후. (현재도 JWKS 구조상 alg-confusion·`alg:none` 차단됨.)
- 실 `exchangeCodeForToken` 구현 시 accessToken이 로그·에러 메시지에 새지 않도록 마스킹 점검.
- `IgRoute` 의존성 주입형 팩토리(`createIgRoute(deps)`)로 리팩터 — 라우트 통합 테스트 도입 시 모듈 캐시 누수 방지.
- 미사용 `AuthState.token` 제거(토큰 보관 면 축소).
