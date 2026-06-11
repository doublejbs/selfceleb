// 후보 사진 상태(SPEC §9). DB enum candidate_status와 1:1 매핑.
export enum CandidateStatus {
  PENDING = 'PENDING',
  UPLOADED = 'UPLOADED',
  SELECTED = 'SELECTED',
  REJECTED = 'REJECTED',
}
