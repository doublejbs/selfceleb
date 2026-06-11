// IG 연동 상태 조회 훅(M1 §5). 세션이 있을 때 worker /ig/status를 조회해
// RootNavigator가 IgConnect/Home을 분기하도록 한다. 연동 성공 후 refetch로 재조회한다.
import { useCallback, useEffect, useState } from 'react';
import { getIgStatus } from '../Api/WorkerApi';

interface IgStatusState {
  // 조회 중 여부. true면 로딩 인디케이터를 보여준다.
  isLoading: boolean;
  // 연동 여부. 미조회/실패 시 null.
  connected: boolean | null;
  // 상태를 다시 조회한다(연동 완료 직후 호출).
  refetch: () => void;
}

interface Params {
  // 세션이 없으면 조회하지 않는다(false면 idle 유지).
  enabled: boolean;
}

export const useIgStatus = ({ enabled }: Params): IgStatusState => {
  const [isLoading, setIsLoading] = useState(false);
  const [connected, setConnected] = useState<boolean | null>(null);

  const fetchStatus = useCallback(async () => {
    setIsLoading(true);

    try {
      const status = await getIgStatus();

      setConnected(status.connected);
    } catch {
      // 조회 실패 시 미연동으로 간주해 연동 화면을 노출한다(fail-safe: 사용자가 재시도 가능).
      setConnected(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      // 세션이 없으면 상태를 초기화한다.
      setConnected(null);
      setIsLoading(false);

      return;
    }

    void fetchStatus();
  }, [enabled, fetchStatus]);

  const refetch = useCallback(() => {
    void fetchStatus();
  }, [fetchStatus]);

  return {
    isLoading,
    connected,
    refetch,
  };
};
