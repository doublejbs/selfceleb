// 로그인 폼 뷰(컨벤션: *View 분리). 단계(이메일/코드)에 따라 입력 필드와 버튼을 렌더한다.
// 비즈니스 로직은 보유하지 않고 props로 받은 상태·핸들러만 사용한다.
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SignInStep } from './SignInStep';

interface Props {
  step: SignInStep;
  email: string;
  code: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  onEmailChange: (value: string) => void;
  onCodeChange: (value: string) => void;
  onSendCode: () => void;
  onVerifyCode: () => void;
  onResetToEmail: () => void;
}

export const SignInFormView = ({
  step,
  email,
  code,
  isSubmitting,
  errorMessage,
  onEmailChange,
  onCodeChange,
  onSendCode,
  onVerifyCode,
  onResetToEmail,
}: Props) => {
  const isEmailStep = step === SignInStep.EMAIL;

  return (
    <View style={styles.form}>
      {isEmailStep ? (
        <TextInput
          style={styles.input}
          placeholder="이메일 주소"
          placeholderTextColor="#999"
          value={email}
          onChangeText={onEmailChange}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          editable={!isSubmitting}
          accessibilityLabel="이메일 주소"
        />
      ) : (
        <>
          <Text style={styles.hint}>{email}(으)로 보낸 코드를 입력해 주세요.</Text>
          <TextInput
            style={styles.input}
            placeholder="인증 코드"
            placeholderTextColor="#999"
            value={code}
            onChangeText={onCodeChange}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            editable={!isSubmitting}
            accessibilityLabel="인증 코드"
          />
        </>
      )}

      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

      <TouchableOpacity
        style={[styles.button, isSubmitting && styles.buttonDisabled]}
        onPress={isEmailStep ? onSendCode : onVerifyCode}
        disabled={isSubmitting}
        accessibilityRole="button"
      >
        {isSubmitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>{isEmailStep ? '코드 받기' : '로그인'}</Text>
        )}
      </TouchableOpacity>

      {!isEmailStep ? (
        <TouchableOpacity
          style={styles.linkButton}
          onPress={onResetToEmail}
          disabled={isSubmitting}
          accessibilityRole="button"
        >
          <Text style={styles.linkText}>이메일 다시 입력</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  form: {
    width: '100%',
    gap: 12,
  },
  hint: {
    fontSize: 14,
    color: '#666',
  },
  input: {
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    fontSize: 16,
    color: '#111',
  },
  error: {
    fontSize: 14,
    color: '#c0392b',
  },
  button: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  linkButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  linkText: {
    fontSize: 14,
    color: '#666',
    textDecorationLine: 'underline',
  },
});
