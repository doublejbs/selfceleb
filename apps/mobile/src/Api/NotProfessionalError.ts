// IG 연동 대상이 프로(비즈니스/크리에이터) 계정이 아닐 때 worker가 422로 응답하면
// WorkerApi가 이 에러로 변환해 throw 한다(SPEC F1.3). UI는 이를 잡아 프로 전환을 안내한다.
// 모바일측 클래스로, worker의 동명 도메인 에러와는 별개다(계약은 422 NOT_PROFESSIONAL).
export class NotProfessionalError extends Error {
  constructor(message = 'Instagram 계정이 프로(비즈니스/크리에이터) 계정이 아닙니다.') {
    super(message);

    // 트랜스파일 환경에서도 instanceof가 동작하도록 프로토타입을 복원한다.
    this.name = 'NotProfessionalError';
    Object.setPrototypeOf(this, NotProfessionalError.prototype);
  }
}
