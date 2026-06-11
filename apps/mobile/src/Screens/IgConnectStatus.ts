// IG 연동 플로우의 상태(M1 §4). UI 분기에 사용한다.
export enum IgConnectStatus {
  // 연동 시작 전 안내 화면.
  IDLE = 'IDLE',
  // OAuth 진행 또는 worker 연동 요청 중.
  CONNECTING = 'CONNECTING',
  // 개인 계정이라 연동이 차단됨(F1.3) — 프로 전환 안내를 띄운다.
  NOT_PROFESSIONAL = 'NOT_PROFESSIONAL',
  // 그 외 오류(OAuth 취소·네트워크·서버 오류 등).
  ERROR = 'ERROR',
}
