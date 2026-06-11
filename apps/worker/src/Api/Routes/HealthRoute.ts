// 헬스체크 라우트(SPEC §10 외 운영용). 인증 불필요.
import { Hono } from 'hono';

export const healthRoute = new Hono();

healthRoute.get('/health', (c) => {
  return c.json({ status: 'ok' });
});
