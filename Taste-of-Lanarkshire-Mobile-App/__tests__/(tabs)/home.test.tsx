import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

import HomeScreen from '@/app/(tabs)/home';
import { getDocs, doc, onSnapshot } from 'firebase/firestore';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children }: { children?: React.ReactNode }) => <View>{children}</View>,
  };
});

jest.mock('@/constants/styles', () => ({
  getStyle: jest.fn(() => ({
    container: { flex: 1 },
  })),
  getColors: jest.fn(() => ({
    foreground_default: '#000',
  })),
}));

const mockUseAuth = jest.fn();

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseRestaurantFilters = jest.fn();

jest.mock('@/contexts/RestaurantFiltersContext', () => ({
  useRestaurantFilters: () => mockUseRestaurantFilters(),
}));

const mockRouterPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockRouterPush,
  }),
}));

jest.mock('@/components/SearchBar', () => {
  const React = require('react');
  const { View, TextInput, TouchableOpacity, Text } = require('react-native');
  return function MockSearchBar({
    value,
    onChange,
    onSubmit,
    onClearAll,
  }: {
    value: string;
    onChange: (text: string) => void;
    onSubmit?: () => void;
    onClearAll?: () => void;
  }) {
    return (
      <View>
        <TextInput
          testID="home-search-input"
          value={value}
          onChangeText={onChange}
        />
        <TouchableOpacity testID="home-search-submit" onPress={() => onSubmit?.()}>
          <Text>Search</Text>
        </TouchableOpacity>
        <TouchableOpacity testID="home-search-clear-all" onPress={() => onClearAll?.()}>
          <Text>Clear all</Text>
        </TouchableOpacity>
      </View>
    );
  };
});

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  getDocs: jest.fn(),
  onSnapshot: jest.fn(),
  doc: jest.fn(),
  query: jest.fn((collectionRef, ...queries) => ({ collectionRef, queries })),
  where: jest.fn((field, operator, value) => ({ field, operator, value })),
}));

jest.mock('@/config/firebase', () => ({
  db: {},
}));

