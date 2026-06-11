// 앱 엔트리(package.json main). supabase-js가 요구하는 URL 폴리필을 가장 먼저 로드한다.
import 'react-native-url-polyfill/auto';
import { registerRootComponent } from 'expo';
import { App } from './App';

// Expo 런타임에 루트 컴포넌트를 등록한다(AppRegistry 래핑).
registerRootComponent(App);
