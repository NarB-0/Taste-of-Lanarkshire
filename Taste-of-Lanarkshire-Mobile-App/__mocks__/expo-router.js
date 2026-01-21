module.exports = {
  Link: ({ children }) => children,
  router: { replace: jest.fn(),dismissAll: jest.fn(), push: jest.fn(),},
};
