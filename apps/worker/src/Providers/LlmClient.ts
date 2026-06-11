// Claude 호출 격리 래퍼(SPEC §8, Scaffolding §5). 캡션·대화·톤 분석·Vision 선별을 담당한다.
import Anthropic from '@anthropic-ai/sdk';
import type { ToneProfile } from '@selfceleb/shared/types/ToneProfile';
import type { Env } from '../Config/Env';

// 모델 ID는 구현(M2+) 착수 시 정확한 버전으로 핀 고정한다. 현재는 placeholder.
const MODEL = 'claude-sonnet-4-6';

export interface MediaSelection {
  candidateId: string;
  score: number;
  reason: string;
}

export interface CaptionResult {
  caption: string;
  hashtags: string[];
}

export interface ChatTurnResult {
  content: string;
  toolCalls: Array<Record<string, unknown>>;
}

export class LlmClient {
  private readonly client: Anthropic;

  constructor(env: Env) {
    this.client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  }

  // F2.3: 벤치마킹 미디어를 분석해 톤 프로필을 생성한다.
  async analyzeTone(sourceUsername: string, mediaSamples: string[]): Promise<ToneProfile> {
    void sourceUsername;
    void mediaSamples;
    void this.client;
    void MODEL;

    // TODO(M2): Business Discovery 수집 데이터를 프롬프트로 구성해 톤 프로필 JSON을 생성한다.
    throw new Error('NotImplemented: LlmClient.analyzeTone');
  }

  // F5: 후보 이미지를 톤 프로필 기준으로 평가해 최종 K장을 선택한다.
  async selectMedia(candidateUrls: string[], toneProfile: ToneProfile): Promise<MediaSelection[]> {
    void candidateUrls;
    void toneProfile;

    // TODO(M3): Vision 메시지로 미적·톤·다양성을 평가하고 점수/사유를 반환한다.
    throw new Error('NotImplemented: LlmClient.selectMedia');
  }

  // F7: 톤 프로필 문체로 캡션·해시태그를 생성한다.
  async generateCaption(imageDescriptions: string[], toneProfile: ToneProfile): Promise<CaptionResult> {
    void imageDescriptions;
    void toneProfile;

    // TODO(M3): 사진 설명 + 톤 프로필을 결합해 한국어 캡션을 재해석 생성한다.
    throw new Error('NotImplemented: LlmClient.generateCaption');
  }

  // F8: 자연어 지시를 tool use로 편집 액션에 매핑한다.
  async chat(draftId: string, userMessage: string): Promise<ChatTurnResult> {
    void draftId;
    void userMessage;

    // TODO(M6): tool use 정의를 등록하고 액션 호출 결과를 반환한다.
    throw new Error('NotImplemented: LlmClient.chat');
  }
}
