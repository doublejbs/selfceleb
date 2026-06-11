// POST /ig/connect 요청 본문(SPEC §10, M1 §3). 모바일 OAuth 결과를 worker로 전달한다.
export interface IgConnectRequest {
  code: string;
  redirectUri: string;
}
