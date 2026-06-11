// pg-boss 초기화·소비 래퍼(Scaffolding §4.5). 큐 스키마는 기동 시 동일 Postgres에 자동 생성된다.
import PgBoss from 'pg-boss';
import type { Env } from '../Config/Env';
import type { JobName } from './JobName';

export type JobHandler<T extends object> = (data: T) => Promise<void>;

export class QueueClient {
  private readonly boss: PgBoss;

  constructor(env: Env) {
    this.boss = new PgBoss(env.DATABASE_URL);
  }

  // pg-boss를 시작한다(큐 스키마 마이그레이션 포함).
  async start(): Promise<void> {
    await this.boss.start();
  }

  // pg-boss를 정상 종료한다.
  async stop(): Promise<void> {
    await this.boss.stop();
  }

  // 작업을 큐에 넣는다.
  async send<T extends object>(jobName: JobName, data: T): Promise<void> {
    await this.boss.send(jobName, data);
  }

  // 작업 소비자를 등록한다. 핸들러는 단일 작업 페이로드를 처리한다.
  async work<T extends object>(jobName: JobName, handler: JobHandler<T>): Promise<void> {
    await this.boss.work<T>(jobName, async ([job]) => {
      if (!job) {
        return;
      }

      await handler(job.data);
    });
  }
}
