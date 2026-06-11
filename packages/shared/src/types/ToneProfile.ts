// 벤치마킹 계정 분석 결과(SPEC F2.3). 캡션 생성·생성형 편집이 공통 참조하는 단일 소스.
import { EmojiDensity } from '../enums/EmojiDensity';

export interface ToneProfile {
  sourceUsername: string;
  voice: string; // 어조·문체 요약
  themes: string[]; // 주제·소재
  hashtagStyle: {
    typical: string[];
    countRange: [number, number];
  };
  emojiDensity: EmojiDensity;
  captionLength: { minChars: number; maxChars: number };
  moodKeywords: string[]; // 색감·무드 디스크립터(편집·캡션 공용)
  referenceImageUrls: string[];
}
