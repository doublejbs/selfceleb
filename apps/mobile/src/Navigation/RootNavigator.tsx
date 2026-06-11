// 루트 내비게이터(Scaffolding §3, M1 §5). 세션·IG 연동 상태에 따라 화면을 분기한다.
//   세션 없음            → SignIn
//   세션 있음 + IG 미연동 → IgConnect
//   세션 있음 + IG 연동됨 → Home
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSession } from '../Auth/UseSession';
import { SignInScreen } from '../Screens/SignInScreen';
import { IgConnectScreen } from '../Screens/IgConnectScreen';
import { HomeScreen } from '../Screens/HomeScreen';
import { useIgStatus } from './UseIgStatus';

const Stack = createNativeStackNavigator();

// 세션 복원·IG 상태 조회 중 보여줄 로딩 화면.
const LoadingView = () => {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator />
    </View>
  );
};

export const RootNavigator = () => {
  const { session, isLoading: isSessionLoading } = useSession();

  // 세션이 있을 때만 IG 상태를 조회한다(미로그인 시 worker 호출 불필요).
  const {
    connected,
    isLoading: isIgStatusLoading,
    refetch,
  } = useIgStatus({
    enabled: Boolean(session),
  });

  // 저장된 세션 복원 중에는 로딩 인디케이터를 보여준다.
  if (isSessionLoading) {
    return <LoadingView />;
  }

  // 미로그인: 로그인 화면.
  if (!session) {
    return (
      <Stack.Navigator>
        <Stack.Screen name="SignIn" component={SignInScreen} options={{ headerShown: false }} />
      </Stack.Navigator>
    );
  }

  // 로그인 상태인데 IG 상태를 아직 모르면(초기/조회 중) 로딩을 보여준다.
  if (connected === null || isIgStatusLoading) {
    return <LoadingView />;
  }

  return (
    <Stack.Navigator>
      {connected ? (
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'selfceleb' }} />
      ) : (
        <Stack.Screen name="IgConnect" options={{ title: 'Instagram 연동' }}>
          {() => <IgConnectScreen onConnected={refetch} />}
        </Stack.Screen>
      )}
    </Stack.Navigator>
  );
};
