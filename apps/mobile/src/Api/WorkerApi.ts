// Worker(Node AI 서비스) API 클라이언트(Scaffolding §3, M1 §3 계약).
// EXPO_PUBLIC_WORKER_URL 기반 fetch 래퍼로, 각 요청에 Supabase 세션 JWT를
// Authorization: Bearer로 첨부한다. 보호 라우트(/ig/*)는 worker의 AuthMiddleware가 검증한다.
import type { IgConnectRequest } from '@selfceleb/shared/types/Dto/IgConnectRequest';
import type { IgConnectResponse } from '@selfceleb/shared/types/Dto/IgConnectResponse';
import type { IgStatusResponse } from '@selfceleb/shared/types/Dto/IgStatusResponse';
import { env } from '../Config/Env';
import { supabase } from '../Supabase/SupabaseClient';
import { NotProfessionalError } from './NotProfessionalError';

// 개인 계정 차단(F1.3) 응답의 식별자. worker IgRoute가 422로 반환하는 error 코드와 일치.
const NOT_PROFESSIONAL_ERROR = 'NOT_PROFESSIONAL';

// fetch 옵션. body는 JSON 직렬화 대상 객체로 받는다.
interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
}

// 현재 Supabase 세션의 access_token을 꺼낸다. 세션이 없으면 인증된 요청을 보낼 수 없다.
// supabase-js Session 타입은 access_token(snake_case)을 노출한다.
const getAccessToken = async (): Promise<string> => {
  const { data } = await supabase.auth.getSession();
  const accessToken = data.session?.access_token;

  if (!accessToken) {
    throw new Error('인증 세션이 없습니다. 다시 로그인해 주세요.');
  }

  return accessToken;
};

// worker로 인증된 요청을 보내고 JSON 응답을 파싱한다.
// 비-2xx 응답은 호출자가 status로 분기할 수 있도록 status/body를 담아 throw 한다.
const request = async <TResponse>(
  path: string,
  options: RequestOptions = {},
): Promise<TResponse> => {
  const accessToken = await getAccessToken();

  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${env.workerUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  // 응답 본문을 best-effort로 파싱한다(에러 응답도 JSON 본문을 담을 수 있다).
  const payload = (await response.json().catch(() => undefined)) as unknown;

  if (!response.ok) {
    const error = new WorkerApiError(response.status, payload);

    throw error;
  }

  return payload as TResponse;
};

// 비-2xx 응답을 표현하는 에러. status와 파싱된 body를 보존해 호출자가 분기하게 한다.
export class WorkerApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, body: unknown) {
    super(`Worker API request failed with status ${status}`);

    this.name = 'WorkerApiError';
    this.status = status;
    this.body = body;
    Object.setPrototypeOf(this, WorkerApiError.prototype);
  }
}

// 응답 body가 NOT_PROFESSIONAL 에러 형태인지 판별한다(F1.3 계약).
const isNotProfessionalBody = (body: unknown): boolean => {
  if (typeof body !== 'object' || body === null) {
    return false;
  }

  return (body as { error?: unknown }).error === NOT_PROFESSIONAL_ERROR;
};

// F1.2: IG OAuth code를 worker로 보내 연동을 완료한다.
// 422(개인 계정)는 NotProfessionalError로 변환해 UI가 프로 전환 안내를 띄우게 한다(F1.3).
export const connectIg = async (req: IgConnectRequest): Promise<IgConnectResponse> => {
  try {
    return await request<IgConnectResponse>('/ig/connect', { method: 'POST', body: req });
  } catch (error) {
    if (
      error instanceof WorkerApiError &&
      error.status === 422 &&
      isNotProfessionalBody(error.body)
    ) {
      throw new NotProfessionalError();
    }

    throw error;
  }
};

// F1: 현재 사용자의 IG 연동 상태를 조회한다.
export const getIgStatus = async (): Promise<IgStatusResponse> => {
  return request<IgStatusResponse>('/ig/status');
};
