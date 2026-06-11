// Instagram 연동 라우트(SPEC §10: /ig/connect, /ig/status). M1 구현 예정 스텁.
import { Hono } from 'hono';

export const igRoute = new Hono();

// F1.2: IG OAuth 콜백 처리·토큰 저장.
igRoute.post('/ig/connect', (c) => {
  // TODO(M1): Facebook OAuth code 교환 → 장기 토큰 → Supabase Vault 저장, 계정 유형 검증(F1.3).
  return c.json({ error: 'NotImplemented: POST /ig/connect' }, 501);
});

// F1: 연동/계정유형 상태 조회.
igRoute.get('/ig/status', (c) => {
  // TODO(M1): ig_accounts에서 연동 여부·account_type을 조회해 반환한다.
  return c.json({ error: 'NotImplemented: GET /ig/status' }, 501);
});
