// Supabase JWT 인증 미들웨어(Scaffolding §3 인증 경계). Authorization Bearer 토큰을 파싱한다.
import type { Context, MiddlewareHandler, Next } from 'hono';

// 컨텍스트에 보관하는 인증 상태. M1에서 JWKS 실검증 전까지는 verified=false로만 통과한다.
export interface AuthState {
  token: string;
  verified: boolean;
  userId?: string;
}

// 인증 상태를 컨텍스트에 보관하는 키.
const AUTH_STATE_KEY = 'authState';

// Authorization 헤더에서 Bearer 토큰을 추출한다. 서명 검증은 M1에서 추가한다.
export const authMiddleware = (): MiddlewareHandler => {
  return async (c: Context, next: Next) => {
    const header = c.req.header('Authorization');

    if (!header || !header.startsWith('Bearer ')) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const token = header.slice('Bearer '.length).trim();

    if (token.length === 0) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    // TODO(M1): SUPABASE_JWT_JWKS_URL의 JWKS로 서명·만료를 검증하고 sub(userId)를 채운 뒤 verified=true로 둔다.
    //   현재는 토큰 존재만 확인하는 미검증 상태이므로 verified=false로 보관한다.
    //   fail-closed: getAuthUser 가드가 미검증 토큰을 인증된 사용자로 오인하지 못하게 막는다.
    const authState: AuthState = { token, verified: false };

    c.set(AUTH_STATE_KEY, authState);

    await next();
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
