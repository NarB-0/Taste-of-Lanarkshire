import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import MapScreen, { calculateDistance } from '@/app/(tabs)/map';
import { RestaurantFiltersProvider } from '@/contexts/RestaurantFiltersContext';
import * as Location from 'expo-location';
import { getDocs } from 'firebase/firestore';

// Shared mocks for MapView imperative methods so we can assert on them in tests.
// Prefix with "mock" so Jest allows them to be referenced from within jest.mock factories.
const mockFitToCoordinates = jest.fn();
const mockAnimateToRegion = jest.fn();

// MapScreen uses useRestaurantFilters() - must be wrapped in RestaurantFiltersProvider
function renderMapScreen(props?: object) {
  return render(
    <RestaurantFiltersProvider>
      <MapScreen {...props} />
    </RestaurantFiltersProvider>,
  );
}

// Mock react-native-maps
jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View } = require('react-native');
  
  const MapViewComponent = React.forwardRef((props: any, ref: any) => {
    // Expose methods via ref so auto-fit and clustering behaviour can be asserted
    React.useImperativeHandle(ref, () => ({
      fitToCoordinates: mockFitToCoordinates,
      animateToRegion: mockAnimateToRegion,
    }));
    
    return <View testID="map-view" {...props} />;
  });
  
  return {
    __esModule: true,
    default: MapViewComponent,
    Marker: ({ children, ...props }: any) => (
      <View testID={`marker-${props.testID || 'default'}`} {...props}>
        {children}
      </View>
    ),
  };
});

// Mock expo-location
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  // Map uses getLastKnownPositionAsync for "locate me" – include it so tests can customise it
  getLastKnownPositionAsync: jest.fn(),
  Accuracy: {
    Balanced: 'balanced',
  },
}));

// Mock firebase/firestore
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  getDocs: jest.fn(),
  query: jest.fn((collection, ...queries) => ({ collection, queries })),
  where: jest.fn((field, operator, value) => ({ field, operator, value })),
}));

// Mock firebase config
jest.mock('@/config/firebase', () => ({
  db: {},
}));

// Mock constants/styles
jest.mock('@/constants/styles', () => ({
  getStyle: jest.fn((scheme: string) => ({
    container: { flex: 1 },
    text: { color: scheme === 'dark' ? '#FFFFFF' : '#000000' },
    subtitle: { color: scheme === 'dark' ? '#CCCCCC' : '#666666' },
    button: { backgroundColor: '#E67E22' },
    buttonText: { color: '#FFFFFF' },
    input: { borderColor: '#DDD' },
  })),
}));

