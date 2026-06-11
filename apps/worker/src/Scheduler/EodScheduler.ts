// EOD 스케줄러(SPEC F9, Scaffolding §3): 1분 간격으로 마감 도래 사용자를 찾아 enqueue.
import cron, { type ScheduledTask } from 'node-cron';
import { JobName } from '../Queue/JobName';
import type { QueueClient } from '../Queue/QueueClient';

export interface DueUser {
  userId: string;
  dateKey: string;
}

export interface PrepareDraftJob {
  userId: string;
  dateKey: string;
  [key: string]: unknown;
}

export class EodScheduler {
  private readonly queue: QueueClient;
  private task?: ScheduledTask;

  constructor(queue: QueueClient) {
    this.queue = queue;
  }

  // 1분마다 마감 도래 사용자를 조회해 prepare-draft 작업을 enqueue한다.
  start(): void {
    // cron 콜백 전체를 try/catch로 감싼다. 콜백에서 던진 에러는 node-cron이 처리하지 않아
    // unhandledRejection으로 프로세스를 죽일 수 있으므로, 로깅 후 삼켜 다음 틱이 계속 돌게 한다.
    this.task = cron.schedule('* * * * *', async () => {
      try {
        const dueUsers = await this.findDueUsers();

        for (const user of dueUsers) {
          await this.queue.send<PrepareDraftJob>(JobName.PREPARE_DRAFT, {
            userId: user.userId,
            dateKey: user.dateKey,
          });
        }
      } catch (error) {
        console.error('EodScheduler tick failed', error);
      }
    });
  }

  // 등록된 cron 작업을 중지한다.
  stop(): void {
    if (this.task) {
      this.task.stop();
    }
  }

  // 현재 시각이 사용자 tz의 eod_time에 해당하고 오늘 작업이 종료 상태가 아닌 사용자를 찾는다.
  private async findDueUsers(): Promise<DueUser[]> {
    // TODO(M5): user_settings(eod_time, timezone)와 daily_jobs(state)를 조인해 도래 사용자를 조회한다.
    //   멱등성은 daily_jobs(user_id, date_key) 유니크로 보장한다.
    return [];
  }
}
