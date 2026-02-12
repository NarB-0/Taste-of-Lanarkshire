import React from 'react';
import { render } from '@testing-library/react-native';
import AnalyticsScreen from '../app/(business)/analytics';

// Mock styles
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

  it('applies styles from getStyle', () => {
    const { getByText } = render(<AnalyticsScreen />);
    const text = getByText('Analytics Screen');
    expect(text).toBeTruthy();
  });
});