import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import AnalyticsScreen from '../app/(business)/analytics';
import { getDocs } from 'firebase/firestore';

/**
 * Mutable auth so we can simulate logged-out state correctly.
 */
const authMock: { currentUser: null | { uid: string } } = {
  currentUser: { uid: 'test-user-id' },
};

jest.mock('@/config/firebase', () => ({
  db: {},
  auth: authMock,
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  getDocs: jest.fn(),
}));

jest.mock('@/constants/styles', () => ({
  getStyle: jest.fn(() => ({
    container: { flex: 1 },
    text: { color: '#000' },
    alternate: { backgroundColor: '#f0f0f0' },
  })),
}));

describe('AnalyticsScreen', () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    authMock.currentUser = { uid: 'test-user-id' };

    // Default: always return a valid snapshot so we never read `.empty` of undefined.
    (getDocs as jest.Mock).mockResolvedValue({
      empty: false,
      docs: [
        {
          id: 'business-id',
          data: () => ({
            analytics: { views: 0, clickThroughs: 0, saves: 0 },
            avgRating: 0,
          }),
        },
      ],
    });

    // Silence expected error logs in tests (network error tests)
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('shows loading state initially and then loads screen', async () => {
    const { getByText, findByText } = render(<AnalyticsScreen />);
    expect(getByText('Loading analytics...')).toBeTruthy();
    expect(await findByText('Business Insights')).toBeTruthy();
  });

  it('shows error when user is not authenticated', async () => {
    authMock.currentUser = null;

    const { findByText } = render(<AnalyticsScreen />);
    expect(await findByText('Not authenticated')).toBeTruthy();
  });

  it('shows error when no business is found', async () => {
    (getDocs as jest.Mock).mockResolvedValueOnce({
      empty: true,
      docs: [],
    });

    const { findByText } = render(<AnalyticsScreen />);
    expect(await findByText(/No business found/)).toBeTruthy();
  });

  it('renders retry button on error', async () => {
    (getDocs as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

    const { findByText } = render(<AnalyticsScreen />);
    expect(await findByText('Retry')).toBeTruthy();
    expect(await findByText('Network error')).toBeTruthy();
  });

  it('retries load when Retry is pressed', async () => {
    (getDocs as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

    const { getByTestId, findByText } = render(<AnalyticsScreen />);
    expect(await findByText('Retry')).toBeTruthy();

    (getDocs as jest.Mock).mockResolvedValueOnce({
      empty: false,
      docs: [
        {
          id: 'business-id',
          data: () => ({
            analytics: { views: 100, clickThroughs: 50, saves: 10 },
            avgRating: 4.0,
          }),
        },
      ],
    });

    fireEvent.press(getByTestId('retry-button'));
    expect(await findByText('Business Insights')).toBeTruthy();
  });
});

describe('AnalyticsScreen - Header', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    authMock.currentUser = { uid: 'test-user-id' };

    (getDocs as jest.Mock).mockResolvedValue({
      empty: false,
      docs: [
        {
          id: 'business-id',
          data: () => ({
            analytics: { views: 1234, clickThroughs: 567, saves: 89 },
            avgRating: 4.5,
          }),
        },
      ],
    });

    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore?.();
  });

  it('renders title', async () => {
    const { findByText } = render(<AnalyticsScreen />);
    expect(await findByText('Business Insights')).toBeTruthy();
  });

  it('renders time frame selector with Last 7 Days and Custom options', async () => {
    const { findByText } = render(<AnalyticsScreen />);
    expect(await findByText('Last 7 Days')).toBeTruthy();
    expect(await findByText('Custom')).toBeTruthy();
  });

  it('switches to Custom timeframe', async () => {
    const { findByText, getByText, findByTestId } = render(<AnalyticsScreen />);

    // ✅ Wait for screen to load before interacting
    await findByText('Business Insights');

    fireEvent.press(getByText('Custom'));

    // Custom filters should appear
    expect(await findByTestId('year-dropdown')).toBeTruthy();
    expect(await findByTestId('month-dropdown')).toBeTruthy();
  });
});

describe('AnalyticsScreen - Custom Filters', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    authMock.currentUser = { uid: 'test-user-id' };

    (getDocs as jest.Mock).mockResolvedValue({
      empty: false,
      docs: [
        {
          id: 'business-id',
          data: () => ({
            analytics: { views: 10, clickThroughs: 2, saves: 1 },
            avgRating: 4.0,
          }),
        },
      ],
    });

    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore?.();
  });

  it('shows year/month dropdowns when Custom is selected', async () => {
    const { findByText, getByText, findByTestId } = render(<AnalyticsScreen />);
    await findByText('Business Insights');

    fireEvent.press(getByText('Custom'));

    expect(await findByTestId('year-dropdown')).toBeTruthy();
    expect(await findByTestId('month-dropdown')).toBeTruthy();
  });

  it('opens year modal', async () => {
    const { findByText, getByText, findByTestId } = render(<AnalyticsScreen />);
    await findByText('Business Insights');

    fireEvent.press(getByText('Custom'));
    fireEvent.press(await findByTestId('year-dropdown'));

    expect(await findByText('Select Year')).toBeTruthy();
  });

  it('opens month modal', async () => {
    const { findByText, getByText, findByTestId } = render(<AnalyticsScreen />);
    await findByText('Business Insights');

    fireEvent.press(getByText('Custom'));
    fireEvent.press(await findByTestId('month-dropdown'));

    expect(await findByText('Select Month')).toBeTruthy();
  });

  it('renders Summary stat labels', async () => {
    (getDocs as jest.Mock).mockResolvedValueOnce({
      empty: false,
      docs: [
        {
          id: 'business-id',
          data: () => ({
            analytics: { views: 1, clickThroughs: 2, saves: 3 },
            avgRating: 4.2,
          }),
        },
      ],
    });

    const { findByText } = render(<AnalyticsScreen />);
    expect(await findByText('Summary')).toBeTruthy();
    expect(await findByText('Profile Views')).toBeTruthy();
    expect(await findByText('Clicks')).toBeTruthy();
    expect(await findByText('Favourites')).toBeTruthy();
    expect(await findByText('Average Rating')).toBeTruthy();
  });
});
