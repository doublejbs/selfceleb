// IgConnectService 단위 테스트(M1 §5). Graph·Supabase 의존성을 목으로 주입한다.
import { describe, expect, it, vi } from 'vitest';
import { AccountType } from '@selfceleb/shared/enums/AccountType';
import type { IgConnectRequest } from '@selfceleb/shared/types/Dto/IgConnectRequest';
import { IgConnectService, type IgGraphPort, type IgStoragePort } from './IgConnectService';
import { NotProfessionalError } from './NotProfessionalError';

const USER_ID = 'user-123';
const SECRET_ID = 'secret-abc';

const REQUEST: IgConnectRequest = {
  code: 'oauth-code',
  redirectUri: 'https://app.example.com/oauth/callback',
};

// 프로 계정을 반환하는 정상 경로의 목 의존성을 만든다.
const createMocks = () => {
  const graph: IgGraphPort = {
    exchangeCodeForToken: vi.fn(async () => ({ accessToken: 'long-lived-token' })),
    getProfessionalAccount: vi.fn(async () => ({
      igUserId: 'ig-999',
      username: 'creator.kim',
      accountType: AccountType.CREATOR,
    })),
  };

  const storage: IgStoragePort = {
    storeIgToken: vi.fn(async () => SECRET_ID),
    upsertIgAccount: vi.fn(async () => undefined),
  };

  return { graph, storage };
};

describe('IgConnectService', () => {
  it('프로 계정이면 토큰을 Vault에 저장하고 ig_accounts를 upsert한 뒤 응답을 반환한다', async () => {
    const { graph, storage } = createMocks();
    const service = new IgConnectService(graph, storage);

    const result = await service.connect(USER_ID, REQUEST);

    // 토큰 교환에 code/redirectUri가 전달됐는지 확인한다.
    expect(graph.exchangeCodeForToken).toHaveBeenCalledWith(REQUEST.code, REQUEST.redirectUri);

    // 교환된 토큰으로 프로 계정을 조회했는지 확인한다.
    expect(graph.getProfessionalAccount).toHaveBeenCalledWith('long-lived-token');

    // 토큰을 Vault에 저장했는지 확인한다.
    expect(storage.storeIgToken).toHaveBeenCalledWith(USER_ID, 'long-lived-token');

    // ig_accounts upsert에 secret id와 계정 정보가 전달됐는지 확인한다.
    expect(storage.upsertIgAccount).toHaveBeenCalledWith({
      userId: USER_ID,
      igUserId: 'ig-999',
      username: 'creator.kim',
      accountType: AccountType.CREATOR,
      tokenSecretId: SECRET_ID,
    });

    // 응답 DTO가 계정 정보를 그대로 담는지 확인한다.
    expect(result).toEqual({
      igUserId: 'ig-999',
      username: 'creator.kim',
      accountType: AccountType.CREATOR,
    });
  });

  it('프로 계정이 아니면 NotProfessionalError를 던지고 저장을 호출하지 않는다', async () => {
    const { graph, storage } = createMocks();

    // getProfessionalAccount가 null을 반환하도록 재설정(개인 계정/미연결).
    graph.getProfessionalAccount = vi.fn(async () => null);

    const service = new IgConnectService(graph, storage);

    await expect(service.connect(USER_ID, REQUEST)).rejects.toBeInstanceOf(NotProfessionalError);

    // 차단됐으므로 토큰 저장·upsert는 호출되지 않아야 한다.
    expect(storage.storeIgToken).not.toHaveBeenCalled();
    expect(storage.upsertIgAccount).not.toHaveBeenCalled();
  });

  it('토큰 교환이 실패하면 에러를 그대로 전파한다', async () => {
    const { graph, storage } = createMocks();
    const exchangeError = new Error('token exchange failed');

    graph.exchangeCodeForToken = vi.fn(async () => {
      throw exchangeError;
    });

    const service = new IgConnectService(graph, storage);

    await expect(service.connect(USER_ID, REQUEST)).rejects.toBe(exchangeError);

    // 토큰 교환 단계에서 중단됐으므로 이후 단계는 호출되지 않는다.
    expect(graph.getProfessionalAccount).not.toHaveBeenCalled();
    expect(storage.storeIgToken).not.toHaveBeenCalled();
    expect(storage.upsertIgAccount).not.toHaveBeenCalled();
  });
});
