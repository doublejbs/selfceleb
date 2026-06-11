// Expo 기본 Babel 프리셋. expo run:ios / metro 트랜스폼에 사용한다.
module.exports = (api) => {
  api.cache(true);

  return {
    presets: ['babel-preset-expo'],
  };
};
