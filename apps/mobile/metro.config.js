// Metro 설정: pnpm 모노레포 + 심링크 지원.
// 워크스페이스 루트를 watch 하고 @selfceleb/shared TS 소스를 심링크로 해소한다.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// 워크스페이스 루트 전체를 watch 해 패키지 변경을 반영한다.
config.watchFolders = [workspaceRoot];

// 앱과 워크스페이스 루트의 node_modules를 모두 탐색한다.
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// pnpm 심링크를 따라가도록 한다(@selfceleb/shared 등).
config.resolver.unstable_enableSymlinks = true;

// 모노레포에서 상위 디렉토리로 거슬러 올라가는 모듈 탐색을 비활성화한다.
config.resolver.disableHierarchicalLookup = true;

module.exports = config;
