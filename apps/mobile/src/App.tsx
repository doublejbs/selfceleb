// 루트 컴포넌트 조립(Scaffolding §3): SafeArea + Navigation + 세션 컨텍스트.
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SessionProvider } from './Auth/SessionProvider';
import { RootNavigator } from './Navigation/RootNavigator';

export const App = () => {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </SessionProvider>
    </SafeAreaProvider>
  );
};
