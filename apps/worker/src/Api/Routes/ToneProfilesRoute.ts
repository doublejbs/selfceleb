// 톤 프로필 라우트(SPEC §10: /tone-profiles, /tone-profiles/:id). M2 구현 예정 스텁.
import { Hono } from 'hono';

export const toneProfilesRoute = new Hono();

// F2.1~F2.3: {username} → Business Discovery 수집 → LLM 톤 분석 → 톤 프로필 생성.
toneProfilesRoute.post('/tone-profiles', (c) => {
  // TODO(M2): InstagramGraphClient.businessDiscovery → LlmClient.analyzeTone로 톤 프로필을 생성해 tone_profiles에 저장한다.
  return c.json({ error: 'NotImplemented: POST /tone-profiles' }, 501);
});

// F2.4: 톤 프로필 미세조정.
toneProfilesRoute.patch('/tone-profiles/:id', (c) => {
  // TODO(M2): tone_profiles 레코드를 부분 갱신한다(소유자 범위).
  return c.json({ error: 'NotImplemented: PATCH /tone-profiles/:id' }, 501);
});
