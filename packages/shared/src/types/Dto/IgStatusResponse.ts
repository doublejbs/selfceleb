// GET /ig/status 응답(SPEC §10, M1 §3). 연동 여부·계정 유형·username을 반환한다.
import type { AccountType } from '@selfceleb/shared/enums/AccountType';

export interface IgStatusResponse {
  connected: boolean;
  accountType?: AccountType;
  username?: string;
}
