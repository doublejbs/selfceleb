// Instagram Graph API 격리 래퍼(SPEC §10, Scaffolding §5). 게시·Business Discovery·연동 담당.
// 가정 경로: "Instagram API with Instagram Login"(프로 계정·게시·디스커버리).
import type { AccountType } from '@selfceleb/shared/enums/AccountType';
import type { Env } from '../Config/Env';

export interface BusinessDiscoveryResult {
  igUserId: string;
  username: string;
  mediaCaptions: string[];
  mediaImageUrls: string[];
}

// OAuth code 교환 결과(장기 토큰까지 포함한 최종 액세스 토큰).
export interface TokenExchangeResult {
  accessToken: string;
}

// 연동된 IG 프로 계정 정보. 프로 계정이 아니거나 IG 미연결이면 null로 표현한다.
export interface ProfessionalAccountInfo {
  igUserId: string;
  username: string;
  accountType: AccountType;
}

export class InstagramGraphClient {
  private readonly env: Env;

  constructor(env: Env) {
    this.env = env;
  }

  // F1.2: OAuth code를 (장기) 액세스 토큰으로 교환한다.
  async exchangeCodeForToken(code: string, redirectUri: string): Promise<TokenExchangeResult> {
    void code;
    void redirectUri;
    void this.env;

    // TODO(M-review): Meta 앱 설정/심사 후 확정·검증.
    //   1) 단기 토큰 교환: POST oauth/access_token에 client_id(META_APP_ID),
    //      client_secret(META_APP_SECRET), redirect_uri, code를 전달한다.
    //   2) 장기 토큰 교환: 단기 토큰을 grant_type=ig_exchange_token(또는 fb_exchange_token)으로
    //      장기 토큰(약 60일)으로 교환한다. 만료 갱신은 F1 AC 후속(이연).
    //   실제 엔드포인트·스코프(instagram_basic, instagram_content_publish 등)는 심사 단계 확정.
    throw new Error('NotImplemented: InstagramGraphClient.exchangeCodeForToken');
  }

  // F1.2/F1.3: 액세스 토큰으로 연결된 IG 프로 계정을 조회한다.
  // 프로(BUSINESS/CREATOR) 계정이 아니거나 IG가 연결되지 않았으면 null을 반환한다.
  async getProfessionalAccount(accessToken: string): Promise<ProfessionalAccountInfo | null> {
    void accessToken;
    void this.env;

    // TODO(M-review): Meta 앱 설정/심사 후 확정·검증.
    //   "Instagram API with Instagram Login" 경로에서 GET /me?fields=user_id,username,account_type로
    //   계정 유형을 조회한다(페이지 연결 방식이면 me/accounts → ig business account 경로로 대체).
    //   account_type이 BUSINESS/MEDIA_CREATOR면 AccountType.BUSINESS/CREATOR로 매핑하고,
    //   PERSONAL이거나 IG 미연결이면 null을 반환한다(F1.3 차단).
    throw new Error('NotImplemented: InstagramGraphClient.getProfessionalAccount');
  }

  // F2.1: 벤치마킹 username의 공개 프로필·최근 미디어를 조회한다(프로 계정 한정).
  async businessDiscovery(username: string): Promise<BusinessDiscoveryResult> {
    void username;
    void this.env;

    // TODO(M2): Graph API business_discovery 필드를 호출해 캡션·이미지 URL을 수집한다.
    throw new Error('NotImplemented: InstagramGraphClient.businessDiscovery');
  }

  // F10.2: 미디어 컨테이너를 생성한다(캐러셀은 children 구성).
  async createMediaContainer(imageUrls: string[], caption: string): Promise<string> {
    void imageUrls;
    void caption;

    // TODO(M5): 단일/캐러셀 컨테이너 생성 후 creation_id를 반환한다.
    throw new Error('NotImplemented: InstagramGraphClient.createMediaContainer');
  }

  // F10.2: 생성된 컨테이너를 게시한다.
  async publishMedia(creationId: string): Promise<string> {
    void creationId;

    // TODO(M5): media_publish 호출 후 ig media id를 반환한다(25건/24h 한도 관리).
    throw new Error('NotImplemented: InstagramGraphClient.publishMedia');
  }
}
