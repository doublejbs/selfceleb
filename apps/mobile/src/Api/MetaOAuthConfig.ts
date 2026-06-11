// Meta(Instagram with Instagram Login) OAuth 설정(M1 §4).
// Meta 앱이 아직 없으므로 엔드포인트·clientId·스코프는 상수 + TODO로 두고 구조만 완성한다.
// 라이브 동작은 Meta 앱 심사·자격증명 확보 후 가능(이연).
import * as AuthSession from 'expo-auth-session';

// TODO(M-review): Meta 앱 설정 후 확정.
//   - clientId: Meta 앱 ID(EXPO_PUBLIC_META_APP_ID로 주입 예정, 시크릿 아님).
//     client_secret은 절대 모바일에 넣지 않는다(worker 전용, code 교환은 worker가 수행).
//   - authorizationEndpoint/tokenEndpoint: "Instagram API with Instagram Login" 경로 확정.
//   - scopes: instagram_business_basic, instagram_business_content_publish 등 심사 통과 스코프.
export const META_OAUTH_CLIENT_ID = 'TODO_META_APP_ID';

// TODO(M-review): Meta 앱 설정 후 확정(가정값 — 라이브 불가).
export const META_OAUTH_DISCOVERY: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: 'https://www.instagram.com/oauth/authorize',
  tokenEndpoint: 'https://api.instagram.com/oauth/access_token',
};

// TODO(M-review): Meta 앱 심사 통과 스코프로 확정.
export const META_OAUTH_SCOPES: string[] = [
  'instagram_business_basic',
  'instagram_business_content_publish',
];

// OAuth 리다이렉트 URI. app.json의 scheme(selfceleb)을 사용해 생성한다.
// worker /ig/connect에도 동일 값을 redirectUri로 전달해 code 교환 시 일치시킨다.
export const buildRedirectUri = (): string => {
  // TODO(M-review): Meta 앱에 등록한 리다이렉트 URI와 정확히 일치시켜야 한다.
  return AuthSession.makeRedirectUri({ scheme: 'selfceleb', path: 'oauth/instagram' });
};
