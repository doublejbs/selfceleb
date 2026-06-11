// 세션 컨텍스트 정의. Provider(SessionProvider)와 소비 훅(UseSession)이 공유한다.
import { createContext } from 'react';
import type { Session } from '@supabase/supabase-js';

export interface SessionContextValue {
  session: Session | null;
  // 초기 세션 복원이 끝나기 전 true. 스플래시/로딩 분기에 사용한다.
  isLoading: boolean;
}

export const SessionContext = createContext<SessionContextValue>({
  session: null,
  isLoading: true,
});