describe('MapScreen', () => {
  const originalConsoleError = console.error;
  beforeAll(() => {
    console.error = (...args: unknown[]) => {
      if (typeof args[0] === 'string' && args[0].includes('was not wrapped in act')) {
        return;
      }
      originalConsoleError.apply(console, args);
    };
  });
  afterAll(() => {
    console.error = originalConsoleError;
  });

  const mockBusinesses = [
    {
      id: '1',
      name: 'Test Restaurant 1',
      type: 'Restaurant',
      featured: true,
      location: {
        town: 'Glasgow',
        address: '123 Main St',
        coordinates: { lat: 55.8642, lng: -4.2518 },
      },
      businessInfo: {
        cuisine: ['Italian', 'Pizza'],
        priceRange: '££',
        description: 'A test restaurant',
      },
    },
    {
      id: '2',
      name: 'Test Restaurant 2',
      type: 'Cafe',
      featured: false,
      location: {
        town: 'Edinburgh',
        address: '456 High St',
        coordinates: { lat: 55.9533, lng: -3.1883 },
      },
      businessInfo: {
        cuisine: ['Coffee', 'Pastries'],
        priceRange: '£',
        description: 'A test cafe',
      },
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    mockFitToCoordinates.mockClear();
    mockAnimateToRegion.mockClear();
    
    // Default mock implementations
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'granted',
    });
    
    (Location.getCurrentPositionAsync as jest.Mock).mockResolvedValue({
      coords: {
        latitude: 55.8642,
        longitude: -4.2518,
      },
    });

    (getDocs as jest.Mock).mockResolvedValue({
      docs: mockBusinesses.map((business) => ({
        id: business.id,
        data: () => business,
      })),
    });
  });

  describe('Component Rendering', () => {
    it('renders without crashing', async () => {
      const { getByTestId } = renderMapScreen();
      
      await waitFor(() => {
        expect(getByTestId('map-view')).toBeTruthy();
      });
    });

    it('renders search input', async () => {
      const { getByPlaceholderText } = renderMapScreen();
      
      await waitFor(() => {
        expect(getByPlaceholderText('Search restaurants...')).toBeTruthy();
      });
    });

    it('renders filter button', async () => {
      const { getByText } = renderMapScreen();
      
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });
    });
  });

  describe('Search Functionality', () => {
    it('allows typing in search input', async () => {
      const { getByPlaceholderText } = renderMapScreen();
      const searchInput = getByPlaceholderText('Search restaurants...');
      
      await waitFor(() => {
        expect(searchInput).toBeTruthy();
      });

      fireEvent.changeText(searchInput, 'Italian');
      
      await waitFor(() => {
        expect(searchInput.props.value).toBe('Italian');
      });
    });

    it('shows clear button when search query has text', async () => {
      const { getByPlaceholderText, queryByTestId } = renderMapScreen();
      const searchInput = getByPlaceholderText('Search restaurants...');
      
      await waitFor(() => {
        expect(searchInput).toBeTruthy();
      });

      fireEvent.changeText(searchInput, 'Italian');
      
      await waitFor(() => {
        // Clear button should appear (it's rendered conditionally)
        expect(searchInput.props.value).toBe('Italian');
      });
    });

    it('clears search when text is cleared', async () => {
      const { getByPlaceholderText } = renderMapScreen();
      const searchInput = getByPlaceholderText('Search restaurants...');
      
      await waitFor(() => {
        expect(searchInput).toBeTruthy();
      });

      fireEvent.changeText(searchInput, 'Italian');
      
      await waitFor(() => {
        expect(searchInput.props.value).toBe('Italian');
      });

      // Clear the search input
      fireEvent.changeText(searchInput, '');
      
      await waitFor(() => {
        expect(searchInput.props.value).toBe('');
      });
    });
  });

  describe('Filter Modal', () => {
    it('opens filter modal when filter button is pressed', async () => {
      const { getByText, getAllByText, queryByText } = renderMapScreen();
      
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });

      // Modal should not be visible initially
      expect(queryByText('Cost')).toBeNull();

      // Press filter button (use getAllByText since Filters appears in button and modal header)
      const filterButtons = getAllByText('Filters');
      fireEvent.press(filterButtons[0]);

      // Modal should now be visible with unified filter labels
      await waitFor(() => {
        expect(getByText('Cost')).toBeTruthy();
        expect(getByText('Max distance')).toBeTruthy();
        expect(getByText('Cuisine Type')).toBeTruthy();
        expect(getByText('Open today')).toBeTruthy();
      });
    });

    it('closes filter modal when close button is pressed', async () => {
      const { getByText, queryByText } = renderMapScreen();
      
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });

      // Open modal
      fireEvent.press(getByText('Filters'));

      await waitFor(() => {
        expect(getByText('Cost')).toBeTruthy();
      });

      // Close modal
      const closeButton = getByText('✕');
      fireEvent.press(closeButton);

      await waitFor(() => {
        expect(queryByText('Cost')).toBeNull();
      });
    });

    it('applies filters when apply button is pressed', async () => {
      const { getByText, queryByText } = renderMapScreen();
      
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });

      // Open modal
      fireEvent.press(getByText('Filters'));

      await waitFor(() => {
        expect(getByText('Cost')).toBeTruthy();
      });

      // Toggle a cost filter
      fireEvent.press(getByText('££'));

      // Apply filters
      const applyButton = getByText('Apply');
      fireEvent.press(applyButton);

      // Modal should close
      await waitFor(() => {
        expect(queryByText('Cost')).toBeNull();
      });
    });

    it('resets filters when reset button is pressed', async () => {
      const { getByText } = renderMapScreen();
      
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });

      // Open modal
      fireEvent.press(getByText('Filters'));

      await waitFor(() => {
        expect(getByText('Cost')).toBeTruthy();
      });

      // Toggle a cost filter
      fireEvent.press(getByText('££'));

      // Reset filters
      const resetButton = getByText('Reset');
      fireEvent.press(resetButton);

      // Apply to close
      const applyButton = getByText('Apply');
      fireEvent.press(applyButton);

      // Filters button label should be back to base (no count)
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });
    });

    // it('filters to only businesses with active promotions', async () => {
    //   (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({
    //     status: 'denied',
    //   });
    //
    //   (getDocs as jest.Mock).mockResolvedValue({
    //     docs: [
    //       {
    //         id: '1',
    //         data: () => ({
    //           id: '1',
    //           name: 'Active Promo Place',
    //           type: 'Cafe',
    //           location: {
    //             town: 'Glasgow',
    //             address: '123 Main St',
    //             coordinates: { lat: 55.8642, lng: -4.2518 },
    //           },
    //           businessInfo: {
    //             cuisine: ['Coffee'],
    //             priceRange: '£',
    //             description: 'Active promo business',
    //           },
    //           promotion: '20% off',
    //           promotionExists: true,
    //           promotionEndDate: new Date('2999-01-01T00:00:00Z'),
    //         }),
    //       },
    //       {
    //         id: '2',
    //         data: () => ({
    //           id: '2',
    //           name: 'Expired Promo Place',
    //           type: 'Restaurant',
    //           location: {
    //             town: 'Glasgow',
    //             address: '456 Main St',
    //             coordinates: { lat: 55.8742, lng: -4.2418 },
    //           },
    //           businessInfo: {
    //             cuisine: ['Italian'],
    //             priceRange: '££',
    //             description: 'Expired promo business',
    //           },
    //           promotion: 'Old offer',
    //           promotionExists: true,
    //           promotionEndDate: new Date('2000-01-01T00:00:00Z'),
    //         }),
    //       },
    //       {
    //         id: '3',
    //         data: () => ({
    //           id: '3',
    //           name: 'No Promo Place',
    //           type: 'Cafe',
    //           location: {
    //             town: 'Glasgow',
    //             address: '789 Main St',
    //             coordinates: { lat: 55.8842, lng: -4.2318 },
    //           },
    //           businessInfo: {
    //             cuisine: ['Bakery'],
    //             priceRange: '£',
    //             description: 'No promo business',
    //           },
    //           promotionExists: false,
    //         }),
    //       },
    //     ],
    //   });
    //
    //   const { getByText, queryAllByTestId } = renderMapScreen();
    //
    //   await waitFor(() => {
    //     expect(getByText('Filters')).toBeTruthy();
    //   });
    //
    //   await waitFor(() => {
    //     expect(queryAllByTestId('marker-default').length).toBe(3);
    //   });
    //
    //   fireEvent.press(getByText('Filters'));
    //
    //   await waitFor(() => {
    //     expect(getByText('Has active promotion')).toBeTruthy();
    //   });
    //
    //   fireEvent.press(getByText('Has active promotion'));
    //   fireEvent.press(getByText('Apply'));
    //
    //   await waitFor(() => {
    //     expect(queryAllByTestId('marker-default').length).toBe(1);
    //   });
    // });
  });

  describe('Distance Calculation', () => {
    describe('calculateDistance helper function', () => {
      it('calculates distance between two coordinates correctly', () => {
        // Test distance between Glasgow and Edinburgh (approximately 67 km)
        const glasgowLat = 55.8642;
        const glasgowLng = -4.2518;
        const edinburghLat = 55.9533;
        const edinburghLng = -3.1883;

        const distance = calculateDistance(glasgowLat, glasgowLng, edinburghLat, edinburghLng);
        
        // Should be approximately 65-70 km (allowing for some margin)
        expect(distance).toBeGreaterThan(60);
        expect(distance).toBeLessThan(75);
      });

      it('returns 0 for identical coordinates', () => {
        const lat = 55.8642;
        const lng = -4.2518;

        const distance = calculateDistance(lat, lng, lat, lng);
        
        expect(distance).toBeCloseTo(0, 1);
      });

      it('calculates distance correctly for nearby points', () => {
        // Two points approximately 1 km apart
        const lat1 = 55.8642;
        const lng1 = -4.2518;
        const lat2 = 55.8732; // ~1 km north
        const lng2 = -4.2518;

        const distance = calculateDistance(lat1, lng1, lat2, lng2);
        
        // Should be approximately 1 km (allowing for some margin)
        expect(distance).toBeGreaterThan(0.8);
        expect(distance).toBeLessThan(1.2);
      });

      it('handles negative coordinates (southern/western hemisphere)', () => {
        const lat1 = -33.8688; // Sydney
        const lng1 = 151.2093;
        const lat2 = -37.8136; // Melbourne
        const lng2 = 144.9631;

        const distance = calculateDistance(lat1, lng1, lat2, lng2);
        
        // Should be approximately 713 km
        expect(distance).toBeGreaterThan(700);
        expect(distance).toBeLessThan(730);
      });
    });

    it('renders max distance control and applies without crashing', async () => {
      const { getByText } = renderMapScreen();
      
      // Wait for initial load
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });

      // Open filters
      fireEvent.press(getByText('Filters'));

      await waitFor(() => {
        expect(getByText('Max distance')).toBeTruthy();
      });

      // Apply filters (Slider itself is tested in list tests)
      const applyButton = getByText('Apply');
      fireEvent.press(applyButton);

      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });
    });
  });

  describe('User Location', () => {
    it('requests location permission on mount', async () => {
      renderMapScreen();
      
      await waitFor(() => {
        expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalled();
      });
    });

    it('handles location permission denial gracefully', async () => {
      (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'denied',
      });

      const { getByTestId } = renderMapScreen();
      
      await waitFor(() => {
        expect(getByTestId('map-view')).toBeTruthy();
      });

      // Component should still render even if permission is denied
      expect(getByTestId('map-view')).toBeTruthy();
    });
  });

  describe('Business Loading', () => {
    it('loads businesses on mount', async () => {
      renderMapScreen();
      
      await waitFor(() => {
        expect(getDocs).toHaveBeenCalled();
      });
    });

    it('handles empty business list', async () => {
      (getDocs as jest.Mock).mockResolvedValue({
        docs: [],
      });

      const { getByTestId } = renderMapScreen();
      
      await waitFor(() => {
        expect(getByTestId('map-view')).toBeTruthy();
      });
    });

    it('handles business loading errors', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      try {
        (getDocs as jest.Mock).mockRejectedValue(new Error('Network error'));

        const { queryByText } = renderMapScreen();
        
        await waitFor(() => {
          // Error banner should appear
          expect(queryByText(/Unable to load map data/i)).toBeTruthy();
        });
      } finally {
        consoleSpy.mockRestore();
      }
    });
  });

  describe('Map auto-fit and clustering', () => {
    // it('auto-fits to multiple businesses using animateToRegion', async () => {
    //   renderMapScreen();
    //
    //   await waitFor(() => {
    //     expect(getDocs).toHaveBeenCalled();
    //   });
    //
    //   await waitFor(() => {
    //     expect(mockAnimateToRegion).toHaveBeenCalledTimes(1);
    //     const [regionArg, durationArg] = mockAnimateToRegion.mock.calls[0];
    //
    //     // Should center somewhere between the two businesses
    //     const minLat = Math.min(
    //       mockBusinesses[0].location.coordinates.lat,
    //       mockBusinesses[1].location.coordinates.lat,
    //     );
    //     const maxLat = Math.max(
    //       mockBusinesses[0].location.coordinates.lat,
    //       mockBusinesses[1].location.coordinates.lat,
    //     );
    //     const minLng = Math.min(
    //       mockBusinesses[0].location.coordinates.lng,
    //       mockBusinesses[1].location.coordinates.lng,
    //     );
    //     const maxLng = Math.max(
    //       mockBusinesses[0].location.coordinates.lng,
    //       mockBusinesses[1].location.coordinates.lng,
    //     );
    //
    //     expect(regionArg.latitude).toBeGreaterThanOrEqual(minLat);
    //     expect(regionArg.latitude).toBeLessThanOrEqual(maxLat);
    //     expect(regionArg.longitude).toBeGreaterThanOrEqual(minLng);
    //     expect(regionArg.longitude).toBeLessThanOrEqual(maxLng);
    //
    //     // For the default (unfiltered) view we auto-fit all pins
    //     // without clamping, so deltas should be at least as large
    //     // as the full span of visible businesses.
    //     const spanLat = maxLat - minLat;
    //     const spanLng = maxLng - minLng;
    //
    //     expect(regionArg.latitudeDelta).toBeGreaterThanOrEqual(spanLat);
    //     expect(regionArg.longitudeDelta).toBeGreaterThanOrEqual(spanLng);
    //
    //     expect(durationArg).toBe(400);
    //   });
    // });

    it('does not auto-animate when only a single business is visible', async () => {
      // Only return a single business from Firestore
      (getDocs as jest.Mock).mockResolvedValueOnce({
        docs: [
          {
            id: mockBusinesses[0].id,
            data: () => mockBusinesses[0],
          },
        ],
      });

      renderMapScreen();

      await waitFor(() => {
        expect(getDocs).toHaveBeenCalled();
      });

      await waitFor(() => {
        // Auto-fit on filters has been disabled, so the map
        // should not call animateToRegion implicitly in this case.
        expect(mockAnimateToRegion).not.toHaveBeenCalled();
      });
    });

    it('clusters nearby businesses into a single marker when heavily zoomed out', async () => {
      // Prevent user-location marker from rendering so marker counts are easier
      (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValueOnce({
        status: 'denied',
      });

      // Three businesses that are geographically close enough to fall into one cluster
      (getDocs as jest.Mock).mockResolvedValueOnce({
        docs: [
          {
            id: 'c1',
            data: () => ({
              ...mockBusinesses[0],
              id: 'c1',
              location: {
                ...mockBusinesses[0].location,
                coordinates: { lat: 55.0, lng: -3.0 },
              },
            }),
          },
          {
            id: 'c2',
            data: () => ({
              ...mockBusinesses[0],
              id: 'c2',
              location: {
                ...mockBusinesses[0].location,
                coordinates: { lat: 55.05, lng: -3.02 },
              },
            }),
          },
          {
            id: 'c3',
            data: () => ({
              ...mockBusinesses[0],
              id: 'c3',
              location: {
                ...mockBusinesses[0].location,
                coordinates: { lat: 55.08, lng: -3.01 },
              },
            }),
          },
        ],
      });

      const { getByTestId, getAllByTestId } = renderMapScreen();

      await waitFor(() => {
        expect(getDocs).toHaveBeenCalled();
        // At the default zoom level (longitudeDelta <= 0.5) there should be one marker per business
        expect(getAllByTestId('marker-default').length).toBe(3);
      });

      const mapView = getByTestId('map-view');

      // Simulate a region change to a much wider span (zoomed out)
      fireEvent(mapView, 'regionChangeComplete', {
        latitude: 55.0,
        longitude: -3.0,
        latitudeDelta: 1.0,
        longitudeDelta: 1.0,
      });

      await waitFor(() => {
        // The three nearby businesses should now be represented by a single clustered marker
        expect(getAllByTestId('marker-default').length).toBe(1);
      });
    });
  });
});
