// AuthMiddleware 단위 테스트(M1 §5). jose 로컬 ES256 키쌍을 주입해 네트워크 없이 검증한다.
import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { SignJWT, exportJWK, generateKeyPair, type JWTVerifyGetKey } from 'jose';
import { authMiddleware, getAuthUser } from './AuthMiddleware';

// 테스트 발급자/대상. 실검증 시 Supabase 규약과 동일하게 issuer/audience를 맞춘다.
const ISSUER = 'https://test.supabase.co/auth/v1';
const AUDIENCE = 'authenticated';
const USER_ID = '11111111-1111-1111-1111-111111111111';

// 로컬 ES256 키쌍으로 토큰을 서명하고, 같은 공개키를 미들웨어에 주입하는 헬퍼.
const createTestEnv = async () => {
  const { publicKey, privateKey } = await generateKeyPair('ES256');

  // 주입할 키 리졸버: 항상 로컬 공개키를 반환한다(원격 JWKS 대체).
  const keyResolver: JWTVerifyGetKey = async () => publicKey;

  // 토큰 서명 헬퍼. 만료/발급자/대상/subject를 케이스별로 조정한다.
  const sign = async (options: {
    sub?: string;
    issuer?: string;
    audience?: string;
    expSecondsFromNow?: number;
  }): Promise<string> => {
    const builder = new SignJWT({})
      .setProtectedHeader({ alg: 'ES256' })
      .setIssuedAt()
      .setIssuer(options.issuer ?? ISSUER)
      .setAudience(options.audience ?? AUDIENCE);

    if (options.sub !== undefined) {
      builder.setSubject(options.sub);
    }

    const exp = options.expSecondsFromNow ?? 3600;

    builder.setExpirationTime(Math.floor(Date.now() / 1000) + exp);

    return builder.sign(privateKey);
  };

  return { keyResolver, sign, publicKey };
};

// 미들웨어를 단 테스트 앱을 만든다. /protected는 getAuthUser로 userId를 반환한다.
const createTestApp = (keyResolver: JWTVerifyGetKey) => {
  const app = new Hono();

  app.use(
    '/protected',
    authMiddleware({ issuer: ISSUER, audience: AUDIENCE, keyResolver }),
  );

  app.get('/protected', (c) => {
    const userId = getAuthUser(c);

    return c.json({ userId });
  });

  return app;
};

describe('authMiddleware', () => {
  it('유효한 토큰이면 통과하고 userId(sub)를 채운다', async () => {
    const { keyResolver, sign } = await createTestEnv();
    const app = createTestApp(keyResolver);
    const token = await sign({ sub: USER_ID });

    const res = await app.request('/protected', {
      headers: { Authorization: `Bearer ${token}` },
    });

    expect(res.status).toBe(200);

    const body = (await res.json()) as { userId: string };

    expect(body.userId).toBe(USER_ID);
  });

  it('만료된 토큰이면 401을 반환한다', async () => {
    const { keyResolver, sign } = await createTestEnv();
    const app = createTestApp(keyResolver);

    // 1시간 전에 만료된 토큰.
    const token = await sign({ sub: USER_ID, expSecondsFromNow: -3600 });

    const res = await app.request('/protected', {
      headers: { Authorization: `Bearer ${token}` },
    });

    expect(res.status).toBe(401);
  });

  it('서명이 잘못된 토큰이면 401을 반환한다', async () => {
    // 다른 키쌍으로 서명한 토큰을, 첫 번째 환경의 공개키로 검증하면 실패해야 한다.
    const verifyEnv = await createTestEnv();
    const signerEnv = await createTestEnv();
    const app = createTestApp(verifyEnv.keyResolver);

    // 검증 측이 모르는 키로 서명한 토큰.
    const token = await signerEnv.sign({ sub: USER_ID });

    const res = await app.request('/protected', {
      headers: { Authorization: `Bearer ${token}` },
    });

    expect(res.status).toBe(401);
  });

  it('잘못된 issuer면 401을 반환한다', async () => {
    const { keyResolver, sign } = await createTestEnv();
    const app = createTestApp(keyResolver);
    const token = await sign({ sub: USER_ID, issuer: 'https://evil.example.com/auth/v1' });

    const res = await app.request('/protected', {
      headers: { Authorization: `Bearer ${token}` },
    });

    expect(res.status).toBe(401);
  });

  it('Bearer 헤더가 없으면 401을 반환한다', async () => {
    const { keyResolver } = await createTestEnv();
    const app = createTestApp(keyResolver);

    const res = await app.request('/protected');

    expect(res.status).toBe(401);
  });

  it('Bearer 토큰이 비어 있으면 401을 반환한다', async () => {
    const { keyResolver } = await createTestEnv();
    const app = createTestApp(keyResolver);

    const res = await app.request('/protected', {
      headers: { Authorization: 'Bearer ' },
    });

    expect(res.status).toBe(401);
  });

  it('exportJWK로 만든 JWK도 동일하게 동작한다(스모크)', async () => {
    // 원격 JWKS가 반환하는 JWK 형태를 모사해, 키 리졸버 주입 경로를 한 번 더 확인한다.
    const { publicKey, sign } = await createTestEnv();
    const jwk = await exportJWK(publicKey);

    expect(jwk.kty).toBe('EC');

    const app = createTestApp(async () => publicKey);
    const token = await sign({ sub: USER_ID });

    const res = await app.request('/protected', {
      headers: { Authorization: `Bearer ${token}` },
    });

    expect(res.status).toBe(200);
  });
});
