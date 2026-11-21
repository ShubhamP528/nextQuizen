/* Native modules that don't exist under Jest get small in-memory stand-ins. */

// Secure storage: an in-memory keychain so sign-in/out flows can run in tests
jest.mock('react-native-keychain', () => {
  const store = new Map();
  return {
    setGenericPassword: jest.fn(async (username, password, opts = {}) => {
      store.set(opts.service || 'default', { username, password });
      return true;
    }),
    getGenericPassword: jest.fn(async (opts = {}) => store.get(opts.service || 'default') || false),
    resetGenericPassword: jest.fn(async (opts = {}) => store.delete(opts.service || 'default')),
    __store: store,
  };
});

// Safe-area insets: fixed values instead of the native measurement
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// Integration tests point the app at a real server through this global
if (process.env.QUIZEN_API_URL) global.QUIZEN_API_URL = process.env.QUIZEN_API_URL;
