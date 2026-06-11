// IG 연동 오케스트레이션(M1 §4 흐름, SPEC F1.2/F1.3).
// 토큰 교환 → 프로 계정 조회 → 계정 유형 검증 → Vault 저장 → ig_accounts upsert.
import type { AccountType } from '@selfceleb/shared/enums/AccountType';
import type { IgConnectRequest } from '@selfceleb/shared/types/Dto/IgConnectRequest';
import type { IgConnectResponse } from '@selfceleb/shared/types/Dto/IgConnectResponse';
import { NotProfessionalError } from './NotProfessionalError';

// 조회된 프로 계정 정보. InstagramGraphClient.getProfessionalAccount의 반환 형태와 동일.
export interface ProfessionalAccount {
  igUserId: string;
  username: string;
  accountType: AccountType;
}

// Graph 의존성 포트. InstagramGraphClient가 구조적으로 만족한다(테스트는 목으로 주입).
export interface IgGraphPort {
  exchangeCodeForToken: (code: string, redirectUri: string) => Promise<{ accessToken: string }>;
  getProfessionalAccount: (accessToken: string) => Promise<ProfessionalAccount | null>;
}

// 저장 의존성 포트. SupabaseService가 구조적으로 만족한다(테스트는 목으로 주입).
export interface IgStoragePort {
  storeIgToken: (userId: string, token: string) => Promise<string>;
  upsertIgAccount: (account: {
    userId: string;
    igUserId: string;
    username: string;
    accountType: AccountType;
    tokenSecretId: string;
  }) => Promise<void>;
}

export class IgConnectService {
  private readonly graph: IgGraphPort;
  private readonly storage: IgStoragePort;

  constructor(graph: IgGraphPort, storage: IgStoragePort) {
    this.graph = graph;
    this.storage = storage;
  }

  // OAuth code로 연동을 수행한다. 개인 계정이면 NotProfessionalError를 던진다.
  async connect(userId: string, req: IgConnectRequest): Promise<IgConnectResponse> {
    // 1) OAuth code를 액세스 토큰으로 교환한다(실패 시 그대로 전파 → 라우트가 5xx 처리).
    const { accessToken } = await this.graph.exchangeCodeForToken(req.code, req.redirectUri);

    // 2) 토큰으로 연결된 IG 프로 계정을 조회한다.
    const account = await this.graph.getProfessionalAccount(accessToken);

    if (!account) {
      // F1.3: 프로 계정이 아니거나 IG가 연결되지 않은 경우 연동을 차단한다.
      throw new NotProfessionalError();
    }

    // 3) 액세스 토큰을 Vault에 저장하고 시크릿 참조 id를 받는다.
    const tokenSecretId = await this.storage.storeIgToken(userId, accessToken);

    // 4) ig_accounts를 upsert한다(MVP: 사용자당 1개).
    await this.storage.upsertIgAccount({
      userId,
      igUserId: account.igUserId,
      username: account.username,
      accountType: account.accountType,
      tokenSecretId,
    });

    return {
      igUserId: account.igUserId,
      username: account.username,
      accountType: account.accountType,
    };
  }
}
