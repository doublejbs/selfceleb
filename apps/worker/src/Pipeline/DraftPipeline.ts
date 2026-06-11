// 초안 생성 오케스트레이션(SPEC §8, Scaffolding §3): 선별 → 편집(NoOp) → 캡션.
import type { ToneProfile } from '@selfceleb/shared/types/ToneProfile';
import type { ImageEditingProvider } from '@selfceleb/shared/types/ImageEditingProvider';
import type { LlmClient } from '../Providers/LlmClient';

export interface DraftPipelineResult {
  editedUrls: string[];
  caption: string;
  hashtags: string[];
}

export class DraftPipeline {
  private readonly llm: LlmClient;
  private readonly imageEditing: ImageEditingProvider;

  constructor(llm: LlmClient, imageEditing: ImageEditingProvider) {
    this.llm = llm;
    this.imageEditing = imageEditing;
  }

  // 후보 URL을 받아 선별·편집·캡션을 거쳐 초안 데이터를 생성한다.
  // 각 단계는 주입된 프로바이더에 위임하며, 미구현 단계의 에러는 그대로 전파된다.
  async run(candidateUrls: string[], toneProfile: ToneProfile): Promise<DraftPipelineResult> {
    // 1) 2차 선별(F5): 톤 프로필 기준 최종 K장 선택.
    const selections = await this.llm.selectMedia(candidateUrls, toneProfile);

    // 2) 생성형 편집(F6): 선택분만 편집. M0~M3은 NoOp으로 원본 통과.
    const editedUrls: string[] = [];

    for (const selection of selections) {
      // candidateId는 식별자이지 URL이 아니다. 편집 입력으로 쓰려면 이미지 URL로 해소해야 한다.
      const sourceUrl = await this.resolveSourceUrl(selection.candidateId);

      const result = await this.imageEditing.edit({
        sourceUrl,
        toneProfile,
      });

      editedUrls.push(result.editedUrl);
    }

    // 3) 캡션 생성(F7): 톤 프로필 문체로 캡션·해시태그 작성.
    const caption = await this.llm.generateCaption(editedUrls, toneProfile);

    return {
      editedUrls,
      caption: caption.caption,
      hashtags: caption.hashtags,
    };
  }

  // candidateId를 편집 입력용 이미지 URL로 해소한다.
  // 잘못된 매핑(candidateId를 URL로 직접 사용)이 정상처럼 보이지 않도록 명시적 단계로 둔다.
  private async resolveSourceUrl(candidateId: string): Promise<string> {
    void candidateId;

    // TODO(M3): candidates.storage_path를 조회해 Supabase Storage 서명 URL로 해소한다.
    throw new Error('NotImplemented: DraftPipeline.resolveSourceUrl');
  }
}
