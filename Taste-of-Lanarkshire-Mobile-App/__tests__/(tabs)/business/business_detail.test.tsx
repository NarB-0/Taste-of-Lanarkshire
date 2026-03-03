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

const mockGetDoc = jest.fn();
const mockDoc = jest.fn();
const mockUpdateDoc = jest.fn();
const mockArrayUnion = jest.fn((value: string) => ({ type: 'arrayUnion', value }));
const mockArrayRemove = jest.fn((value: string) => ({ type: 'arrayRemove', value }));

jest.mock('firebase/firestore', () => ({
  doc: (...args: unknown[]) => mockDoc(...args),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
  updateDoc: (...args: unknown[]) => mockUpdateDoc(...args),
  arrayUnion: (value: string) => mockArrayUnion(value),
  arrayRemove: (value: string) => mockArrayRemove(value),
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

  it('renders business details and rating chip', async () => {
    const { getByText } = render(<BusinessDetailScreen />);

    await waitFor(() => {
      expect(getByText('Station Kitchen')).toBeTruthy();
    });

    expect(getByText('4.5 (18)')).toBeTruthy();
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

    fireEvent.press(getByTestId('favourite-toggle'));

    await waitFor(() => {
      expect(mockUpdateDoc).toHaveBeenCalledWith('docRef', {
        favourites: { type: 'arrayUnion', value: 'biz-1' },
      });
    });

    expect(getByText('Station Kitchen added to Favourites.')).toBeTruthy();

    fireEvent.press(getByTestId('favourite-toggle'));

    await waitFor(() => {
      expect(mockUpdateDoc).toHaveBeenCalledWith('docRef', {
        favourites: { type: 'arrayRemove', value: 'biz-1' },
      });
    });

    expect(getByText('Station Kitchen removed from Favourites.')).toBeTruthy();
  });
});
