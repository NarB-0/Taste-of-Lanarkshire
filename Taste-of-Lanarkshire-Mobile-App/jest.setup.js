// Jest setup: run before tests to stub native modules that Jest can't provide.
// Provide a minimal TurboModuleRegistry and NativeModules.DevMenu/DevSettings
// so React Native code that queries them at require-time doesn't error.
global.TurboModuleRegistry = global.TurboModuleRegistry || {
  getEnforcing: (name) => {
    if (name === 'DevMenu') {
      return { show: () => {} };
    }
    return {};
  },
};

global.__DEV__ = true;
global.NativeModules = global.NativeModules || {};
global.NativeModules.DevSettings = global.NativeModules.DevSettings || {
  addMenuItem: () => {},
  reload: () => {},
};
global.NativeModules.DevMenu = global.NativeModules.DevMenu || { show: () => {} };


require('@testing-library/jest-native/extend-expect');

// Mock Expo modules
jest.mock('expo-constants', () => ({
  expoConfig: {
    extra: {
      firebaseApiKey: 'test-key',
      firebaseProjectId: 'test-project',
      firebaseAuthDomain: 'test.firebaseapp.com',
      firebaseStorageBucket: 'test.appspot.com',
      firebaseMessagingSenderId: '123456',
      firebaseAppId: 'test-app-id',
    },
  },
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Mock react-native-chart-kit
jest.mock('react-native-chart-kit', () => ({
  LineChart: 'LineChart',
}));

// Silence expected warnings/errors in tests
const originalError = console.error;
const originalWarn = console.warn;

beforeAll(() => {
  console.error = (...args) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Warning: ReactDOM.render')
    ) {
      return;
    }
    originalError.call(console, ...args);
  };

  console.warn = (...args) => {
    if (
      typeof args[0] === 'string' &&
      (args[0].includes('Animated:') || args[0].includes('flexWrap:'))
    ) {
      return;
    }
    originalWarn.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
  console.warn = originalWarn;
});