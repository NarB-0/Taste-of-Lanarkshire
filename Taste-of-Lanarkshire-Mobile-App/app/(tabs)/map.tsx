import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import MapView, { MapPressEvent, Marker } from 'react-native-maps';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import Ionicons from '@expo/vector-icons/Ionicons';

import { db } from '@/config/firebase';
import { getStyle } from '@/constants/styles';

type Coordinates = {
  lat: number;
  lng: number;
};

type Business = {
  id: string;
  name: string;
  type?: string;
  featured?: boolean;
  avgRating?: number;
  location?: {
    town?: string;
    address?: string;
    coordinates?: Coordinates;
  };
  businessInfo?: {
    cuisine?: string[];
    priceRange?: string;
    description?: string;
  };
};

type FilterState = {
  city: string;
  maxDistance: string | null; // minutes
  priceRange: string | null; // "£", "££", "£££"
};

// Helper function to calculate distance between two coordinates (Haversine formula)
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
}

const INITIAL_REGION = {
  latitude: 55.652,
  longitude: -3.766,
  latitudeDelta: 0.8,
  longitudeDelta: 0.8,
};

export default function MapScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const themeStyles = getStyle(colorScheme);
  const router = useRouter();
  const mapRef = useRef<MapView>(null);

  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [filteredBusinesses, setFilteredBusinesses] = useState<Business[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    city: '',
    maxDistance: null,
    priceRange: null,
  });
  const skipAutoFitRef = useRef(false);

  // Request location permission and get user location
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const location = await Location.getCurrentPositionAsync({});
          setUserLocation({
            lat: location.coords.latitude,
            lng: location.coords.longitude,
          });
        }
      } catch (err) {
        console.log('Location permission denied or unavailable');
      }
    })();
  }, []);

  const fetchBusinesses = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setSelectedBusiness(null);
    try {
      const q = query(
        collection(db, 'businesses'),
        where('status', '==', 'approved'),
      );

      const snapshot = await getDocs(q);

      const mappedBusinesses = snapshot.docs
        .map((docSnapshot) => {
          const data = docSnapshot.data() as Business;
          const coords = data.location?.coordinates;

          if (!coords || typeof coords.lat !== 'number' || typeof coords.lng !== 'number') {
            return null;
          }

          return {
            ...data,
            id: docSnapshot.id,
            location: {
              ...data.location,
              coordinates: {
                lat: Number(coords.lat),
                lng: Number(coords.lng),
              },
            },
          } as Business;
        })
        .filter(Boolean) as Business[];

      // Deduplicate businesses by ID to prevent duplicate markers
      const uniqueBusinesses = Array.from(
        new Map(mappedBusinesses.map((b) => [b.id, b])).values()
      );

      setBusinesses(uniqueBusinesses);
      setFilteredBusinesses(uniqueBusinesses);
    } catch (err) {
      console.error('Failed to load businesses for map', err);
      setError('Unable to load map data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBusinesses();
  }, [fetchBusinesses]);

  // Debounce search query - only trigger auto-fit after 5 seconds of no typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 5000); // 5 second delay

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Apply filters whenever businesses, filters, searchQuery, or userLocation changes
  useEffect(() => {
    let filtered = [...businesses];

    // Apply search query filter
    if (searchQuery.trim()) {
      const queryLower = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (b) =>
          b.name.toLowerCase().includes(queryLower) ||
          b.location?.town?.toLowerCase().includes(queryLower) ||
          b.businessInfo?.cuisine?.some((c) => c.toLowerCase().includes(queryLower)),
      );
    }

    // Apply city filter
    if (filters.city.trim()) {
      const cityLower = filters.city.toLowerCase();
      filtered = filtered.filter(
        (b) => b.location?.town?.toLowerCase().includes(cityLower),
      );
    }

    // Apply price range filter - only show businesses that match the selected price range exactly
    if (filters.priceRange) {
      filtered = filtered.filter(
        (b) => b.businessInfo?.priceRange === filters.priceRange,
      );
    }

    // Apply distance filter (requires user location)
    if (filters.maxDistance && userLocation) {
      const maxDistanceKm = parseFloat(filters.maxDistance) / 60 * 50; // Convert minutes to km (assuming 50 km/h average)
      filtered = filtered.filter((b) => {
        const coords = b.location?.coordinates;
        if (!coords) return false;
        const distance = calculateDistance(
          userLocation.lat,
          userLocation.lng,
          coords.lat,
          coords.lng,
        );
        return distance <= maxDistanceKm;
      });
    }

    // Deduplicate filtered results by ID to prevent duplicate markers
    const uniqueFiltered = Array.from(
      new Map(filtered.map((b) => [b.id, b])).values()
    );

    setFilteredBusinesses(uniqueFiltered);
  }, [businesses, filters, searchQuery, userLocation]);

  // Fit map to show all filtered businesses
  // Only trigger when debounced search query changes (after 5 secs of no typing) or when filters change
  // Don't trigger while user is actively typing
  useEffect(() => {
    // Skip auto-fit if user manually located themselves
    if (skipAutoFitRef.current) {
      return; // Don't reset here - let handleLocateUser reset it after animation
    }

    // Don't auto-fit if user is actively typing (searchQuery !== debouncedSearchQuery)
    if (searchQuery !== debouncedSearchQuery && searchQuery.trim().length > 0) {
      return; // User is still typing, don't zoom
    }

    if (filteredBusinesses.length === 0 || !mapRef.current) return;

    const coordinates = filteredBusinesses
      .map((business) => business.location?.coordinates)
      .filter((coords): coords is Coordinates => 
        coords !== undefined && 
        typeof coords.lat === 'number' && 
        typeof coords.lng === 'number'
      )
      .map((coords) => ({
        latitude: coords.lat,
        longitude: coords.lng,
      }));

    if (coordinates.length > 0) {
      // Use fitToCoordinates with padding to ensure all markers are visible
      mapRef.current.fitToCoordinates(coordinates, {
        edgePadding: {
          top: 100,
          right: 50,
          bottom: 200, // Extra space at bottom for the preview card
          left: 50,
        },
        animated: true,
      });
    }
    // Only trigger when debouncedSearchQuery or filters change, not on every filteredBusinesses change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearchQuery, filters.city, filters.maxDistance, filters.priceRange, filteredBusinesses.length]);

  const handleApplyFilters = useCallback(() => {
    setShowFilters(false);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({
      city: '',
      maxDistance: null,
      priceRange: null,
    });
    setSearchQuery('');
  }, []);

  const handleMarkerPress = useCallback((business: Business) => {
    Keyboard.dismiss();
    setSelectedBusiness(business);
  }, []);

  const handleMapPress = useCallback((event: MapPressEvent) => {
    if ('action' in event.nativeEvent && event.nativeEvent.action === 'marker-press') {
      return;
    }
    Keyboard.dismiss();
    setSelectedBusiness(null);
  }, []);

  const handleOpenDetails = useCallback(() => {
    if (!selectedBusiness) return;

    router.push({
      pathname: '/(tabs)/business/[businessId]',
      params: { 
        businessId: selectedBusiness.id,
        returnTo: '/(tabs)/map', // Explicitly tell the detail screen to return to map
      },
    });
  }, [router, selectedBusiness]);

  const handleLocateUser = useCallback(async () => {
    try {
      // Set flag FIRST to prevent any auto-fit from running
      skipAutoFitRef.current = true;
      
      // Request permission if not already granted
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('Location permission denied');
        skipAutoFitRef.current = false; // Reset if we can't get location
        return;
      }

      // Get current location
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const userCoords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      // Center map on user location with closer zoom
      if (mapRef.current) {
        // Animate to user location
        mapRef.current.animateToRegion(
          {
            ...userCoords,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          },
          1000 // Animation duration
        );
      }

      // Update user location state AFTER animating (to prevent filter recalculation from triggering auto-fit)
      setUserLocation({
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      });
      
      // Reset the flag after animation completes (plus a small buffer)
      setTimeout(() => {
        skipAutoFitRef.current = false;
      }, 1100);
    } catch (err) {
      console.error('Error getting user location:', err);
      skipAutoFitRef.current = false; // Reset on error
    }
  }, []);

  return (
    <View style={themeStyles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={INITIAL_REGION}
        onPress={handleMapPress}
      >
        
        {/* User Location Marker (Blue Dot like Google Maps) */}
        {userLocation && (
          <Marker
            coordinate={{ latitude: userLocation.lat, longitude: userLocation.lng }}
            identifier="user-location"
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View style={styles.userLocationDot}>
              <View style={styles.userLocationPulse} />
            </View>
          </Marker>
        )}

        {filteredBusinesses.map((business) => {
          const coords = business.location?.coordinates;
          if (!coords) return null;

          // Use theme color for non-featured markers
          // For non-featured, use a neutral color that works with the theme
          const markerColor = business.featured 
            ? '#E67E22' 
            : (colorScheme === 'dark' ? '#888' : '#666');

          return (
            <Marker
              key={business.id}
              coordinate={{ latitude: coords.lat, longitude: coords.lng }}
              pinColor={markerColor}
              onPress={() => handleMarkerPress(business)}
            />
          );
        })}
      </MapView>

      {/* Floating Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputWrapper}>
          <TextInput
            style={[styles.searchInput, { 
              color: themeStyles.text.color, 
              backgroundColor: colorScheme === 'dark' ? '#333' : '#FFFFFF',
              paddingRight: searchQuery ? 40 : 12,
            }]}
            placeholder="Search restaurants..."
            placeholderTextColor={colorScheme === 'dark' ? '#888' : '#999'}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            blurOnSubmit={true}
            onSubmitEditing={() => Keyboard.dismiss()}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => {
                setSearchQuery('');
                Keyboard.dismiss();
              }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons 
                name="close-circle" 
                size={20} 
                color={colorScheme === 'dark' ? '#888' : '#999'} 
              />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={[styles.filterButton, { backgroundColor: themeStyles.button.backgroundColor }]}
          onPress={() => {
            Keyboard.dismiss();
            setShowFilters(true);
          }}
        >
          <Text style={[styles.filterButtonText, { color: themeStyles.buttonText.color }]}>Filters</Text>
        </TouchableOpacity>
      </View>

      {/* Locate User Button */}
      <TouchableOpacity
        style={[styles.locateButton, { backgroundColor: colorScheme === 'dark' ? '#1E1E1E' : '#FFFFFF' }]}
        onPress={handleLocateUser}
      >
        <Ionicons 
          name="locate" 
          size={20} 
          color={themeStyles.buttonText.color} 
        />
      </TouchableOpacity>

      {/* Filter Modal */}
      <Modal
        visible={showFilters}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFilters(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colorScheme === 'dark' ? '#1E1E1E' : '#FFFFFF' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: themeStyles.text.color }]}>Filters</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Text style={[styles.modalClose, { color: themeStyles.text.color }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.filterSection}>
              <Text style={[styles.filterLabel, { color: themeStyles.text.color }]}>City:</Text>
              <TextInput
                style={[styles.filterInput, { color: themeStyles.text.color, backgroundColor: colorScheme === 'dark' ? '#333' : '#F5F5F5', borderColor: colorScheme === 'dark' ? '#555' : '#DDD' }]}
                placeholder="City Name..."
                placeholderTextColor={colorScheme === 'dark' ? '#888' : '#999'}
                value={filters.city}
                onChangeText={(text) => setFilters({ ...filters, city: text })}
              />
            </View>

            <View style={styles.filterSection}>
              <Text style={[styles.filterLabel, { color: themeStyles.text.color }]}>Max. Distance:</Text>
              {['5', '10', '20', '30', '> 30'].map((option) => {
                const isSelected = filters.maxDistance === option;
                const borderColor = themeStyles.input.borderColor;
                const selectedBg = themeStyles.button.backgroundColor;
                return (
                  <TouchableOpacity
                    key={option}
                    style={[styles.radioOption, isSelected && styles.radioSelected]}
                    onPress={() => setFilters({ ...filters, maxDistance: isSelected ? null : option })}
                  >
                    <View style={[
                      styles.radioCircle, 
                      { borderColor: borderColor },
                      isSelected && { ...styles.radioCircleSelected, backgroundColor: selectedBg }
                    ]} />
                    <Text style={[styles.radioText, { color: themeStyles.text.color }]}>{option} minutes</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.filterSection}>
              <Text style={[styles.filterLabel, { color: themeStyles.text.color }]}>Cost:</Text>
              <View style={styles.priceRangeContainer}>
                {['£', '££', '£££'].map((price) => {
                  const isSelected = filters.priceRange === price;
                  const borderColor = themeStyles.input.borderColor;
                  const selectedBg = themeStyles.button.backgroundColor;
                  const selectedTextColor = themeStyles.buttonText.color;
                  return (
                    <TouchableOpacity
                      key={price}
                      style={[
                        styles.priceButton, 
                        { borderColor: borderColor },
                        isSelected && { ...styles.priceButtonSelected, backgroundColor: selectedBg }
                      ]}
                      onPress={() => setFilters({ ...filters, priceRange: isSelected ? null : price })}
                    >
                      <Text style={[
                        styles.priceButtonText, 
                        { color: borderColor },
                        isSelected && { ...styles.priceButtonTextSelected, color: selectedTextColor }
                      ]}>
                        {price}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.resetButton, { backgroundColor: colorScheme === 'dark' ? '#333' : '#F5F5F5' }]}
                onPress={handleResetFilters}
              >
                <Text style={[styles.resetButtonText, { color: themeStyles.text.color }]}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.applyButton, { backgroundColor: themeStyles.button.backgroundColor }]}
                onPress={handleApplyFilters}
              >
                <Text style={[styles.applyButtonText, { color: themeStyles.buttonText.color }]}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={themeStyles.text.color} />
          <Text style={[styles.loadingText, { color: themeStyles.text.color }]}>
            Loading nearby restaurants…
          </Text>
        </View>
      )}

      {error && (
        <View style={[styles.errorBanner, { backgroundColor: '#34272F' }]}>
          <Text style={styles.errorBannerText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchBusinesses}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {selectedBusiness && (
        <View style={[styles.previewCard, { backgroundColor: colorScheme === 'dark' ? '#1E1E1E' : '#FFFFFF' }]}>
          <View style={styles.previewContent}>
            <Text style={[styles.previewTitle, { color: themeStyles.text.color }]} numberOfLines={1}>
              {selectedBusiness.name}
            </Text>
            <Text style={[styles.previewMeta, { color: themeStyles.subtitle.color }]} numberOfLines={1}>
              {selectedBusiness.type ?? 'Restaurant'}
              {selectedBusiness.businessInfo?.cuisine?.length
                ? ` • ${selectedBusiness.businessInfo.cuisine.slice(0, 2).join(', ')}`
                : ''}
            </Text>
            <Text style={[styles.previewMeta, { color: themeStyles.subtitle.color }]} numberOfLines={1}>
              {selectedBusiness.location?.town ?? 'Lanarkshire'}
              {selectedBusiness.businessInfo?.priceRange ? ` • ${selectedBusiness.businessInfo.priceRange}` : ''}
            </Text>
          </View>

          <TouchableOpacity 
            style={[styles.detailsButton, { backgroundColor: themeStyles.button.backgroundColor }]} 
            onPress={handleOpenDetails}
          >
            <Text style={[styles.detailsButtonText, { color: themeStyles.buttonText.color }]}>View</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
  searchContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 8 : 8,
    left: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
    zIndex: 1,
  },
  searchInputWrapper: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
  },
  searchInput: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  clearButton: {
    position: 'absolute',
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  locateButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 68 : 68,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  modalClose: {
    fontSize: 24,
    fontWeight: '300',
  },
  filterSection: {
    marginBottom: 24,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  filterInput: {
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    borderWidth: 1,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  radioSelected: {
    opacity: 1,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleSelected: {
    // backgroundColor will be set dynamically
  },
  radioText: {
    fontSize: 16,
  },
  priceRangeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  priceButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
  },
  priceButtonSelected: {
    // backgroundColor will be set dynamically
  },
  priceButtonText: {
    fontSize: 18,
    fontWeight: '600',
    // color will be set dynamically
  },
  priceButtonTextSelected: {
    color: '#FFFFFF',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  resetButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  resetButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    // backgroundColor will be set dynamically
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    // color will be set dynamically
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 60,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '500',
  },
  errorBanner: {
    position: 'absolute',
    top: 32,
    left: 16,
    right: 16,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  errorBannerText: {
    color: '#FFD6DD',
    fontSize: 13,
    flex: 1,
    marginRight: 12,
  },
  retryButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F45B69',
  },
  retryText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  previewCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 32,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  previewContent: {
    flex: 1,
    marginRight: 12,
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  previewMeta: {
    fontSize: 13,
    marginTop: 2,
    // color will be set dynamically
  },
  detailsButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    // backgroundColor will be set dynamically
  },
  detailsButtonText: {
    fontSize: 14,
    fontWeight: '600',
    // color will be set dynamically
  },
  userLocationDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#007AFF',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  userLocationPulse: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#007AFF',
    opacity: 0.3,
  },
});

