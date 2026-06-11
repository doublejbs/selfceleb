// 로그인 화면 스텁(SPEC F1.1). M1에서 Supabase Auth 연동을 구현한다.
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export const SignInScreen = () => {
  // TODO(M1): 이메일 OTP 로그인 — supabase.auth.signInWithOtp({ email }).
  const handleEmailSignIn = () => {};

  // TODO(M1): 소셜 로그인(Apple 등) — supabase.auth.signInWithOAuth + expo-auth-session.
  const handleSocialSignIn = () => {};

  return (
    <View style={styles.container}>
      <Text style={styles.title}>selfceleb</Text>
      <Text style={styles.subtitle}>셀프 브랜딩 자동화</Text>

      <TouchableOpacity style={styles.button} onPress={handleEmailSignIn}>
        <Text style={styles.buttonText}>이메일로 시작하기</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={handleSocialSignIn}>
        <Text style={styles.buttonText}>소셜 계정으로 시작하기</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
  },
  button: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#111',
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#444',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
