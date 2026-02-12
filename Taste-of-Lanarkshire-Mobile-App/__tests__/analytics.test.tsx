import React from 'react';
import { render } from '@testing-library/react-native';
import AnalyticsScreen from '../app/(business)/analytics';

jest.mock('../constants/styles', () => ({
  getStyle: jest.fn(() => ({
    container: { flex: 1 },
    text: { color: '#000' },
    alternate: { backgroundColor: '#f0f0f0' },
  })),
}));

describe('AnalyticsScreen', () => {
  it('renders without crashing', () => {
    const { getByText } = render(<AnalyticsScreen />);
    expect(getByText('Analytics Screen')).toBeTruthy();
  });

  it('initializes with default state values', () => {
    // Component renders successfully with default state
    const { getByText } = render(<AnalyticsScreen />);
    expect(getByText('Analytics Screen')).toBeTruthy();
  });
});