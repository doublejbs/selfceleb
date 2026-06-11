// 공유 flat config 베이스(ESLint 9). 모든 패키지/앱이 이 배열을 spread 해서 사용한다.
// 프로젝트 컨벤션을 강제한다: if문 중괄호 필수, 화살표 함수 지향, prefer-const, eqeqeq.
// 주의: 이 프로젝트는 string enum을 사용하므로 enum 금지 룰을 추가하지 않는다.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      // if문은 단일 구문이라도 항상 중괄호를 사용한다.
      curly: ['error', 'all'],
      // 함수 선언은 표현식(화살표 함수)으로 작성한다.
      'func-style': ['error', 'expression', { allowArrowFunctions: true }],
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
    },
  },
];
