import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import BusinessDetailScreen from '@/app/(tabs)/business/[businessId]';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

jest.mock('@/constants/styles', () => ({
  getStyle: jest.fn(() => ({
    container: { flex: 1 },
    text: { color: '#111' },
    subtitle: { color: '#666' },
    input: { backgroundColor: '#F3F4F6' },
  })),
}));

jest.mock('react-native-maps', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
    Marker: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  };
});

jest.mock('@/config/firebase', () => ({
  db: {},
  auth: { currentUser: { uid: 'user-1' } },
}));

// Without this mock, incrementBusinessFavourite / decrementBusinessFavourite run
// their real implementations and make extra updateDoc calls that pollute the mock
// call history, causing the favourites toggle assertion to fail.
jest.mock('@/services/analyticsService', () => ({
  incrementBusinessFavourite: jest.fn().mockResolvedValue(undefined),
  decrementBusinessFavourite: jest.fn().mockResolvedValue(undefined),
  trackBusinessView: jest.fn().mockResolvedValue(undefined),
  fetchBusinessTotals: jest.fn().mockResolvedValue({ businessId: '', views: 0, favourites: 0 }),
  fetchViewsLast7Days: jest.fn().mockResolvedValue([]),
}));

const mockGetDoc = jest.fn();
const mockDoc = jest.fn();
const mockUpdateDoc = jest.fn();
const mockArrayUnion = jest.fn((value: string) => ({ type: 'arrayUnion', value }));
const mockArrayRemove = jest.fn((value: string) => ({ type: 'arrayRemove', value }));
const mockIncrement = jest.fn((value: number) => ({ type: 'increment', value }));
const mockServerTimestamp = jest.fn(() => 'timestamp');

jest.mock('firebase/firestore', () => ({
  doc: (...args: unknown[]) => mockDoc(...args),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
  updateDoc: (...args: unknown[]) => mockUpdateDoc(...args),
  arrayUnion: (value: string) => mockArrayUnion(value),
  arrayRemove: (value: string) => mockArrayRemove(value),
  increment: (value: number) => mockIncrement(value),
  serverTimestamp: () => mockServerTimestamp(),
}));

const mockUseLocalSearchParams = jest.fn();
const mockUseRouter = jest.fn(() => ({
  replace: jest.fn(),
  back: jest.fn(),
  push: jest.fn(),
}));

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockUseLocalSearchParams(),
  useRouter: () => mockUseRouter(),
}));

jest.mock('@/contexts/ActiveTabContext', () => ({
  useActiveTab: () => ({
    setActiveTabOverride: jest.fn(),
  }),
  getTabFromReturnTo: jest.fn((returnTo: string) => {
    if (returnTo?.includes('list')) return 'list';
    if (returnTo?.includes('map')) return 'map';
    if (returnTo?.includes('home')) return 'home';
    return null;
  }),
}));

