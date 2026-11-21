module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['./jest.setup.js'],
  // ESM-only packages that need transforming
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-screens|react-native-safe-area-context|react-native-svg|@tanstack)/)',
  ],
  // Integration tests need a running server; run them with `npm run test:integration`
  testPathIgnorePatterns: process.env.QUIZEN_API_URL ? ['/node_modules/'] : ['/node_modules/', '\\.integration\\.test\\.'],
};
