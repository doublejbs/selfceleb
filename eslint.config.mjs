// 루트 flat config(ESLint 9). 공유 베이스(@selfceleb/config)를 모든 TS/TSX 파일에 적용한다.
import eslintBase from '@selfceleb/config/EslintBase.mjs';

export default [
  {
    // 전역 무시 패턴.
    ignores: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.expo/**', '**/coverage/**'],
  },
  ...eslintBase.map((config) => ({
    files: ['**/*.{ts,tsx}'],
    ...config,
  })),
];
