// 프로 계정 전환 안내 뷰(SPEC F1.3). 개인 계정으로 연동 시도 시 표시한다.
// 개인 계정은 자동 게시·Business Discovery가 불가하므로 프로 전환을 안내한다.
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface Props {
  // 안내를 닫고 다시 연동을 시도하도록 되돌리는 콜백.
  onRetry: () => void;
}

export const ProfessionalUpgradeNoticeView = ({ onRetry }: Props) => {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>프로 계정이 필요해요</Text>
      <Text style={styles.body}>
        selfceleb는 Instagram 프로(비즈니스 또는 크리에이터) 계정에서만 사용할 수 있습니다. 자동
        게시와 톤 분석이 프로 계정에서만 동작하기 때문이에요.
      </Text>
      <Text style={styles.body}>
        Instagram 앱의 설정에서 계정을 프로 계정으로 전환한 뒤 다시 연동해 주세요.
      </Text>

      <TouchableOpacity style={styles.button} onPress={onRetry} accessibilityRole="button">
        <Text style={styles.buttonText}>전환 후 다시 연동</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 12,
    alignItems: 'center',
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  body: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
  button: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#111',
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
