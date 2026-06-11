// IG 연동 시 대상이 프로(비즈니스/크리에이터) 계정이 아닐 때 던지는 도메인 에러(SPEC F1.3).
// 라우트는 이 에러를 422 NOT_PROFESSIONAL 응답으로 매핑한다.
export class NotProfessionalError extends Error {
  constructor(message = 'Instagram account is not a professional (business/creator) account') {
    super(message);

    // 트랜스파일 환경에서도 instanceof가 동작하도록 프로토타입을 복원한다.
    this.name = 'NotProfessionalError';
    Object.setPrototypeOf(this, NotProfessionalError.prototype);
  }
}
