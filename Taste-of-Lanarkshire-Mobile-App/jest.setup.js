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

// no export required
