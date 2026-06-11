import { defineConfig } from 'vitest/config';

// Worker 단위 테스트는 Node 환경에서 실행한다(파이프라인·프로바이더 모킹).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
