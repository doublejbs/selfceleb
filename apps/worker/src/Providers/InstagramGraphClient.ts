// Instagram Graph API 격리 래퍼(SPEC §10, Scaffolding §5). 게시·Business Discovery 담당.
import type { Env } from '../Config/Env';

export interface BusinessDiscoveryResult {
  igUserId: string;
  username: string;
  mediaCaptions: string[];
  mediaImageUrls: string[];
}

export class InstagramGraphClient {
  private readonly env: Env;

  constructor(env: Env) {
    this.env = env;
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
