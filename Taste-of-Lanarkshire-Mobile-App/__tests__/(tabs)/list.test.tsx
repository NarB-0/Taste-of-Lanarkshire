import React from 'react';
import { render, waitFor, fireEvent, act } from '@testing-library/react-native';
import TabTwoScreen from '@/app/(tabs)/list';
import { RestaurantFiltersProvider } from '@/contexts/RestaurantFiltersContext';
import * as Location from 'expo-location';
import { getDocs } from 'firebase/firestore';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

jest.mock('@react-native-community/slider', () => {
  const React = require('react');
  const { View } = require('react-native');
  return function MockSlider(props: any) {
    return <View {...props} />;
  };
});

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/components/SearchBar', () => {
  const React = require('react');
  const { View, Text, TextInput, TouchableOpacity } = require('react-native');
  return function MockSearchBar({ value, onChange, onClearAll }: any) {
    return (
      <View>
        <TextInput testID="search-input" value={value} onChangeText={onChange} />
        <TouchableOpacity testID="search-clear" onPress={() => onClearAll?.()}>
          <Text>Clear</Text>
        </TouchableOpacity>
      </View>
    );
  };
});

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  getDocs: jest.fn(),
  query: jest.fn((collectionRef, ...queries) => ({ collectionRef, queries })),
  where: jest.fn((field, operator, value) => ({ field, operator, value })),
}));

jest.mock('@/config/firebase', () => ({
  db: {},
}));

jest.mock('@/constants/styles', () => ({
  getStyle: jest.fn(() => ({
    container: { flex: 1 },
    title: { color: '#000' },
    subtitle: { color: '#666' },
    text: { color: '#000' },
    input: { borderColor: '#DDD', backgroundColor: '#EEE' },
    alternate: { backgroundColor: '#FFF' },
    headerStyle: {},
    tabBarStyle: {},
  })),
}));

// List screen uses useRestaurantFilters - must be wrapped in provider
function renderListScreen() {
  return render(
    <RestaurantFiltersProvider>
      <TabTwoScreen />
    </RestaurantFiltersProvider>,
  );
}

