// Instagram 연동 화면(SPEC F1.2/F1.3, M1 §4). 온보딩에서 IG 프로 계정을 연동한다.
// 상태·OAuth 로직은 useIgConnectState 훅, 개인 계정 안내는 ProfessionalUpgradeNoticeView로 분리.
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useIgConnectState } from './UseIgConnectState';
import { IgConnectStatus } from './IgConnectStatus';
import { ProfessionalUpgradeNoticeView } from './ProfessionalUpgradeNoticeView';

interface Props {
  // 연동 성공 시 호출. RootNavigator가 IG 상태를 재조회해 홈으로 전환하게 한다.
  onConnected: () => void;
}

export const IgConnectScreen = ({ onConnected }: Props) => {
  const { status, errorMessage, isReady, handleConnect, handleRetry } = useIgConnectState({
    onConnected,
  });

  // F1.3: 개인 계정이면 프로 전환 안내를 전체 화면으로 보여준다.
  if (status === IgConnectStatus.NOT_PROFESSIONAL) {
    return (
      <View style={styles.container}>
        <ProfessionalUpgradeNoticeView onRetry={handleRetry} />
      </View>
    );
  }

  const isConnecting = status === IgConnectStatus.CONNECTING;

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Instagram 연동</Text>
      <Text style={styles.body}>
        오늘 찍은 사진으로 게시물 초안을 준비하려면 Instagram 프로 계정을 연동해 주세요.
      </Text>

      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

      <TouchableOpacity
        style={[styles.button, (!isReady || isConnecting) && styles.buttonDisabled]}
        onPress={handleConnect}
        disabled={!isReady || isConnecting}
        accessibilityRole="button"
      >
        {isConnecting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Instagram 계정 연동</Text>
        )}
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
  heading: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  body: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 12,
  },
  error: {
    fontSize: 14,
    color: '#c0392b',
    textAlign: 'center',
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
});
