const mockRouter = {
  replace: jest.fn(),
  dismissAll: jest.fn(),
  push: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};

module.exports = {
  Link: ({ children }) => children,
  router: mockRouter,
  useRouter: () => mockRouter,
};