describe('HomeScreen', () => {
  const mockSetQueryText = jest.fn();
  const mockSetFilters = jest.fn();
  const mockSetTags = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    mockUseAuth.mockReturnValue({
      user: {
        email: 'alice@example.com',
      },
    });

    (onSnapshot as jest.Mock)
    .mockImplementationOnce((_, cb) => {
      cb({
        data: () => ({ displayName: 'Alice', }),
      });
      return () => {};
    })

    mockUseRestaurantFilters.mockReturnValue({
      queryText: '',
      setQueryText: mockSetQueryText,
      setFilters: mockSetFilters,
      setTags: mockSetTags,
    });
  });

  it('renders greeting and quick action buttons', async () => {
    (getDocs as jest.Mock).mockResolvedValueOnce({ docs: [] }); // featured
    (getDocs as jest.Mock).mockResolvedValueOnce({ docs: [] }); // cuisines

    const { getByText } = render(<HomeScreen />);

    await waitFor(() => {
      expect(getByText(/Good .* Alice/)).toBeTruthy();
    });

    expect(getByText('Find food nearby')).toBeTruthy();
    expect(getByText('Browse all restaurants')).toBeTruthy();
  });

  it('navigates to map and list from quick actions', async () => {
    (getDocs as jest.Mock).mockResolvedValueOnce({ docs: [] }); // featured
    (getDocs as jest.Mock).mockResolvedValueOnce({ docs: [] }); // cuisines

    const { getByText } = render(<HomeScreen />);

    // Wait for async effects that fetch data to complete to avoid act warnings
    await waitFor(() => {
      expect(getDocs).toHaveBeenCalledTimes(2);
    });

    fireEvent.press(getByText('Find food nearby'));
    expect(mockRouterPush).toHaveBeenCalledWith('/(tabs)/map?focus=user');

    fireEvent.press(getByText('Browse all restaurants'));
    expect(mockRouterPush).toHaveBeenCalledWith('/(tabs)/list');

    fireEvent.press(getByText('View all'));
    expect(mockRouterPush).toHaveBeenCalledWith('/(tabs)/list');
  });

  it('updates search text and submits search, resetting filters and tags', async () => {
    (getDocs as jest.Mock).mockResolvedValueOnce({ docs: [] }); // featured
    (getDocs as jest.Mock).mockResolvedValueOnce({ docs: [] }); // cuisines

    const { getByTestId } = render(<HomeScreen />);

    // Ensure initial async data fetching has settled before interacting
    await waitFor(() => {
      expect(getDocs).toHaveBeenCalledTimes(2);
    });

    fireEvent.changeText(getByTestId('home-search-input'), 'pizza');
    expect(mockSetQueryText).toHaveBeenCalledWith('pizza');

    fireEvent.press(getByTestId('home-search-submit'));

    expect(mockSetFilters).toHaveBeenCalledWith(expect.any(Function));
    const filtersUpdater = mockSetFilters.mock.calls[0][0] as (prev: any) => any;
    const updatedFilters = filtersUpdater({ some: 'value' });
    expect(updatedFilters).toEqual({
      priceRange: [],
      maxDistanceMiles: 0,
      minRating: 0,
      openToday: false,
      area: '',
      businessTypes: [],
      hasPromo: false,
    });

    expect(mockSetTags).toHaveBeenCalledWith(expect.any(Function));
    const tagsUpdater = mockSetTags.mock.calls[0][0] as (prev: string[]) => string[];
    expect(tagsUpdater(['Existing'])).toEqual([]);

    expect(mockRouterPush).toHaveBeenCalledWith('/(tabs)/list');

    fireEvent.press(getByTestId('home-search-clear-all'));
    expect(mockSetQueryText).toHaveBeenLastCalledWith('');
  });

  it('renders cuisine tags from Firestore and applies tag filter when pressed', async () => {
    (getDocs as jest.Mock).mockResolvedValueOnce({ docs: [] }); // featured
    (getDocs as jest.Mock).mockResolvedValueOnce({
      docs: [
        {
          id: '1',
          data: () => ({
            businessInfo: { cuisine: ['Italian', 'Pizza'] },
          }),
        },
      ],
    }); // cuisines

    const { getByText } = render(<HomeScreen />);

    await waitFor(() => {
      expect(getByText('Italian')).toBeTruthy();
    });

    fireEvent.press(getByText('Italian'));

    expect(mockSetFilters).toHaveBeenCalledWith(expect.any(Function));
    const filtersUpdater = mockSetFilters.mock.calls[0][0] as (prev: any) => any;
    const updatedFilters = filtersUpdater({});
    expect(updatedFilters).toEqual({
      priceRange: [],
      maxDistanceMiles: 0,
      minRating: 0,
      openToday: false,
      area: '',
      businessTypes: [],
      hasPromo: false,
    });

    expect(mockSetTags).toHaveBeenCalledWith(expect.any(Function));
    const tagsUpdater = mockSetTags.mock.calls[0][0] as (prev: string[]) => string[];
    expect(tagsUpdater(['Existing'])).toEqual(['Existing', 'Italian']);

    expect(mockSetQueryText).toHaveBeenCalledWith('');
    expect(mockRouterPush).toHaveBeenCalledWith('/(tabs)/list');
  });

  it('shows loading indicator while featured businesses are loading', () => {
    (getDocs as jest.Mock).mockImplementation(() => new Promise(() => {}));

    const { getByText } = render(<HomeScreen />);

    expect(getByText('Finding top picks near you…')).toBeTruthy();
  });

  it('shows empty state message when there are no featured businesses', async () => {
    (getDocs as jest.Mock).mockResolvedValueOnce({
      docs: [
        {
          id: '1',
          data: () => ({ featured: false }),
        },
      ],
    }); // featured
    (getDocs as jest.Mock).mockResolvedValueOnce({ docs: [] }); // cuisines

    const { getByText } = render(<HomeScreen />);

    await waitFor(() => {
      expect(
        getByText('Featured places will appear here as businesses join the app.'),
      ).toBeTruthy();
    });
  });

  it('renders featured businesses and navigates to detail when tapped', async () => {
    (getDocs as jest.Mock).mockResolvedValueOnce({
      docs: [
        {
          id: 'biz-1',
          data: () => ({
            featured: true,
            name: 'Featured Bistro',
            businessInfo: { cuisine: ['French'], priceRange: '££' },
            avgRating: 4.5,
            reviewCount: 10,
            media: { photos: ['https://example.com/featured.jpg'] },
          }),
        },
      ],
    }); // featured
    (getDocs as jest.Mock).mockResolvedValueOnce({ docs: [] }); // cuisines

    const { getByText } = render(<HomeScreen />);

    await waitFor(() => {
      expect(getByText('Featured Bistro')).toBeTruthy();
    });

    fireEvent.press(getByText('Featured Bistro'));

    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/(tabs)/business/[businessId]',
      params: {
        businessId: 'biz-1',
        returnTo: '/(tabs)/home',
      },
    });
  });
});

