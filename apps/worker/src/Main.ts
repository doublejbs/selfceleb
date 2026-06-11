// Worker 엔트리(Scaffolding §3): env 로드 → app 기동 → 큐 소비자 등록 → 스케줄러 시작.
import { serve } from '@hono/node-server';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './Config/Env';
import { createApp } from './Api/App';
import { LlmClient } from './Providers/LlmClient';
import { NoOpImageEditingProvider } from './Providers/NoOpImageEditingProvider';
import { DraftPipeline } from './Pipeline/DraftPipeline';
import { QueueClient } from './Queue/QueueClient';
import { JobName } from './Queue/JobName';
import { EodScheduler, type PrepareDraftJob } from './Scheduler/EodScheduler';

// publish-draft 작업 페이로드(게시 트리거). M5에서 게시 파이프라인과 연결한다.
export interface PublishDraftJob {
  draftId: string;
  [key: string]: unknown;
}

// 서버·큐·스케줄러를 부팅한다.
export const main = async (): Promise<void> => {
  const env = loadEnv();
  const app = createApp();

  // 파이프라인을 조립한다. 편집 프로바이더는 M4 전까지 NoOp(원본 통과).
  const llm = new LlmClient(env);
  const imageEditing = new NoOpImageEditingProvider();
  const draftPipeline = new DraftPipeline(llm, imageEditing);

  const queue = new QueueClient(env);

  await queue.start();

  // prepare-draft 소비자: 선별→편집→캡션 파이프라인 실행.
  await queue.work<PrepareDraftJob>(JobName.PREPARE_DRAFT, async (job) => {
    void draftPipeline;
    void job;

    // TODO(M3): job의 user_id/date_key로 후보를 로드해 draftPipeline.run을 실행하고 결과를 drafts/media에 기록한다.
    throw new Error('NotImplemented: PREPARE_DRAFT consumer');
  });

  // publish-draft 소비자: 검토 후/자동 게시 트리거.
  await queue.work<PublishDraftJob>(JobName.PUBLISH_DRAFT, async (job) => {
    void job;

    // TODO(M5): draftId로 편집본 서명 URL 발급 → Graph 컨테이너 생성 → publish, publish_records 기록.
    throw new Error('NotImplemented: PUBLISH_DRAFT consumer');
  });

  const scheduler = new EodScheduler(queue);

  scheduler.start();

  serve({ fetch: app.fetch, port: env.PORT });

  console.log(`worker listening on :${env.PORT}`);
};

// 직접 실행 시에만 부팅한다. 테스트 import 시에는 자동 실행을 막는다.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
