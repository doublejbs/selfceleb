// Supabase 세션 컨텍스트 제공자(Scaffolding §3). onAuthStateChange를 구독해 세션을 동기화한다.
import { useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../Supabase/SupabaseClient';
import { SessionContext } from './SessionContext';

interface Props {
  children: ReactNode;
}

export const SessionProvider = ({ children }: Props) => {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // 저장된 세션을 복원한다.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setIsLoading(false);
    });

    // 로그인/로그아웃/토큰 갱신 이벤트를 구독한다.
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  return (
    <SessionContext.Provider value={{ session, isLoading }}>{children}</SessionContext.Provider>
  );
};
