// 게시 결과 상태(SPEC F10). DB enum publish_status와 1:1 매핑.
export enum PublishStatus {
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
}
