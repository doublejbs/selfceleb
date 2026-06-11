import { describe, it, expect } from 'vitest';
import type { ToneProfile } from '@selfceleb/shared/types/ToneProfile';
import { EmojiDensity } from '@selfceleb/shared/enums/EmojiDensity';
import { NoOpImageEditingProvider } from './NoOpImageEditingProvider';

// 테스트용 최소 톤 프로필.
const toneProfile: ToneProfile = {
  sourceUsername: 'sample',
  voice: '차분한',
  themes: ['일상'],
  hashtagStyle: { typical: ['#daily'], countRange: [1, 3] },
  emojiDensity: EmojiDensity.LOW,
  captionLength: { minChars: 10, maxChars: 100 },
  moodKeywords: ['minimal'],
  referenceImageUrls: [],
};

describe('NoOpImageEditingProvider', () => {
  it('편집 없이 sourceUrl을 editedUrl로 그대로 반환한다', async () => {
    const provider = new NoOpImageEditingProvider();
    const sourceUrl = 'https://example.com/photo.jpg';

    const result = await provider.edit({ sourceUrl, toneProfile });

    expect(result.editedUrl).toBe(sourceUrl);
  });

  it('params는 빈 객체를 반환한다', async () => {
    const provider = new NoOpImageEditingProvider();

    const result = await provider.edit({
      sourceUrl: 'https://example.com/photo.jpg',
      toneProfile,
    });

    expect(result.params).toEqual({});
  });
});
