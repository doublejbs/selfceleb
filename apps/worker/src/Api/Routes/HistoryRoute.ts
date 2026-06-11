// 히스토리 라우트(SPEC §10: /history). M5+ 구현 예정 스텁.
import { Hono } from 'hono';

export const historyRoute = new Hono();

// F11.1: 과거 초안/게시물 목록·상태·퍼머링크.
historyRoute.get('/history', (c) => {
  // TODO(M5): publish_records/drafts를 조인해 게시 히스토리를 반환한다.
  return c.json({ error: 'NotImplemented: GET /history' }, 501);
});
