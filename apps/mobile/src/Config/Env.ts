// 모바일 공개 환경변수 로드·검증(Scaffolding §6).
// EXPO_PUBLIC_ 접두사 변수만 클라이언트 번들에 노출된다. 시크릿은 절대 포함하지 않는다.

interface MobileEnv {
  supabaseUrl: string;
  supabaseAnonKey: string;
  workerUrl: string;
}

// 누락 시 명확한 에러로 조기에 실패시킨다.
export const loadEnv = (): MobileEnv => {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const workerUrl = process.env.EXPO_PUBLIC_WORKER_URL;

  if (!supabaseUrl) {
    throw new Error('Missing environment variable: EXPO_PUBLIC_SUPABASE_URL');
  }

  if (!supabaseAnonKey) {
    throw new Error('Missing environment variable: EXPO_PUBLIC_SUPABASE_ANON_KEY');
  }

  if (!workerUrl) {
    throw new Error('Missing environment variable: EXPO_PUBLIC_WORKER_URL');
  }

  return {
    supabaseUrl,
    supabaseAnonKey,
    workerUrl,
  };
};

export const env = loadEnv();
