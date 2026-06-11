// 초안 라우트(SPEC §10: /drafts/:id/...). M5~M6 구현 예정 스텁.
import { Hono } from 'hono';

export const draftsRoute = new Hono();

// F8: 대화형 수정(지시 → tool use 액션).
draftsRoute.post('/drafts/:id/chat', (c) => {
  // TODO(M6): LlmClient.chat로 tool use 액션을 적용하고 chat_messages에 기록한다.
  return c.json({ error: 'NotImplemented: POST /drafts/:id/chat' }, 501);
});

// F10.1: 검토 후 게시.
draftsRoute.post('/drafts/:id/publish', (c) => {
  // TODO(M5): 편집본 서명 공개 URL 발급 → Graph 컨테이너 생성 → publish, publish_records 기록.
  return c.json({ error: 'NotImplemented: POST /drafts/:id/publish' }, 501);
});
