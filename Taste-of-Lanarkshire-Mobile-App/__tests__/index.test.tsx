// this is a minimal test to check if index page exports a component.

import IndexScreen from '../app/index';

describe('app/index module', () => {
  it('exports a component (default export)', () => {
    expect(IndexScreen).toBeDefined();
    expect(typeof IndexScreen).toBe('function');
  });
});
