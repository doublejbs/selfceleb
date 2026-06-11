// 사진 삭제 라우트(SPEC §10: /me/photos, §11.1 프라이버시). 구현 예정 스텁.
import { Hono } from 'hono';

export const photosRoute = new Hono();

// F11.2: 업로드 사진 즉시 삭제 요청.
photosRoute.delete('/me/photos', (c) => {
  // TODO: Supabase Storage 객체 + candidates/media 레코드를 사용자 소유 범위에서 삭제한다.
  return c.json({ error: 'NotImplemented: DELETE /me/photos' }, 501);
});
