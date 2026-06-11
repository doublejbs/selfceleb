// service role 키로 Supabase에 접근하는 worker 전용 데이터 액세스(RLS 우회 — Scaffolding §4.3).
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AccountType } from '@selfceleb/shared/enums/AccountType';
import type { Env } from '../Config/Env';

// ig_accounts upsert 입력. DB는 snake_case이므로 메서드 내부에서 매핑한다.
export interface UpsertIgAccountInput {
  userId: string;
  igUserId: string;
  username: string;
  accountType: AccountType;
  tokenSecretId: string;
}

// 연동 상태 조회 결과(GET /ig/status용 부분 정보).
export interface IgAccountSummary {
  accountType: AccountType;
  username: string;
}

// 서비스 롤 Supabase 클라이언트를 생성한다. 세션 영속화는 서버에서 불필요하므로 비활성화한다.
export const createSupabaseService = (env: Env): SupabaseClient => {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};

// ig_accounts / Vault 접근을 캡슐화한 데이터 액세스 서비스.
// 클라이언트를 주입받아(또는 env로 생성해) supabase-js 호출을 수행한다.
export class SupabaseService {
  private readonly client: SupabaseClient;

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  // env로부터 서비스 롤 클라이언트를 만들어 인스턴스를 구성하는 팩토리.
  static fromEnv(env: Env): SupabaseService {
    return new SupabaseService(createSupabaseService(env));
  }

  // 사용자의 연동 IG 계정 요약을 조회한다. 미연동이면 null을 반환한다.
  async getIgAccount(userId: string): Promise<IgAccountSummary | null> {
    const { data, error } = await this.client
      .from('ig_accounts')
      .select('account_type, username')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to load ig_account: ${error.message}`);
    }

    if (!data) {
      return null;
    }

    const row = data as { account_type: AccountType; username: string | null };

    return {
      accountType: row.account_type,
      username: row.username ?? '',
    };
  }

  // ig_accounts를 upsert한다(MVP: 사용자당 1개 → user_id 충돌 시 갱신).
  async upsertIgAccount(input: UpsertIgAccountInput): Promise<void> {
    const { error } = await this.client.from('ig_accounts').upsert(
      {
        user_id: input.userId,
        ig_user_id: input.igUserId,
        username: input.username,
        account_type: input.accountType,
        token_secret_id: input.tokenSecretId,
      },
      { onConflict: 'user_id' },
    );

    if (error) {
      throw new Error(`Failed to upsert ig_account: ${error.message}`);
    }
  }

  // IG 액세스 토큰을 Supabase Vault에 저장하고 시크릿 참조 id를 반환한다(SPEC §11.1).
  async storeIgToken(userId: string, token: string): Promise<string> {
    // TODO(M-review): Vault 실호출 검증.
    //   vault.create_secret(secret, name, description)을 RPC로 호출해 시크릿 UUID를 받는다.
    //   name 충돌 시(기존 연동 갱신) update_secret 분기가 필요할 수 있다(심사/통합 단계 확정).
    const { data, error } = await this.client.rpc('create_secret', {
      secret: token,
      name: `ig_token_${userId}`,
      description: 'Instagram access token',
    });

    if (error) {
      throw new Error(`Failed to store ig token in Vault: ${error.message}`);
    }

    return data as string;
  }
}
