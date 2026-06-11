// M0~M3용 편집 프로바이더(SPEC §13, Scaffolding §5). 원본을 그대로 통과시킨다.
import type {
  EditRequest,
  EditResult,
  ImageEditingProvider,
} from '@selfceleb/shared/types/ImageEditingProvider';

export class NoOpImageEditingProvider implements ImageEditingProvider {
  // 편집 없이 sourceUrl을 editedUrl로 반환한다. M4에서 실제 제공자로 교체한다.
  async edit(req: EditRequest): Promise<EditResult> {
    return {
      editedUrl: req.sourceUrl,
      params: {},
    };
  }
}
