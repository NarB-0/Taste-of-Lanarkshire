import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import AnalyticsScreen from '../app/(business)/analytics';
import { fetchBusinessTotals, fetchViewsLast7Days } from '@/services/analyticsService';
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
}));

jest.mock('@/services/analyticsService', () => ({
  fetchBusinessTotals: jest.fn(),
  fetchViewsLast7Days: jest.fn(),
}));

jest.mock('@/config/firebase', () => ({
  auth: {
    currentUser: null,
  },
}));

const mockedFetchBusinessTotals = fetchBusinessTotals as jest.Mock;
const mockedFetchViewsLast7Days = fetchViewsLast7Days as jest.Mock;
const mockedAuth = auth as { currentUser: { uid: string } | null };

describe('AnalyticsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows loading state initially', () => {
    mockedAuth.currentUser = { uid: 'user-1' };
    mockedFetchBusinessTotals.mockReturnValue(new Promise(() => {}));
    mockedFetchViewsLast7Days.mockReturnValue(new Promise(() => {}));

    const { getByText } = render(<AnalyticsScreen />);

    expect(getByText('Loading analytics...')).toBeTruthy();
  });

  it('shows sign-in error when there is no current user', async () => {
    mockedAuth.currentUser = null;

    const { getByText } = render(<AnalyticsScreen />);

    await waitFor(() => {
      expect(getByText('Please sign in to view analytics.')).toBeTruthy();
    });

    expect(mockedFetchBusinessTotals).not.toHaveBeenCalled();
    expect(mockedFetchViewsLast7Days).not.toHaveBeenCalled();
  });

  it('renders analytics data after successful load', async () => {
    mockedAuth.currentUser = { uid: 'user-1' };

    mockedFetchBusinessTotals.mockResolvedValue({
      businessId: 'biz-1',
      views: 800,
      favourites: 0,
    });

    mockedFetchViewsLast7Days.mockResolvedValue([
      { label: 'Tue', views: 10, dateKey: '2026-03-10' },
      { label: 'Wed', views: 20, dateKey: '2026-03-11' },
      { label: 'Thu', views: 95, dateKey: '2026-03-12' },
      { label: 'Fri', views: 50, dateKey: '2026-03-13' },
      { label: 'Sat', views: 55, dateKey: '2026-03-14' },
      { label: 'Sun', views: 150, dateKey: '2026-03-15' },
      { label: 'Mon', views: 35, dateKey: '2026-03-16' },
    ]);

    const { getByText, getAllByText, queryByText } = render(<AnalyticsScreen />);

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

    expect(mockedFetchBusinessTotals).toHaveBeenCalledWith('user-1');
    expect(mockedFetchViewsLast7Days).toHaveBeenCalledWith('user-1');
  });

  it('shows fallback error message when service throws without message', async () => {
    mockedAuth.currentUser = { uid: 'user-1' };
    mockedFetchBusinessTotals.mockRejectedValue({});
    mockedFetchViewsLast7Days.mockResolvedValue([]);

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const { getByText } = render(<AnalyticsScreen />);

    await waitFor(() => {
      expect(getByText('Failed to load analytics')).toBeTruthy();
    });

    consoleErrorSpy.mockRestore();
  });

  it('retries loading when retry button is pressed', async () => {
    mockedAuth.currentUser = { uid: 'user-1' };

    mockedFetchBusinessTotals
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        businessId: 'biz-1',
        views: 200,
        favourites: 5,
      });

    mockedFetchViewsLast7Days
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce([
        { label: 'Tue', views: 0, dateKey: '2026-03-10' },
        { label: 'Wed', views: 0, dateKey: '2026-03-11' },
        { label: 'Thu', views: 0, dateKey: '2026-03-12' },
        { label: 'Fri', views: 0, dateKey: '2026-03-13' },
        { label: 'Sat', views: 0, dateKey: '2026-03-14' },
        { label: 'Sun', views: 0, dateKey: '2026-03-15' },
        { label: 'Mon', views: 0, dateKey: '2026-03-16' },
      ]);

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const { getByText, getByTestId } = render(<AnalyticsScreen />);

    await waitFor(() => {
      expect(getByText('Network error')).toBeTruthy();
    });

    fireEvent.press(getByTestId('retry-button'));

    await waitFor(() => {
      expect(getByText('Business Insights')).toBeTruthy();
    });

    expect(mockedFetchBusinessTotals).toHaveBeenCalledTimes(2);
    expect(mockedFetchViewsLast7Days).toHaveBeenCalledTimes(2);

    consoleErrorSpy.mockRestore();
  });
});