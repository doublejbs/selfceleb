// Supabase 클라이언트(Scaffolding §6). 인증·Realtime·Storage 업로드에 사용한다.
// 세션 토큰은 expo-secure-store(키체인)에 보관한다.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { env } from '../Config/Env';

// supabase-js의 storage 인터페이스를 SecureStore로 구현한 어댑터.
const secureStoreAdapter = {
  getItem: (key: string): Promise<string | null> => {
    return SecureStore.getItemAsync(key);
  },
  setItem: (key: string, value: string): Promise<void> => {
    return SecureStore.setItemAsync(key, value);
  },
  removeItem: (key: string): Promise<void> => {
    return SecureStore.deleteItemAsync(key);
  },
};

// 앱 전역에서 공유하는 단일 Supabase 클라이언트.
export const supabase: SupabaseClient = createClient(env.supabaseUrl, env.supabaseAnonKey, {
  auth: {
    storage: secureStoreAdapter,
    persistSession: true,
    autoRefreshToken: true,
    // RN 환경에는 URL 기반 세션 감지가 없으므로 비활성화한다.
    detectSessionInUrl: false,
  },
});
