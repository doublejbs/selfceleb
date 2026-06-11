// Instagram 연동 라우트(SPEC §10: /ig/connect, /ig/status, M1 §3 계약).
// App.ts가 /ig/*에 authMiddleware를 걸어두므로 getAuthUser로 검증된 userId를 사용한다.
import { Hono } from 'hono';
import { z } from 'zod';
import type { IgConnectResponse } from '@selfceleb/shared/types/Dto/IgConnectResponse';
import type { IgStatusResponse } from '@selfceleb/shared/types/Dto/IgStatusResponse';
import { getAuthUser } from '../AuthMiddleware';
import { loadEnv } from '../../Config/Env';
import { InstagramGraphClient } from '../../Providers/InstagramGraphClient';
import { SupabaseService } from '../../Providers/SupabaseService';
import { IgConnectService } from '../../Services/IgConnectService';
import { NotProfessionalError } from '../../Services/NotProfessionalError';

// POST /ig/connect 본문 스키마(M1 §3). code/redirectUri 필수.
const connectBodySchema = z.object({
  code: z.string().min(1),
  redirectUri: z.string().url(),
});

// 라우트가 사용하는 의존성 묶음.
interface IgRouteDeps {
  connectService: IgConnectService;
  supabase: SupabaseService;
}

// env로부터 의존성을 조립한다. 첫 요청 시 1회 구성해 재사용한다.
let cachedDeps: IgRouteDeps | undefined;

const getDeps = (): IgRouteDeps => {
  if (cachedDeps) {
    return cachedDeps;
  }

  const env = loadEnv();
  const graph = new InstagramGraphClient(env);
  const supabase = SupabaseService.fromEnv(env);
  const connectService = new IgConnectService(graph, supabase);

  cachedDeps = { connectService, supabase };

  return cachedDeps;
};

export const igRoute = new Hono();

// F1.2/F1.3: IG OAuth code 교환 → 프로 계정 검증 → 토큰 저장 → ig_accounts upsert.
igRoute.post('/ig/connect', async (c) => {
  const userId = getAuthUser(c);

  const raw = await c.req.json().catch(() => undefined);
  const parsed = connectBodySchema.safeParse(raw);

  if (!parsed.success) {
    return c.json({ error: 'INVALID_REQUEST', message: 'code and redirectUri are required' }, 400);
  }

  const { connectService } = getDeps();

  try {
    const result: IgConnectResponse = await connectService.connect(userId, parsed.data);

    return c.json(result, 200);
  } catch (error) {
    if (error instanceof NotProfessionalError) {
      // F1.3: 개인 계정은 연동을 차단하고 프로 전환을 안내한다.
      return c.json({ error: 'NOT_PROFESSIONAL', message: error.message }, 422);
    }

    // 토큰 교환·저장 실패 등은 5xx로 처리한다.
    console.error('POST /ig/connect failed', error);

    return c.json({ error: 'INTERNAL_ERROR', message: 'Failed to connect Instagram account' }, 500);
  }
});

// F1: 연동/계정유형 상태 조회.
igRoute.get('/ig/status', async (c) => {
  const userId = getAuthUser(c);
  const { supabase } = getDeps();

  const account = await supabase.getIgAccount(userId);

  if (!account) {
    const response: IgStatusResponse = { connected: false };

    return c.json(response, 200);
  }

  const response: IgStatusResponse = {
    connected: true,
    accountType: account.accountType,
    username: account.username,
  };

  return c.json(response, 200);
});
