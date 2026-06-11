// 생성형 편집 추상화(SPEC §13, Scaffolding §5). M4 격리 지점 — 그 전엔 NoOp(원본 통과).
import type { ToneProfile } from './ToneProfile';

export interface EditRequest {
  sourceUrl: string;
  toneProfile: ToneProfile;
  referenceImageUrls?: string[];
  strength?: number; // 0~1 편집 강도
}

export interface EditResult {
  editedUrl: string;
  params: Record<string, unknown>;
}

export interface ImageEditingProvider {
  edit: (req: EditRequest) => Promise<EditResult>;
}
