// SignInScreen 렌더 스모크 테스트(Scaffolding §7, M1 §6).
// Supabase 클라이언트를 목으로 대체해 실제 Env 로딩(EXPO_PUBLIC_*)·네트워크 없이 렌더만 검증한다.
import { act, fireEvent, render, screen } from '@testing-library/react-native';

// SupabaseClient는 import 시 createClient를 호출하므로 모듈 전체를 목으로 대체한다.
// jest.mock 팩토리는 호이스팅되므로, 외부 변수 참조 대신 팩토리 내부에서 jest.fn을 만든다.
jest.mock('../Supabase/SupabaseClient', () => ({
  supabase: {
    auth: {
      signInWithOtp: jest.fn(async () => ({ error: null })),
      verifyOtp: jest.fn(async () => ({ error: null })),
    },
  },
}));

import { SignInScreen } from './SignInScreen';
import { supabase } from '../Supabase/SupabaseClient';

// 목 함수 핸들을 타입 안전하게 꺼낸다(오버로드 시그니처라 unknown 경유 캐스팅).
const mockedSignInWithOtp = supabase.auth.signInWithOtp as unknown as jest.Mock;

describe('SignInScreen', () => {
  beforeEach(() => {
    mockedSignInWithOtp.mockClear();
  });

  it('이메일 입력 단계에서 이메일 필드와 코드 받기 버튼을 렌더한다', () => {
    render(<SignInScreen />);

    expect(screen.getByLabelText('이메일 주소')).toBeTruthy();
    expect(screen.getByText('코드 받기')).toBeTruthy();
  });

  it('이메일 입력 후 코드 받기를 누르면 signInWithOtp를 호출한다', async () => {
    render(<SignInScreen />);

    fireEvent.changeText(screen.getByLabelText('이메일 주소'), 'user@example.com');

    // 비동기 핸들러(코드 발송 후 단계 전환)가 완료될 때까지 act로 감싼다.
    await act(async () => {
      fireEvent.press(screen.getByText('코드 받기'));
    });

    expect(mockedSignInWithOtp).toHaveBeenCalledWith({ email: 'user@example.com' });
  });
});
