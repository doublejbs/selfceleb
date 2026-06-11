// 세션 컨텍스트 소비 훅. SessionProvider 하위에서만 사용한다.
import { useContext } from 'react';
import { SessionContext, type SessionContextValue } from './SessionContext';

export const useSession = (): SessionContextValue => {
  return useContext(SessionContext);
};
