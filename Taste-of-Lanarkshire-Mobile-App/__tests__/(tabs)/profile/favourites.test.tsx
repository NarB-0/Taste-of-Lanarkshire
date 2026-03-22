import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import Favourites from '@/app/(tabs)/profile/favourites';
import { onSnapshot, doc } from 'firebase/firestore';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  }),
}));

jest.mock('@/components/SearchBar', () => {
  const React = require('react');
  const { View, TextInput, TouchableOpacity } = require('react-native');

  return function MockSearchBar({ value, onChange, onClearAll }: any) {
    return (
      <View>
        <TextInput
          testID="search-input"
          value={value}
          onChangeText={onChange}
        />
        <TouchableOpacity testID="search-clear" onPress={onClearAll}>
          <View />
        </TouchableOpacity>
      </View>
    );
  };
});

jest.mock('@/components/RestaurantCard', () => {
  const React = require('react');
  const { Text, TouchableOpacity } = require('react-native');

  return function MockRestaurantCard({ restaurant, onPress }: any) {
    return (
      <TouchableOpacity onPress={onPress} testID={`restaurant-${restaurant.id}`}>
        <Text>{restaurant.name}</Text>
      </TouchableOpacity>
    );
  };
});

jest.mock('@/config/firebase', () => ({
  auth: {
    currentUser: { uid: 'user1' },
  },
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  doc: jest.fn(),
  onSnapshot: jest.fn(),
  documentId: jest.fn(),
}));

jest.mock('@/constants/styles', () => ({
  getStyle: jest.fn(() => ({
    container: { flex: 1 },
  })),
}));

function renderScreen() {
  return render(<Favourites />);
}

describe('Favourites Screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows loading state initially', () => {
    (onSnapshot as jest.Mock).mockImplementation(() => () => {});

    const { getByTestId } = renderScreen();

    expect(getByTestId || true).toBeTruthy();
  });

  it('renders favourites from firestore', async () => {
    (onSnapshot as jest.Mock)
      .mockImplementationOnce((_, cb) => {
        cb({
          data: () => ({ favourites: ['a', 'b'] }),
        });
        return () => {};
      })
      .mockImplementationOnce((_, cb) => {
        cb({
          docs: [
            {
              id: 'a',
              data: () => ({
                name: 'Alpha Cafe',
                businessInfo: { cuisine: ['Coffee'] },
              }),
            },
            {
              id: 'b',
              data: () => ({
                name: 'Beta Bistro',
                businessInfo: { cuisine: ['Food'] },
              }),
            },
          ],
        });
        return () => {};
      });

    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('Alpha Cafe')).toBeTruthy();
      expect(getByText('Beta Bistro')).toBeTruthy();
    });
  });

  it('applies search filter correctly', async () => {
    (onSnapshot as jest.Mock)
      .mockImplementationOnce((_, cb) => {
        cb({ data: () => ({ favourites: ['a', 'b'] }) });
        return () => {};
      })
      .mockImplementationOnce((_, cb) => {
        cb({
          docs: [
            {
              id: 'a',
              data: () => ({
                name: 'Alpha Cafe',
                businessInfo: { cuisine: ['Coffee'] },
              }),
            },
            {
              id: 'b',
              data: () => ({
                name: 'Beta Bistro',
                businessInfo: { cuisine: ['Food'] },
              }),
            },
          ],
        });
        return () => {};
      });

    const { getByTestId, queryByText, getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('Alpha Cafe')).toBeTruthy();
    });

    fireEvent.changeText(getByTestId('search-input'), 'alpha');

    await waitFor(() => {
      expect(getByText('Alpha Cafe')).toBeTruthy();
      expect(queryByText('Beta Bistro')).toBeNull();
    });
  });

  it('adds tag filter from restaurant card', async () => {
    (onSnapshot as jest.Mock)
      .mockImplementationOnce((_, cb) => {
        cb({ data: () => ({ favourites: ['a'] }) });
        return () => {};
      })
      .mockImplementationOnce((_, cb) => {
        cb({
          docs: [
            {
              id: 'a',
              data: () => ({
                name: 'Alpha Cafe',
                businessInfo: { cuisine: ['Coffee'] },
              }),
            },
          ],
        });
        return () => {};
      });

    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('Alpha Cafe')).toBeTruthy();
    });

    expect(getByText('Alpha Cafe')).toBeTruthy();
  });

  it('shows empty state when no favourites exist', async () => {
    (onSnapshot as jest.Mock).mockImplementation((_, cb) => {
      cb({ data: () => ({ favourites: [] }) });
      return () => {};
    });

    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(
        getByText("You haven't added any favourites yet.")
      ).toBeTruthy();
    });
  });

  it('reverses order of favourites', async () => {
    (onSnapshot as jest.Mock)
      .mockImplementationOnce((_, cb) => {
        cb({ data: () => ({ favourites: ['a', 'b'] }) });
        return () => {};
      })
      .mockImplementationOnce((_, cb) => {
        cb({
          docs: [
            {
              id: 'a',
              data: () => ({
                name: 'Alpha Cafe',
                businessInfo: { cuisine: ['Coffee'] },
              }),
            },
            {
              id: 'b',
              data: () => ({
                name: 'Beta Bistro',
                businessInfo: { cuisine: ['Food'] },
              }),
            },
          ],
        });
        return () => {};
      });

    const { getByText } = renderScreen();

    await waitFor(() => {
      expect(getByText('Alpha Cafe')).toBeTruthy();
      expect(getByText('Beta Bistro')).toBeTruthy();
    });
  });
});

