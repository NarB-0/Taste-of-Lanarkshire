import React from 'react';
import { act, render, fireEvent, waitFor } from '@testing-library/react-native';
 
jest.mock('react-native-chart-kit', () => ({
  LineChart: () => null,
}));
 
jest.mock('@/constants/styles', () => ({
  getStyle: jest.fn(() => ({
    container: { flex: 1 },
    text: { color: '#000' },
    alternate: { backgroundColor: '#f0f0f0' },
  })),
}));
 
jest.mock('@/services/analyticsService', () => ({
  fetchBusinessTotals: jest.fn(),
}));
 
import AnalyticsScreen from '../app/(business)/analytics';
import { fetchBusinessTotals } from '@/services/analyticsService';
 
const mockedFetchBusinessTotals =
  fetchBusinessTotals as jest.MockedFunction<typeof fetchBusinessTotals>;
 
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: any) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
 
describe('AnalyticsScreen (unit)', () => {
  let consoleErrorSpy: jest.SpyInstance;
 
  beforeEach(() => {
    jest.clearAllMocks();
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockedFetchBusinessTotals.mockResolvedValue({
      businessId: 'business-id',
      views: 100,
      clicks: 10,
      favourites: 5,
      avgRating: 4.2,
    } as any);
  });
 
  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });
 
  it('shows loading state initially and then loads screen', async () => {
    const d = deferred<any>();
    mockedFetchBusinessTotals.mockReturnValueOnce(d.promise);
 
    const { getByText, findByText } = render(<AnalyticsScreen />);
 
    expect(getByText('Loading analytics...')).toBeTruthy();
 
    await act(async () => {
      d.resolve({
        businessId: 'business-id',
        views: 123,
        clicks: 45,
        favourites: 6,
        avgRating: 4.2,
      });
    });
 
    expect(await findByText('Business Insights')).toBeTruthy();
    expect(await findByText('Summary')).toBeTruthy();
  });
 
  it('shows error when not authenticated', async () => {
    mockedFetchBusinessTotals.mockRejectedValueOnce(new Error('Not authenticated'));
 
    const { findByText } = render(<AnalyticsScreen />);
    expect(await findByText('Not authenticated')).toBeTruthy();
  });
 
  it('shows error when no business is found', async () => {
    mockedFetchBusinessTotals.mockRejectedValueOnce(
      new Error('No business found for this account. Please register a business first.')
    );
 
    const { findByText } = render(<AnalyticsScreen />);
    expect(await findByText(/No business found for this account/i)).toBeTruthy();
  });
 
  it('renders retry button on error', async () => {
    mockedFetchBusinessTotals.mockRejectedValueOnce(new Error('Network error'));
 
    const { findByText, getByTestId } = render(<AnalyticsScreen />);
    expect(await findByText('Network error')).toBeTruthy();
    expect(await findByText('Retry')).toBeTruthy();
    expect(getByTestId('retry-button')).toBeTruthy();
  });
 
  it('retries load when Retry is pressed', async () => {
    mockedFetchBusinessTotals
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        businessId: 'business-id',
        views: 100,
        clicks: 50,
        favourites: 10,
        avgRating: 4.0,
      } as any);
 
    const { getByTestId, findByText } = render(<AnalyticsScreen />);
    expect(await findByText('Retry')).toBeTruthy();
 
    fireEvent.press(getByTestId('retry-button'));
 
    expect(await findByText('Business Insights')).toBeTruthy();
    expect(await findByText('Summary')).toBeTruthy();
  });
});
 
describe('AnalyticsScreen - Header', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockedFetchBusinessTotals.mockResolvedValue({
      businessId: 'business-id',
      views: 1234,
      clicks: 567,
      favourites: 89,
      avgRating: 4.5,
    } as any);
  });
 
  afterEach(() => {
    (console.error as any).mockRestore?.();
  });
 
  it('renders title + timeframe buttons', async () => {
    const { findByText } = render(<AnalyticsScreen />);
    expect(await findByText('Business Insights')).toBeTruthy();
    expect(await findByText('Last 7 Days')).toBeTruthy();
    expect(await findByText('Custom')).toBeTruthy();
  });
 
  it('switches to Custom timeframe and shows dropdowns', async () => {
    const { findByText, getByText, findByTestId } = render(<AnalyticsScreen />);
 
    await findByText('Business Insights');
    fireEvent.press(getByText('Custom'));
 
    expect(await findByTestId('year-dropdown')).toBeTruthy();
    expect(await findByTestId('month-dropdown')).toBeTruthy();
  });
});
 
describe('AnalyticsScreen - Custom Filters', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockedFetchBusinessTotals.mockResolvedValue({
      businessId: 'business-id',
      views: 10,
      clicks: 2,
      favourites: 1,
      avgRating: 4.0,
    } as any);
  });
 
  afterEach(() => {
    (console.error as any).mockRestore?.();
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
    const { findByText, findAllByText } = render(<AnalyticsScreen />);
 
    expect(await findByText('Summary')).toBeTruthy();
 
    const pv = await findAllByText('Profile Views');
    expect(pv.length).toBeGreaterThanOrEqual(2); // Summary + Engagement
    expect(await findByText('Clicks')).toBeTruthy();
    expect(await findByText('Favourites')).toBeTruthy();
    expect(await findByText('Average Rating')).toBeTruthy();
  });
});
 
describe('AnalyticsScreen - Engagement Chart', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockedFetchBusinessTotals.mockResolvedValue({
      businessId: 'business-id',
      views: 1234,
      clicks: 567,
      favourites: 89,
      avgRating: 4.5,
    } as any);
  });
 
  afterEach(() => {
    (console.error as any).mockRestore?.();
  });
 
  it('renders engagement section', async () => {
    const { findByText } = render(<AnalyticsScreen />);
    expect(await findByText('Engagement')).toBeTruthy();
  });
 
  it('displays chart statistics', async () => {
    const { findAllByText } = render(<AnalyticsScreen />);
 
    const profileViewsEls = await findAllByText('Profile Views');
    expect(profileViewsEls.length).toBeGreaterThanOrEqual(2);
 
    const valueEls = await findAllByText('1,234');
    expect(valueEls.length).toBeGreaterThanOrEqual(1);
  });
 
  it('displays chart change indicator', async () => {
    const { findByText } = render(<AnalyticsScreen />);
    expect(await findByText(/Last 7 Days.*\+12%/)).toBeTruthy();
  });
 
  it('opens and closes expanded chart modal', async () => {
    const { findByText, getByTestId, queryByText } = render(<AnalyticsScreen />);
    await findByText('Engagement');
 
    fireEvent.press(getByTestId('expand-chart'));
    expect(await findByText('Profile Views (Expanded)')).toBeTruthy();
 
    fireEvent.press(getByTestId('close-expanded-chart'));
 
    await waitFor(() => {
      expect(queryByText('Profile Views (Expanded)')).toBeNull();
    });
  });
});