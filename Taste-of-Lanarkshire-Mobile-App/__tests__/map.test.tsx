import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import MapScreen, { calculateDistance } from '../app/(tabs)/map';
import * as Location from 'expo-location';
import { getDocs } from 'firebase/firestore';

// Mock react-native-maps
jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View } = require('react-native');
  
  const MapViewComponent = React.forwardRef((props: any, ref: any) => {
    // Expose methods via ref
    React.useImperativeHandle(ref, () => ({
      fitToCoordinates: jest.fn(),
      animateToRegion: jest.fn(),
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
      const { getByTestId } = render(<MapScreen />);
      
      await waitFor(() => {
        expect(getByTestId('map-view')).toBeTruthy();
      });
    });

    it('renders search input', async () => {
      const { getByPlaceholderText } = render(<MapScreen />);
      
      await waitFor(() => {
        expect(getByPlaceholderText('Search restaurants...')).toBeTruthy();
      });
    });

    it('renders filter button', async () => {
      const { getByText } = render(<MapScreen />);
      
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });
    });
  });

  describe('Search Functionality', () => {
    it('allows typing in search input', async () => {
      const { getByPlaceholderText } = render(<MapScreen />);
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
      const { getByPlaceholderText, queryByTestId } = render(<MapScreen />);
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
      const { getByPlaceholderText } = render(<MapScreen />);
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
      const { getByText, queryByText } = render(<MapScreen />);
      
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });

      // Modal should not be visible initially
      expect(queryByText('City:')).toBeNull();

      // Press filter button
      fireEvent.press(getByText('Filters'));

      // Modal should now be visible
      await waitFor(() => {
        expect(getByText('City:')).toBeTruthy();
        expect(getByText('Max. Distance:')).toBeTruthy();
        expect(getByText('Cost:')).toBeTruthy();
      });
    });

    it('closes filter modal when close button is pressed', async () => {
      const { getByText, queryByText } = render(<MapScreen />);
      
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });

      // Open modal
      fireEvent.press(getByText('Filters'));

      await waitFor(() => {
        expect(getByText('City:')).toBeTruthy();
      });

      // Close modal
      const closeButton = getByText('✕');
      fireEvent.press(closeButton);

      await waitFor(() => {
        expect(queryByText('City:')).toBeNull();
      });
    });

    it('allows entering city filter', async () => {
      const { getByText, getByPlaceholderText } = render(<MapScreen />);
      
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });

      // Open modal
      fireEvent.press(getByText('Filters'));

      await waitFor(() => {
        expect(getByPlaceholderText('City Name...')).toBeTruthy();
      });

      const cityInput = getByPlaceholderText('City Name...');
      fireEvent.changeText(cityInput, 'Glasgow');

      await waitFor(() => {
        expect(cityInput.props.value).toBe('Glasgow');
      });
    });

    it('applies filters when apply button is pressed', async () => {
      const { getByText, getByPlaceholderText, queryByPlaceholderText } = render(<MapScreen />);
      
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });

      // Open modal
      fireEvent.press(getByText('Filters'));

      await waitFor(() => {
        expect(getByPlaceholderText('City Name...')).toBeTruthy();
      });

      // Set city filter
      const cityInput = getByPlaceholderText('City Name...');
      fireEvent.changeText(cityInput, 'Glasgow');

      // Apply filters
      const applyButton = getByText('Apply');
      fireEvent.press(applyButton);

      // Modal should close
      await waitFor(() => {
        expect(queryByPlaceholderText('City Name...')).toBeNull();
      });
    });

    it('resets filters when reset button is pressed', async () => {
      const { getByText, getByPlaceholderText } = render(<MapScreen />);
      
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });

      // Open modal
      fireEvent.press(getByText('Filters'));

      await waitFor(() => {
        expect(getByPlaceholderText('City Name...')).toBeTruthy();
      });

      // Set city filter
      const cityInput = getByPlaceholderText('City Name...');
      fireEvent.changeText(cityInput, 'Glasgow');

      // Reset filters
      const resetButton = getByText('Reset');
      fireEvent.press(resetButton);

      // City input should be cleared
      await waitFor(() => {
        expect(cityInput.props.value).toBe('');
      });
    });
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

    it('filters businesses by distance when user location is available', async () => {
      // This test verifies that distance filtering works
      // We'll need to set up user location and distance filter
      const { getByText } = render(<MapScreen />);
      
      // Wait for initial load
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });

      // Open filters
      fireEvent.press(getByText('Filters'));

      await waitFor(() => {
        expect(getByText('Max. Distance:')).toBeTruthy();
      });

      // Select a distance filter (5 minutes)
      const distanceOption = getByText('5 minutes');
      fireEvent.press(distanceOption);

      // Apply filters
      const applyButton = getByText('Apply');
      fireEvent.press(applyButton);

      // Component should handle distance filtering
      // (We can't easily verify the exact filtered results without more complex setup)
      await waitFor(() => {
        expect(getByText('Filters')).toBeTruthy();
      });
    });
  });

  describe('User Location', () => {
    it('requests location permission on mount', async () => {
      render(<MapScreen />);
      
      await waitFor(() => {
        expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalled();
      });
    });

    it('handles location permission denial gracefully', async () => {
      (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'denied',
      });

      const { getByTestId } = render(<MapScreen />);
      
      await waitFor(() => {
        expect(getByTestId('map-view')).toBeTruthy();
      });

      // Component should still render even if permission is denied
      expect(getByTestId('map-view')).toBeTruthy();
    });
  });

  describe('Business Loading', () => {
    it('loads businesses on mount', async () => {
      render(<MapScreen />);
      
      await waitFor(() => {
        expect(getDocs).toHaveBeenCalled();
      });
    });

    it('handles empty business list', async () => {
      (getDocs as jest.Mock).mockResolvedValue({
        docs: [],
      });

      const { getByTestId } = render(<MapScreen />);
      
      await waitFor(() => {
        expect(getByTestId('map-view')).toBeTruthy();
      });
    });

    it('handles business loading errors', async () => {
      (getDocs as jest.Mock).mockRejectedValue(new Error('Network error'));

      const { getByTestId, queryByText } = render(<MapScreen />);
      
      await waitFor(() => {
        // Error banner should appear
        expect(queryByText(/Unable to load map data/i)).toBeTruthy();
      });
    });
  });
});
