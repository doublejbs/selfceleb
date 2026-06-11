// IG 연동 상태·핸들러(M1 §4, 글로벌 컨벤션: use<Name>State).
// expo-auth-session으로 Meta OAuth를 시작해 code를 얻고, worker /ig/connect로 연동을 완료한다.
// 개인 계정(422)은 NotProfessionalError로 잡아 프로 전환 안내 상태로 전환한다(F1.3).
import { useState } from 'react';
import * as AuthSession from 'expo-auth-session';
import { connectIg } from '../Api/WorkerApi';
import { NotProfessionalError } from '../Api/NotProfessionalError';
import {
  META_OAUTH_CLIENT_ID,
  META_OAUTH_DISCOVERY,
  META_OAUTH_SCOPES,
  buildRedirectUri,
} from '../Api/MetaOAuthConfig';
import { IgConnectStatus } from './IgConnectStatus';

interface IgConnectState {
  status: IgConnectStatus;
  errorMessage: string | null;
  // OAuth 요청 객체가 준비됐는지(준비 전에는 연동 버튼을 비활성화).
  isReady: boolean;
  // 연동을 시작한다(OAuth → worker 교환).
  handleConnect: () => Promise<void>;
  // 오류/안내 상태에서 초기 화면으로 되돌린다.
  handleRetry: () => void;
}

interface Params {
  // 연동 성공 시 호출. 보통 RootNavigator가 getIgStatus를 재조회하게 한다.
  onConnected: () => void;
}

export const useIgConnectState = ({ onConnected }: Params): IgConnectState => {
  const [status, setStatus] = useState<IgConnectStatus>(IgConnectStatus.IDLE);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const redirectUri = buildRedirectUri();

  // Meta OAuth code 요청. discovery/scopes/clientId는 MetaOAuthConfig의 TODO(M-review) 상수.
  const [request, , promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: META_OAUTH_CLIENT_ID,
      scopes: META_OAUTH_SCOPES,
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
    },
    META_OAUTH_DISCOVERY,
  );

  const handleConnect = async () => {
    setStatus(IgConnectStatus.CONNECTING);
    setErrorMessage(null);

    try {
      // 1) Meta OAuth 동의 화면을 띄워 code를 받는다.
      const result = await promptAsync();

      if (result.type !== 'success' || !result.params.code) {
        // 사용자가 취소했거나 code가 없으면 오류로 처리한다.
        setStatus(IgConnectStatus.ERROR);
        setErrorMessage('Instagram 인증이 완료되지 않았습니다. 다시 시도해 주세요.');

        return;
      }

      // 2) worker가 code를 토큰으로 교환하고 프로 계정 검증·저장까지 수행한다.
      await connectIg({ code: result.params.code, redirectUri });

      onConnected();
    } catch (error) {
      if (error instanceof NotProfessionalError) {
        // F1.3: 개인 계정 → 프로 전환 안내 화면으로 전환한다.
        setStatus(IgConnectStatus.NOT_PROFESSIONAL);

        return;
      }

      setStatus(IgConnectStatus.ERROR);
      setErrorMessage('연동 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    }
  };

  const handleRetry = () => {
    setStatus(IgConnectStatus.IDLE);
    setErrorMessage(null);
  };

  return {
    status,
    errorMessage,
    isReady: request !== null,
    handleConnect,
    handleRetry,
  };
};
