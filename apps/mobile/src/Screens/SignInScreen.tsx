// 로그인 화면(SPEC F1.1, M1 §2): Supabase 이메일 OTP 2단계 로그인.
// 상태·핸들러는 useSignInState 훅, 폼 UI는 SignInFormView로 분리(글로벌 컨벤션).
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { SignInFormView } from './SignInFormView';
import { useSignInState } from './UseSignInState';

export const SignInScreen = () => {
  const {
    step,
    email,
    code,
    isSubmitting,
    errorMessage,
    handleEmailChange,
    handleCodeChange,
    handleSendCode,
    handleVerifyCode,
    handleResetToEmail,
  } = useSignInState();

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <Text style={styles.title}>selfceleb</Text>
        <Text style={styles.subtitle}>셀프 브랜딩 자동화</Text>

        <SignInFormView
          step={step}
          email={email}
          code={code}
          isSubmitting={isSubmitting}
          errorMessage={errorMessage}
          onEmailChange={handleEmailChange}
          onCodeChange={handleCodeChange}
          onSendCode={handleSendCode}
          onVerifyCode={handleVerifyCode}
          onResetToEmail={handleResetToEmail}
        />
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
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
});