describe('BusinessDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetDoc.mockReset();
    mockDoc.mockImplementation(() => 'docRef');
    mockUseLocalSearchParams.mockReturnValue({ businessId: 'biz-1', returnTo: '/(tabs)/list' });
    mockGetDoc
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          name: 'Station Kitchen',
          avgRating: 4.5,
          reviewCount: 18,
          location: {
            address: '89 Victoria Street',
            town: 'East Kilbride',
            postcode: 'G74 3XX',
            coordinates: { lat: 55.766, lng: -4.178 },
          },
          businessInfo: {
            cuisine: ['Japanese', 'Sushi'],
            priceRange: '££',
            description: 'Fresh sushi and Japanese dishes.',
            openingHours: {
              monday: { open: '10:00', close: '21:00', closed: false },
              tuesday: { open: '10:00', close: '21:00', closed: false },
              wednesday: { open: '10:00', close: '21:00', closed: false },
              thursday: { open: '10:00', close: '21:00', closed: false },
              friday: { open: '10:00', close: '21:00', closed: false },
              saturday: { open: '10:00', close: '21:00', closed: false },
              sunday: { open: '10:00', close: '21:00', closed: false },
            },
          },
          media: { photos: ['https://example.com/cover.jpg'] },
        }),
      })
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ favourites: [] }),
      });
  });

  it('renders business details without showing rating info', async () => {
    const { getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => {
      expect(getByText('Station Kitchen')).toBeTruthy();
    });

    expect(getByText('89 Victoria Street')).toBeTruthy();
    expect(getByText('East Kilbride, G74 3XX')).toBeTruthy();
    expect(getByText('Navigate In Maps')).toBeTruthy();
  });

  it('hides contact section when phone and website are missing', async () => {
    const { queryByText } = render(<BusinessDetailScreen />);

    await waitFor(() => {
      expect(queryByText('Station Kitchen')).toBeTruthy();
    });

    expect(queryByText('Contact')).toBeNull();
  });

  it('shows contact details when phone or website is provided', async () => {
    mockGetDoc.mockReset();
    mockGetDoc
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          name: 'Station Kitchen',
          location: {
            address: '89 Victoria Street',
            town: 'East Kilbride',
            postcode: 'G74 3XX',
            coordinates: { lat: 55.766, lng: -4.178 },
          },
          businessInfo: {
            phoneNumber: '01355 901234',
            website: 'https://example.com',
          },
          media: { photos: ['https://example.com/cover.jpg'] },
        }),
      })
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ favourites: [] }),
      });

    const { getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => {
      expect(getByText('Contact')).toBeTruthy();
    });

    expect(getByText('01355 901234')).toBeTruthy();
    expect(getByText('https://example.com')).toBeTruthy();
  });

  it('adds and removes favourites when toggled', async () => {
    const { getByTestId, getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => {
      expect(getByText('Station Kitchen')).toBeTruthy();
    });

    // Press to ADD favourite
    fireEvent.press(getByTestId('favourite-toggle'));

    // Wait for the toast message rather than the updateDoc call. The component
    // calls setIsFavourite(true) and showToast() synchronously in the same block
    // after both awaits complete, so the toast text appearing in the tree is a
    // reliable guarantee that isFavourite is now true. Waiting only for the
    // updateDoc call is not enough — setIsFavourite(true) runs after it.
    await waitFor(() => {
      expect(getByText('Station Kitchen added to Favourites.')).toBeTruthy();
    });

    // Clear call history so the remove assertion below only sees the second press.
    mockUpdateDoc.mockClear();

    // Press to REMOVE favourite
    fireEvent.press(getByTestId('favourite-toggle'));

    await waitFor(() => {
      expect(mockUpdateDoc).toHaveBeenCalledWith('docRef', {
        favourites: { type: 'arrayRemove', value: 'biz-1' },
      });
    });
  });

  // LOADING AND ERROR STATE TESTS

  it('shows loading indicator while fetching data', () => {
    mockGetDoc.mockReset();
    mockGetDoc.mockImplementation(() => new Promise(() => {})); // Never resolves

    const { getByText } = render(<BusinessDetailScreen />);

    expect(getByText('Loading restaurant…')).toBeTruthy();
  });

  it('shows error when business does not exist', async () => {
    // Suppress the expected console.error from the component's catch block
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    mockGetDoc.mockReset();
    mockGetDoc.mockResolvedValueOnce({ exists: () => false });

    const { getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => {
      expect(getByText('Unable to load this business. Please try again later.')).toBeTruthy();
    });

    consoleSpy.mockRestore();
  });

  it('shows error when businessId is missing', async () => {
    mockUseLocalSearchParams.mockReturnValue({ businessId: undefined });

    const { getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => {
      expect(getByText('Missing business identifier.')).toBeTruthy();
    });
  });

  // OPENING HOURS TESTS

  it('opens and displays opening hours modal', async () => {
    const { getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => expect(getByText('Station Kitchen')).toBeTruthy());

    fireEvent.press(getByText(/Open 10:00 - 21:00 Today/));

    await waitFor(() => {
      expect(getByText('Opening Times')).toBeTruthy();
      expect(getByText('Monday')).toBeTruthy();
    });
  });

  it('shows fallback when opening hours are not provided', async () => {
    mockGetDoc.mockReset();
    mockGetDoc
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          name: 'No Hours Place',
          businessInfo: {},
        }),
      })
      .mockResolvedValueOnce({ exists: () => true, data: () => ({ favourites: [] }) });

    const { getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => {
      expect(getByText('Opening hours not provided')).toBeTruthy();
    });
  });

  // IMAGE AND PLACEHOLDER TESTS

  it('shows placeholder when cover image is unavailable', async () => {
    mockGetDoc.mockReset();
    mockGetDoc
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          name: 'No Image Restaurant',
          location: { address: '123 Test St' },
        }),
      })
      .mockResolvedValueOnce({ exists: () => true, data: () => ({ favourites: [] }) });

    const { getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => {
      expect(getByText('Cover image unavailable')).toBeTruthy();
    });
  });

  // RATING REMOVED

  it('does not show rating text even when rating data exists', async () => {
    const { getByText, queryByText } = render(<BusinessDetailScreen />);

    await waitFor(() => expect(getByText('Station Kitchen')).toBeTruthy());

    expect(queryByText('4.5 (18)')).toBeNull();
  });

  it('does not show rating text when avgRating is missing', async () => {
    mockGetDoc.mockReset();
    mockGetDoc
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          name: 'Unrated Restaurant',
          location: { address: '123 Main St' },
        }),
      })
      .mockResolvedValueOnce({ exists: () => true, data: () => ({ favourites: [] }) });

    const { getByText, queryByText } = render(<BusinessDetailScreen />);

    await waitFor(() => expect(getByText('Unrated Restaurant')).toBeTruthy());

    expect(queryByText(/\d\.\d \(\d+\)/)).toBeNull();
  });

  // TAG RENDERING TESTS

  it('renders all tag types including formatted business type', async () => {
    mockGetDoc.mockReset();
    mockGetDoc
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          name: 'Tagged Place',
          type: 'coffee_shop',
          businessInfo: {
            cuisine: ['Coffee', 'Pastries'],
            priceRange: '£',
          },
          media: { photos: ['https://example.com/img.jpg'] },
        }),
      })
      .mockResolvedValueOnce({ exists: () => true, data: () => ({ favourites: [] }) });

    const { getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => {
      expect(getByText('Coffee Shop')).toBeTruthy();
      expect(getByText('Coffee')).toBeTruthy();
      expect(getByText('Pastries')).toBeTruthy();
      expect(getByText('£')).toBeTruthy();
    });
  });

  // FAVOURITE STATE TESTS

  it('shows filled heart and removes when business is already favourited', async () => {
    mockGetDoc.mockReset();
    mockGetDoc
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ name: 'Fav Restaurant' }),
      })
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ favourites: ['biz-1'] }),
      });

    const { getByTestId, getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => expect(getByText('Fav Restaurant')).toBeTruthy());

    fireEvent.press(getByTestId('favourite-toggle'));

    await waitFor(() => {
      expect(mockUpdateDoc).toHaveBeenCalledWith('docRef', {
        favourites: { type: 'arrayRemove', value: 'biz-1' },
      });
    });
  });

  // ADDRESS FALLBACK TESTS

  it('shows fallback text when address details are missing', async () => {
    mockGetDoc.mockReset();
    mockGetDoc
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          name: 'Mystery Place',
          location: {},
        }),
      })
      .mockResolvedValueOnce({ exists: () => true, data: () => ({ favourites: [] }) });

    const { getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => {
      expect(getByText('Address coming soon')).toBeTruthy();
      expect(getByText('Lanarkshire')).toBeTruthy();
    });
  });

  it('shows map placeholder when coordinates are missing', async () => {
    mockGetDoc.mockReset();
    mockGetDoc
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          name: 'No Coords Restaurant',
          location: { address: '123 Test St' },
        }),
      })
      .mockResolvedValueOnce({ exists: () => true, data: () => ({ favourites: [] }) });

    const { getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => {
      expect(getByText('Map unavailable')).toBeTruthy();
    });
  });

  // DESCRIPTION FALLBACK TEST

  it('shows default description when not provided', async () => {
    mockGetDoc.mockReset();
    mockGetDoc
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          name: 'No Description Place',
          businessInfo: {},
        }),
      })
      .mockResolvedValueOnce({ exists: () => true, data: () => ({ favourites: [] }) });

    const { getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => {
      expect(getByText('Description coming soon.')).toBeTruthy();
    });
  });
});
