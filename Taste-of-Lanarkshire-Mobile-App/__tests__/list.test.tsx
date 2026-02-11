import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import TabTwoScreen from '../app/(tabs)/list';
import * as Location from 'expo-location';
import { getDocs } from 'firebase/firestore';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/components/SearchBar', () => {
  const React = require('react');
  const { View, Text } = require('react-native');
  return function MockSearchBar() {
    return (
      <View>
        <Text>Search</Text>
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

    const { getByText } = render(<TabTwoScreen />);

    await waitFor(() => {
      expect(getByText('Test Bistro')).toBeTruthy();
    });

    await waitFor(() => {
      expect(getByText('69.1 miles away')).toBeTruthy();
      expect(getByText('4.7 (12)')).toBeTruthy();
      expect(getByText('££')).toBeTruthy();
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

    const { getByText, queryByText } = render(<TabTwoScreen />);

    await waitFor(() => {
      expect(getByText('No Location Cafe')).toBeTruthy();
    });

    expect(queryByText(/miles away/i)).toBeNull();
  });
});
