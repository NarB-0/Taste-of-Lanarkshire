module.exports = {
  preset: 'jest-expo',
  testEnvironment: 'jsdom',
  testTimeout: 15000,
  moduleNameMapper: {
    '^expo-router$': '<rootDir>/__mocks__/expo-router.js',
    '^@/contexts/AuthContext$': '<rootDir>/__mocks__/AuthContext.js',
    '^@/contexts/BusinessRegistrationContext$': '<rootDir>/__mocks__/BusinessRegistrationContext.js',
    '^$react-native-purchases': '<rootDir>/__mocks__/react-native-purchases.ts',
  },
};
