// 이메일 OTP 로그인 상태·핸들러(M1 §2, 글로벌 컨벤션: use<Name>State).
// 1) signInWithOtp({ email })로 코드 발송 → 2) verifyOtp({ email, token, type: 'email' })로 검증.
// 검증 성공 시 onAuthStateChange가 세션을 갱신해 RootNavigator가 화면을 전환한다.
import { useState } from 'react';
import { supabase } from '../Supabase/SupabaseClient';
import { SignInStep } from './SignInStep';

interface SignInState {
  step: SignInStep;
  email: string;
  code: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  handleEmailChange: (value: string) => void;
  handleCodeChange: (value: string) => void;
  // 이메일로 OTP 코드를 발송하고 코드 입력 단계로 넘어간다.
  handleSendCode: () => Promise<void>;
  // 입력한 코드를 검증해 세션을 생성한다.
  handleVerifyCode: () => Promise<void>;
  // 코드 단계에서 이메일을 고치러 되돌아간다.
  handleResetToEmail: () => void;
}

// 간단한 이메일 형식 검증(클라이언트 1차). 서버가 최종 검증한다.
const isValidEmail = (value: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
};

export const useSignInState = (): SignInState => {
  const [step, setStep] = useState<SignInStep>(SignInStep.EMAIL);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleEmailChange = (value: string) => {
    setEmail(value);

    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleCodeChange = (value: string) => {
    setCode(value);

    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleSendCode = async () => {
    const trimmedEmail = email.trim();

    if (!isValidEmail(trimmedEmail)) {
      setErrorMessage('올바른 이메일 주소를 입력해 주세요.');

      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const { error } = await supabase.auth.signInWithOtp({ email: trimmedEmail });

      if (error) {
        setErrorMessage('코드 발송에 실패했습니다. 잠시 후 다시 시도해 주세요.');

        return;
      }

      setStep(SignInStep.CODE);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyCode = async () => {
    const trimmedCode = code.trim();

    if (trimmedCode.length === 0) {
      setErrorMessage('이메일로 받은 코드를 입력해 주세요.');

      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: trimmedCode,
        type: 'email',
      });

      if (error) {
        setErrorMessage('코드가 올바르지 않거나 만료되었습니다. 다시 확인해 주세요.');

        return;
      }

      // 성공 시 세션은 onAuthStateChange로 반영되며, 별도 내비게이션 호출은 불필요하다.
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetToEmail = () => {
    setStep(SignInStep.EMAIL);
    setCode('');
    setErrorMessage(null);
  };

  return {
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
  };
};
