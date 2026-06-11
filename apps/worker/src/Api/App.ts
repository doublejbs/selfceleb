// Hono 앱 조립(Scaffolding §3). 헬스체크는 공개, 그 외 라우트는 인증 미들웨어 뒤에 마운트한다.
import { Hono } from 'hono';
import { authMiddleware } from './AuthMiddleware';
import { healthRoute } from './Routes/HealthRoute';
import { igRoute } from './Routes/IgRoute';
import { toneProfilesRoute } from './Routes/ToneProfilesRoute';
import { jobsRoute } from './Routes/JobsRoute';
import { draftsRoute } from './Routes/DraftsRoute';
import { historyRoute } from './Routes/HistoryRoute';
import { photosRoute } from './Routes/PhotosRoute';

// 라우트를 마운트한 Hono 앱을 생성한다.
export const createApp = (): Hono => {
  const app = new Hono();

  // 헬스체크는 인증 없이 노출한다.
  app.route('/', healthRoute);

  // 그 외 API는 Supabase JWT 인증을 요구한다.
  app.use('/ig/*', authMiddleware());
  app.use('/tone-profiles/*', authMiddleware());
  app.use('/jobs/*', authMiddleware());
  app.use('/drafts/*', authMiddleware());
  app.use('/history', authMiddleware());
  app.use('/me/*', authMiddleware());

  app.route('/', igRoute);
  app.route('/', toneProfilesRoute);
  app.route('/', jobsRoute);
  app.route('/', draftsRoute);
  app.route('/', historyRoute);
  app.route('/', photosRoute);

  return app;
};
