// HomeScreen 렌더 스모크 테스트(Scaffolding §7). 핵심 텍스트가 표시되는지만 확인한다.
import { render, screen } from '@testing-library/react-native';
import { HomeScreen } from './HomeScreen';

describe('HomeScreen', () => {
  it('"오늘의 게시물" 헤딩을 렌더한다', () => {
    render(<HomeScreen />);

    expect(screen.getByText('오늘의 게시물')).toBeTruthy();
  });
});
