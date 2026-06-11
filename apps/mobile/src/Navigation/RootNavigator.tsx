// 루트 내비게이터(Scaffolding §3). 세션 유무에 따라 로그인/홈 스택을 분기한다.
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSession } from '../Auth/UseSession';
import { SignInScreen } from '../Screens/SignInScreen';
import { HomeScreen } from '../Screens/HomeScreen';

const Stack = createNativeStackNavigator();

export const RootNavigator = () => {
  const { session, isLoading } = useSession();

  // 저장된 세션 복원 중에는 로딩 인디케이터를 보여준다.
  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <Stack.Navigator>
      {session ? (
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'selfceleb' }} />
      ) : (
        <Stack.Screen name="SignIn" component={SignInScreen} options={{ headerShown: false }} />
      )}
    </Stack.Navigator>
  );
};
