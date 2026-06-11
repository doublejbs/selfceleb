// POST /ig/connect 성공 응답(SPEC §10, M1 §3). 연동된 IG 프로 계정 정보를 반환한다.
import type { AccountType } from '@selfceleb/shared/enums/AccountType';

export interface IgConnectResponse {
  igUserId: string;
  username: string;
  accountType: AccountType;
}
