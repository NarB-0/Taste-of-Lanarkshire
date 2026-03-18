const mockRouter = {
  replace: jest.fn(),
  dismissAll: jest.fn(),
  push: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};

module.exports = {
  Link: ({ children }) => children,
  Redirect: 'Redirect',
  Stack: 'Stack',
  Tabs: 'Tabs',
  
  router: mockRouter,
  useRouter: jest.fn(() => mockRouter),

  // Common hooks used in expo-router apps
  useLocalSearchParams: jest.fn(() => ({})),
  usePathname: jest.fn(() => '/'),
};
