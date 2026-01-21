module.exports = {
  preset: 'jest-expo',
  testEnvironment: 'jsdom',
  moduleNameMapper: {
    '^expo-router$': '<rootDir>/__mocks__/expo-router.js',
    '^@/contexts/AuthContext$': '<rootDir>/__mocks__/AuthContext.js',
    '^@/contexts/BusinessRegistrationContext$': '<rootDir>/__mocks__/BusinessRegistrationContext.js',
  },
};
