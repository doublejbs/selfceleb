import { describe, it, expect } from 'vitest';
import { loadEnv } from './Env';

// 모든 필수 변수를 채운 유효한 환경.
const validEnv = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
  SUPABASE_JWT_JWKS_URL: 'https://example.supabase.co/auth/v1/.well-known/jwks.json',
  ANTHROPIC_API_KEY: 'anthropic-key',
  META_APP_ID: 'meta-app-id',
  META_APP_SECRET: 'meta-app-secret',
  META_REDIRECT_URI: 'https://example.com/callback',
  DATABASE_URL: 'postgres://user:pass@localhost:5432/db',
  PORT: '3000',
};

describe('loadEnv', () => {
  it('필수 환경변수가 모두 있으면 검증을 통과한다', () => {
    const env = loadEnv(validEnv);

    expect(env.SUPABASE_URL).toBe(validEnv.SUPABASE_URL);
    expect(env.PORT).toBe(3000);
  });

  it('필수 환경변수가 누락되면 throw 한다', () => {
    const incomplete = { ...validEnv };

    delete (incomplete as Partial<typeof validEnv>).ANTHROPIC_API_KEY;

    expect(() => loadEnv(incomplete)).toThrow();
  });

  it('PORT 미지정 시 기본값 3000을 사용한다', () => {
    const withoutPort = { ...validEnv };

    delete (withoutPort as Partial<typeof validEnv>).PORT;

    const env = loadEnv(withoutPort);

    expect(env.PORT).toBe(3000);
  });
});
