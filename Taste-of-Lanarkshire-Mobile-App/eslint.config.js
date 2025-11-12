// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      // Build outputs
      'dist/**/*',
      'build/**/*',
      'web-build/**/*',
      '.expo/**/*',
      '.expo-shared/**/*',
      
      // Generated native directories
      'ios/**/*',
      'android/**/*',
      
      // Dependencies
      'node_modules/**/*',
      
      // Environment and config
      '.env',
      '.env.*',
      'expo-env.d.ts',
      
      // Cache and logs
      '.cache/**/*',
      '*.log',
      '.metro-health-check*',
      'npm-debug.*',
      'yarn-debug.*',
      'yarn-error.*',
      
      // Editor and OS files
      '.DS_Store',
      '*.pem',
      '.idea/**/*',
      '.vscode/**/*',
      '*.swp',
      '*.swo',
      
      // Test coverage output
      'coverage/**/*',
      
      // TypeScript build info
      '*.tsbuildinfo',
      
      // Misc mobile app files
      '*.jks',
      '*.p8',
      '*.p12',
      '*.key',
      '*.mobileprovision',
      '*.orig.*',
      '.kotlin/**/*',
    ],
    // Keep rule overrides minimal: only disable unescaped-entities
    rules: {
      // Allow unescaped apostrophes in JSX (disable the rule that requires escaping)
      'react/no-unescaped-entities': 'off'
      // Note: removed the custom @typescript-eslint/no-unused-vars override so unused-vars
      // will continue to be enforced (as an error) by the base config.
    },
  },
]);