describe('List screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'granted',
    });
    (Location.getCurrentPositionAsync as jest.Mock).mockResolvedValue({
      coords: { latitude: 0, longitude: 0 },
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('fetches businesses and renders distance correctly', async () => {
    (getDocs as jest.Mock).mockResolvedValue({
      docs: [
        {
          id: '1',
          data: () => ({
            name: 'Test Bistro',
            type: 'restaurant',
            businessInfo: { cuisine: ['French'], priceRange: '££' },
            avgRating: 4.7,
            reviewCount: 12,
            media: { photos: ['https://example.com/test.jpg'] },
            location: { coordinates: { lat: 0, lng: 1 } },
          }),
        },
      ],
    });

    const { getByText } = renderListScreen();

    await waitFor(() => {
      expect(getByText('Test Bistro')).toBeTruthy();
    });

    await waitFor(() => {
      expect(getByText(/69\.1\s*miles away/i)).toBeTruthy();
      expect(getByText(/££/)).toBeTruthy();
    });
  });

  it('omits distance when location is missing', async () => {
    (getDocs as jest.Mock).mockResolvedValue({
      docs: [
        {
          id: '2',
          data: () => ({
            name: 'No Location Cafe',
            type: 'cafe',
            businessInfo: { cuisine: ['Coffee'] },
          }),
        },
      ],
    });

    const { getByText, queryByText } = renderListScreen();

    await waitFor(() => {
      expect(getByText('No Location Cafe')).toBeTruthy();
    });

    expect(queryByText(/miles away/i)).toBeNull();
  });

  it('filters by price range and cuisine tag and updates filter count', async () => {
    (getDocs as jest.Mock).mockResolvedValue({
      docs: [
        {
          id: '1',
          data: () => ({
            name: 'French Corner',
            type: 'restaurant',
            businessInfo: { cuisine: ['French'], priceRange: '££' },
            avgRating: 4.6,
            reviewCount: 5,
            location: { coordinates: { lat: 0, lng: 0.1 } },
          }),
        },
        {
          id: '2',
          data: () => ({
            name: 'Italian Spot',
            type: 'restaurant',
            businessInfo: { cuisine: ['Italian'], priceRange: '£' },
            avgRating: 4.2,
            reviewCount: 3,
            location: { coordinates: { lat: 0, lng: 0.2 } },
          }),
        },
      ],
    });

    const { getByText, getAllByText, getByTestId, queryByText } = renderListScreen();

    await waitFor(() => {
      expect(getByText('French Corner')).toBeTruthy();
      expect(getByText('Italian Spot')).toBeTruthy();
    });

    fireEvent.press(getByTestId('filters-button'));

    expect(getAllByText('Filters').length).toBeGreaterThan(0);

      fireEvent.press(getByTestId('price-range-££'));
      fireEvent.press(getByTestId('cuisine-chip-French'));
      fireEvent.press(getByTestId('filters-apply'));

    await waitFor(() => {
      expect(getByText('Filters (2)')).toBeTruthy();
      expect(getByText('French Corner')).toBeTruthy();
      expect(queryByText('Italian Spot')).toBeNull();
    });
  });

  it('filters by search text and clears correctly', async () => {
    (getDocs as jest.Mock).mockResolvedValue({
      docs: [
        {
          id: '1',
          data: () => ({
            name: 'French Corner',
            type: 'restaurant',
            businessInfo: { cuisine: ['French'], priceRange: '££' },
            location: { coordinates: { lat: 0, lng: 0.1 } },
          }),
        },
        {
          id: '2',
          data: () => ({
            name: 'Italian Spot',
            type: 'restaurant',
            businessInfo: { cuisine: ['Italian'], priceRange: '£' },
            location: { coordinates: { lat: 0, lng: 0.2 } },
          }),
        },
      ],
    });

    const { getByText, queryByText, getByTestId } = renderListScreen();

    await waitFor(() => {
      expect(getByText('French Corner')).toBeTruthy();
      expect(getByText('Italian Spot')).toBeTruthy();
    });

    fireEvent.changeText(getByTestId('search-input'), 'french');

    await waitFor(() => {
      expect(getByText('French Corner')).toBeTruthy();
      expect(queryByText('Italian Spot')).toBeNull();
    });

    fireEvent.press(getByTestId('search-clear'));

    await waitFor(() => {
      expect(getByText('French Corner')).toBeTruthy();
      expect(getByText('Italian Spot')).toBeTruthy();
    });
  });

  it('adds and removes cuisine tags from list chips', async () => {
    (getDocs as jest.Mock).mockResolvedValue({
      docs: [
        {
          id: '1',
          data: () => ({
            name: 'French Corner',
            type: 'restaurant',
            businessInfo: { cuisine: ['French'], priceRange: '££' },
            location: { coordinates: { lat: 0, lng: 0.1 } },
          }),
        },
      ],
    });

    const { getByText, getByTestId, getByLabelText, queryByLabelText, getAllByText } = renderListScreen();

    await waitFor(() => {
      expect(getByText('French Corner')).toBeTruthy();
    });

    fireEvent.press(getByTestId('restaurant-tag-1-French'));

    await waitFor(() => {
      expect(getByText('Filters (1)')).toBeTruthy();
      expect(getByLabelText('Remove French')).toBeTruthy();
    });

    fireEvent.press(getByLabelText('Remove French'));

    await waitFor(() => {
      expect(getAllByText('Filters').length).toBeGreaterThan(0);
      expect(queryByLabelText('Remove French')).toBeNull();
    });
  });

  it('resets filters to defaults', async () => {
    (getDocs as jest.Mock).mockResolvedValue({
      docs: [
        {
          id: '1',
          data: () => ({
            name: 'French Corner',
            type: 'restaurant',
            businessInfo: { cuisine: ['French'], priceRange: '££' },
            avgRating: 4.8,
            reviewCount: 5,
            location: { coordinates: { lat: 0, lng: 0.1 } },
          }),
        },
        {
          id: '2',
          data: () => ({
            name: 'Italian Spot',
            type: 'restaurant',
            businessInfo: { cuisine: ['Italian'], priceRange: '£' },
            avgRating: 4.1,
            reviewCount: 3,
            location: { coordinates: { lat: 0, lng: 0.2 } },
          }),
        },
      ],
    });

    const { getByText, getByTestId } = renderListScreen();

    await waitFor(() => {
      expect(getByText('French Corner')).toBeTruthy();
      expect(getByText('Italian Spot')).toBeTruthy();
    });

    fireEvent.press(getByTestId('filters-button'));
    fireEvent.press(getByTestId('price-range-££'));
    fireEvent.press(getByTestId('cuisine-chip-French'));
    fireEvent.press(getByTestId('filters-reset'));
    fireEvent.press(getByTestId('filters-apply'));

    await waitFor(() => {
      expect(getByText('Filters')).toBeTruthy();
      expect(getByText('French Corner')).toBeTruthy();
      expect(getByText('Italian Spot')).toBeTruthy();
    });
  });

  it('returns no results when distance filter is set without location permission', async () => {
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'denied',
    });

    (getDocs as jest.Mock).mockResolvedValue({
      docs: [
        {
          id: '1',
          data: () => ({
            name: 'Nearby Cafe',
            type: 'cafe',
            businessInfo: { cuisine: ['Coffee'], priceRange: '£' },
            location: { coordinates: { lat: 0, lng: 0.1 } },
          }),
        },
      ],
    });

    const { getByText, queryByText, getByTestId } = renderListScreen();

    await waitFor(() => {
      expect(getByText('Nearby Cafe')).toBeTruthy();
    });

    fireEvent.press(getByTestId('filters-button'));
    fireEvent(getByTestId('max-distance-slider'), 'valueChange', 5);
    fireEvent.press(getByTestId('filters-apply'));

    await waitFor(() => {
      expect(queryByText('Nearby Cafe')).toBeNull();
    });
  });

  it('filters by max distance in miles', async () => {
    (getDocs as jest.Mock).mockResolvedValue({
      docs: [
        {
          id: '1',
          data: () => ({
            name: 'Nearby Cafe',
            type: 'cafe',
            businessInfo: { cuisine: ['Coffee'], priceRange: '£' },
            avgRating: 4.1,
            reviewCount: 2,
            location: { coordinates: { lat: 0, lng: 0.1 } },
          }),
        },
        {
          id: '2',
          data: () => ({
            name: 'Far Bistro',
            type: 'restaurant',
            businessInfo: { cuisine: ['French'], priceRange: '££' },
            avgRating: 4.8,
            reviewCount: 10,
            location: { coordinates: { lat: 0, lng: 1 } },
          }),
        },
      ],
    });

    const { getByText, queryByText, getByTestId } = renderListScreen();

    await waitFor(() => {
      expect(getByText('Nearby Cafe')).toBeTruthy();
      expect(getByText('Far Bistro')).toBeTruthy();
    });

    fireEvent.press(getByTestId('filters-button'));
    fireEvent(getByTestId('max-distance-slider'), 'valueChange', 10);
    fireEvent.press(getByTestId('filters-apply'));

    await waitFor(() => {
      expect(getByText('Nearby Cafe')).toBeTruthy();
      expect(queryByText('Far Bistro')).toBeNull();
    });
  });

  it('filters by open today using opening hours', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2025-01-06T10:00:00Z'));

    (getDocs as jest.Mock).mockResolvedValue({
      docs: [
        {
          id: '1',
          data: () => ({
            name: 'Open Today Cafe',
            type: 'cafe',
            businessInfo: {
              cuisine: ['Coffee'],
              priceRange: '£',
              openingHours: {
                monday: { open: '09:00', close: '17:00', closed: false },
              },
            },
            location: { coordinates: { lat: 0, lng: 0.1 } },
          }),
        },
        {
          id: '2',
          data: () => ({
            name: 'Closed Today Deli',
            type: 'cafe',
            businessInfo: {
              cuisine: ['Sandwiches'],
              priceRange: '£',
              openingHours: {
                monday: { open: '09:00', close: '17:00', closed: true },
              },
            },
            location: { coordinates: { lat: 0, lng: 0.2 } },
          }),
        },
      ],
    });

    const { getByText, getByTestId, queryByText } = renderListScreen();

    await act(async () => {
      jest.runAllTimers();
      await Promise.resolve();
    });

    expect(getByText('Open Today Cafe')).toBeTruthy();
    expect(getByText('Closed Today Deli')).toBeTruthy();

    fireEvent.press(getByTestId('filters-button'));
    fireEvent.press(getByTestId('filters-open-today'));
    fireEvent.press(getByTestId('filters-apply'));

    await act(async () => {
      jest.runAllTimers();
      await Promise.resolve();
    });

    expect(getByText('Open Today Cafe')).toBeTruthy();
    expect(queryByText('Closed Today Deli')).toBeNull();

    jest.useRealTimers();
  });

  it('filters by has active promotion', async () => {
    (getDocs as jest.Mock).mockResolvedValue({
      docs: [
        {
          id: '1',
          data: () => ({
            name: 'Active Promo Cafe',
            type: 'cafe',
            businessInfo: { cuisine: ['Coffee'], priceRange: '£' },
            promotion: 'Half price coffee',
            promotionExists: true,
            promotionEndDate: new Date('2999-03-20T12:00:00Z'),
            location: { coordinates: { lat: 0, lng: 0.1 } },
          }),
        },
        {
          id: '2',
          data: () => ({
            name: 'Expired Promo Bistro',
            type: 'restaurant',
            businessInfo: { cuisine: ['French'], priceRange: '££' },
            promotion: 'Old deal',
            promotionExists: true,
            promotionEndDate: new Date('2000-03-10T12:00:00Z'),
            location: { coordinates: { lat: 0, lng: 0.2 } },
          }),
        },
        {
          id: '3',
          data: () => ({
            name: 'No Promo Deli',
            type: 'cafe',
            businessInfo: { cuisine: ['Sandwiches'], priceRange: '£' },
            promotion: 'Not active',
            promotionExists: false,
            location: { coordinates: { lat: 0, lng: 0.3 } },
          }),
        },
      ],
    });

    const { getByText, getByTestId, queryByText } = renderListScreen();

    await waitFor(() => {
      expect(getByText('Active Promo Cafe')).toBeTruthy();
      expect(getByText('Expired Promo Bistro')).toBeTruthy();
      expect(getByText('No Promo Deli')).toBeTruthy();
    });

    fireEvent.press(getByTestId('filters-button'));
    expect(getByText('Has active promotion')).toBeTruthy();
    fireEvent.press(getByTestId('filters-has-promo'));
    fireEvent.press(getByTestId('filters-apply'));

    await waitFor(() => {
      expect(getByText('Active Promo Cafe')).toBeTruthy();
      expect(queryByText('Expired Promo Bistro')).toBeNull();
      expect(queryByText('No Promo Deli')).toBeNull();
    });
  });
});
