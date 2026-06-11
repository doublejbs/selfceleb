// 작업 라우트(SPEC §10: /jobs/:dateKey/...). M3 파이프라인 연결 예정 스텁.
import { Hono } from 'hono';

export const jobsRoute = new Hono();

// F4: 후보 메타데이터 등록(업로드는 Supabase Storage 직접).
jobsRoute.post('/jobs/:dateKey/candidates', (c) => {
  // TODO(M3): dateKey로 daily_job upsert 후 candidates 레코드를 등록한다.
  return c.json({ error: 'NotImplemented: POST /jobs/:dateKey/candidates' }, 501);
});

// F5~F7: 파이프라인 트리거(prepare-draft enqueue).
jobsRoute.post('/jobs/:dateKey/process', (c) => {
  // TODO(M3): QueueClient.send(JobName.PREPARE_DRAFT, ...)로 파이프라인을 트리거한다.
  return c.json({ error: 'NotImplemented: POST /jobs/:dateKey/process' }, 501);
});

// 초안 조회(상태 폴링/구독 보완용).
jobsRoute.get('/jobs/:dateKey/draft', (c) => {
  // TODO(M3): daily_jobs/drafts/media를 조인해 초안 상태를 반환한다.
  return c.json({ error: 'NotImplemented: GET /jobs/:dateKey/draft' }, 501);
});
