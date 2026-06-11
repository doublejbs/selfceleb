// service role 키로 Supabase 클라이언트를 생성한다(RLS 우회, worker 전용 — Scaffolding §4.3).
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Env } from '../Config/Env';

// 서비스 롤 클라이언트 팩토리. 세션 영속화는 서버에서 불필요하므로 비활성화한다.
export const createSupabaseService = (env: Env): SupabaseClient => {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};
