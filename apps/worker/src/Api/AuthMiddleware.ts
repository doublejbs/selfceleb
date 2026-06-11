// Supabase JWT 인증 미들웨어(Scaffolding §3 인증 경계, M1 §2).
// jose로 Supabase가 발급한 JWT의 서명·만료·발급자·대상을 검증하고 sub(userId)를 채운다.
import type { Context, MiddlewareHandler, Next } from 'hono';
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import { loadEnv, type Env } from '../Config/Env';

// 컨텍스트에 보관하는 인증 상태. 검증을 통과해야 verified=true가 되고 userId가 채워진다.
export interface AuthState {
  token: string;
  verified: boolean;
  userId?: string;
}

// 미들웨어 주입 옵션. 테스트는 keyResolver에 로컬 키셋을 주입해 네트워크 없이 검증한다.
// 운영 기본값은 env에서 원격 JWKS·issuer·audience를 파생한다.
export interface AuthMiddlewareOptions {
  // jose의 키 리졸버(원격 JWKS 또는 테스트용 로컬 공개키).
  keyResolver?: JWTVerifyGetKey;
  // 기대 발급자. 기본값 `${SUPABASE_URL}/auth/v1`.
  issuer?: string;
  // 기대 대상. Supabase 액세스 토큰은 'authenticated'.
  audience?: string;
}

// 인증 상태를 컨텍스트에 보관하는 키.
const AUTH_STATE_KEY = 'authState';

// Supabase 액세스 토큰의 기대 audience(고정값).
const SUPABASE_AUDIENCE = 'authenticated';

// env로부터 운영 기본 검증 설정을 만든다(주입 옵션이 누락된 경우에만 호출).
// 원격 JWKS는 createRemoteJWKSet이 응답을 캐시하므로 미들웨어 생성당 1회만 구성한다.
const buildDefaultOptions = (env: Env): Required<AuthMiddlewareOptions> => {
  // 기본 경로: SUPABASE_JWT_JWKS_URL의 원격 JWKS로 ES256 등 비대칭 서명을 검증한다.
  // 대체 경로(HS256 공유 시크릿)는 Supabase 레거시 프로젝트에서만 필요하며,
  // 그 경우 createSecretKey(SUPABASE_JWT_SECRET) 기반 리졸버로 교체한다.
  const keyResolver = createRemoteJWKSet(new URL(env.SUPABASE_JWT_JWKS_URL));

  return {
    keyResolver,
    issuer: `${env.SUPABASE_URL}/auth/v1`,
    audience: SUPABASE_AUDIENCE,
  };
};

// Authorization 헤더에서 Bearer 토큰을 추출하고 jose로 검증하는 미들웨어를 만든다.
// 옵션을 생략하면 첫 요청 시 env(loadEnv)에서 원격 JWKS 기반 기본 설정을 지연 구성한다.
export const authMiddleware = (options: AuthMiddlewareOptions = {}): MiddlewareHandler => {
  // 지연 초기화한 검증 설정. 명시 주입이 없으면 첫 요청에서 env로 구성한다.
  let resolved: Required<AuthMiddlewareOptions> | undefined;

  // 주입 옵션을 우선 적용하고, 비어 있는 항목만 env 기본값으로 채운다.
  // env(loadEnv)는 누락 항목이 있을 때만 읽어, 키셋을 전부 주입한 테스트가 env에 의존하지 않게 한다.
  const getResolved = (): Required<AuthMiddlewareOptions> => {
    if (resolved) {
      return resolved;
    }

    const { keyResolver, issuer, audience } = options;

    if (keyResolver !== undefined && issuer !== undefined && audience !== undefined) {
      // 모든 항목이 주입됐으면 env를 읽지 않는다(테스트 hermetic 보장).
      resolved = { keyResolver, issuer, audience };

      return resolved;
    }

    // 하나라도 누락되면 env에서 원격 JWKS 기반 기본값을 구성해 채운다.
    const defaults = buildDefaultOptions(loadEnv());

    resolved = {
      keyResolver: keyResolver ?? defaults.keyResolver,
      issuer: issuer ?? defaults.issuer,
      audience: audience ?? defaults.audience,
    };

    return resolved;
  };

  return async (c: Context, next: Next) => {
    const header = c.req.header('Authorization');

    if (!header || !header.startsWith('Bearer ')) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const token = header.slice('Bearer '.length).trim();

    if (token.length === 0) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { keyResolver, issuer, audience } = getResolved();

    try {
      // 서명·만료·issuer·audience를 한 번에 검증한다. 실패 시 jose가 throw 한다.
      const { payload } = await jwtVerify(token, keyResolver, { issuer, audience });

      const userId = payload.sub;

      if (!userId) {
        // sub가 없으면 사용자를 식별할 수 없으므로 인증 실패로 처리한다.
        return c.json({ error: 'Unauthorized' }, 401);
      }

      const authState: AuthState = { token, verified: true, userId };

      c.set(AUTH_STATE_KEY, authState);

      await next();

      return;
    } catch {
      // 만료·위조 서명·발급자/대상 불일치 등 모든 검증 실패는 401로 막는다(fail-closed).
      return c.json({ error: 'Unauthorized' }, 401);
    }
  };
};

// 라우트 핸들러에서 검증된 사용자 id를 꺼내는 가드. 미검증·미식별이면 throw 한다.
export const getAuthUser = (c: Context): string => {
  const authState = c.get(AUTH_STATE_KEY) as AuthState | undefined;

  if (!authState || !authState.verified || !authState.userId) {
    // 보호 라우트가 미검증 토큰을 인증된 사용자로 오인하지 않도록 fail-closed로 막는다.
    throw new Error('Unauthorized: token not verified');
  }

  return authState.userId;
};
