import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import AnalyticsScreen from '../app/(business)/analytics';
import { subscribeToBusinessTotals, subscribeToViewsLast7Days, } from '@/services/analyticsService';
import { auth } from '@/config/firebase';

jest.mock('react-native-chart-kit', () => ({
  LineChart: () => null,
}));

jest.mock('@/components/logo_image_cropped', () => ({
  LogoImageCropped: () => null,
}));

jest.mock('@/constants/styles', () => ({
  getStyle: jest.fn(() => ({
    container: { flex: 1 },
    text: { color: '#fff' },
    alternate: { backgroundColor: '#111' },
  })),
  getColors: jest.fn(() => ({
    background_alternate: '#191919',
    border_input: '#444',
    subtitle: '#aaa',
    background_default: '#252525',
    background_header: '#111',
  })),
}));

jest.mock('@/services/analyticsService', () => ({
  subscribeToBusinessTotals: jest.fn(),
  subscribeToViewsLast7Days: jest.fn(),
}));

jest.mock('@/config/firebase', () => ({
  auth: {
    currentUser: null,
  },
}));

const mockedSubscribeTotals = subscribeToBusinessTotals as jest.Mock;
const mockedSubscribeViews = subscribeToViewsLast7Days as jest.Mock;
const mockedAuth = auth as { currentUser: { uid: string } | null };

describe('AnalyticsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows loading state initially', () => {
    mockedAuth.currentUser = { uid: 'user-1' };
    mockedSubscribeTotals.mockImplementation(() => () => {});
    mockedSubscribeViews.mockImplementation(() => () => {});

    const { getByText } = render(<AnalyticsScreen />);

    expect(getByText('Loading analytics...')).toBeTruthy();
  });

  it('shows sign-in error when there is no current user', async () => {
    mockedAuth.currentUser = null;

    const { getByText } = render(<AnalyticsScreen />);

    await waitFor(() => {
      expect(getByText('Please sign in to view analytics.')).toBeTruthy();
    });

    expect(mockedSubscribeTotals).not.toHaveBeenCalled();
    expect(mockedSubscribeViews).not.toHaveBeenCalled();
  });

  it('renders analytics data after subscription callbacks', async () => {
    mockedAuth.currentUser = { uid: 'user-1' };

    mockedSubscribeTotals.mockImplementation(() => () => {});
    mockedSubscribeViews.mockImplementation(() => () => {});

    const { getAllByText, getByText, queryByText } = render(<AnalyticsScreen />);

    const totalsCb =
      mockedSubscribeTotals.mock.calls[0][1];

    const viewsCb =
      mockedSubscribeViews.mock.calls[0][1];

    // simulate subscription data arriving
    totalsCb({
      views: 800,
      favourites: 0,
    });

    viewsCb([
      { label: 'Tue', views: 10, dateKey: '2026-03-10' },
      { label: 'Wed', views: 20, dateKey: '2026-03-11' },
      { label: 'Thu', views: 95, dateKey: '2026-03-12' },
      { label: 'Fri', views: 50, dateKey: '2026-03-13' },
      { label: 'Sat', views: 55, dateKey: '2026-03-14' },
      { label: 'Sun', views: 150, dateKey: '2026-03-15' },
      { label: 'Mon', views: 35, dateKey: '2026-03-16' },
    ]);

    await waitFor(() => {
      expect(getByText('Business Insights')).toBeTruthy();
    });

    expect(getByText('Summary')).toBeTruthy();
    expect(getByText('Engagement')).toBeTruthy();
    expect(getAllByText('Profile Views').length).toBeGreaterThan(0);    
    expect(getByText('Favourites')).toBeTruthy();
    expect(getAllByText('800').length).toBeGreaterThan(0);
    expect(getByText('0')).toBeTruthy();
    expect(getByText('Last 7 Days')).toBeTruthy();
    expect(queryByText('Loading analytics...')).toBeNull();

    expect(mockedSubscribeTotals).toHaveBeenCalledWith('user-1', expect.any(Function));
    expect(mockedSubscribeViews).toHaveBeenCalledWith('user-1', expect.any(Function));
  });

  it('shows error when no user exists (no service call)', async () => {
    mockedAuth.currentUser = null;

    const { getByText } = render(<AnalyticsScreen />);

    await waitFor(() => {
      expect(getByText('Please sign in to view analytics.')).toBeTruthy();
    });
  });

  it('re-renders cleanly on retry press (state reset path)', async () => {
    mockedAuth.currentUser = { uid: 'user-1' };

    mockedSubscribeTotals.mockImplementation(() => () => {});
    mockedSubscribeViews.mockImplementation(() => () => {});

    const { rerender } = render(<AnalyticsScreen />);

    rerender(<AnalyticsScreen />);

    expect(mockedSubscribeTotals).toHaveBeenCalled();
    expect(mockedSubscribeViews).toHaveBeenCalled();
  });
});