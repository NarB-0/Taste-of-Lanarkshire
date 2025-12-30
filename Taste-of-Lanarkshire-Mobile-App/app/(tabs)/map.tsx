import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import MapView, { MapPressEvent, Marker, UrlTile } from 'react-native-maps';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';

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
function calculateDistance(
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

  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [filteredBusinesses, setFilteredBusinesses] = useState<Business[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    city: '',
    maxDistance: null,
    priceRange: null,
  });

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

      setBusinesses(mappedBusinesses);
      setFilteredBusinesses(mappedBusinesses);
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

    // Apply price range filter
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

    setFilteredBusinesses(filtered);
  }, [businesses, filters, searchQuery, userLocation]);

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
    setSelectedBusiness(business);
  }, []);

  const handleMapPress = useCallback((event: MapPressEvent) => {
    if ('action' in event.nativeEvent && event.nativeEvent.action === 'marker-press') {
      return;
    }
    setSelectedBusiness(null);
  }, []);

  const handleOpenDetails = useCallback(() => {
    if (!selectedBusiness) return;

    router.push({
      pathname: '/(tabs)/business/[businessId]',
      params: { businessId: selectedBusiness.id },
    });
  }, [router, selectedBusiness]);

  // OpenStreetMap tile URL template
  // Using CartoDB Positron style for a clean, modern look (using 'a' subdomain)
  // Alternative tile styles available:
  // - Standard OSM: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
  // - Dark style: 'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
  const tileUrlTemplate = 'https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

  return (
    <View style={themeStyles.container}>
      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: colorScheme === 'dark' ? '#1E1E1E' : '#FFFFFF' }]}>
        <TextInput
          style={[styles.searchInput, { color: themeStyles.text.color, backgroundColor: colorScheme === 'dark' ? '#333' : '#F5F5F5' }]}
          placeholder="Search restaurants..."
          placeholderTextColor={colorScheme === 'dark' ? '#888' : '#999'}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowFilters(true)}
        >
          <Text style={styles.filterButtonText}>Filters</Text>
        </TouchableOpacity>
      </View>

      <MapView
        style={styles.map}
        initialRegion={INITIAL_REGION}
        onPress={handleMapPress}
        // Disable default map tiles
        provider={undefined}
      >
        {/* Custom OpenStreetMap tiles for consistent look on iOS and Android */}
        <UrlTile
          urlTemplate={tileUrlTemplate}
          maximumZ={19}
          flipY={false}
        />
        
        {filteredBusinesses.map((business) => {
          const coords = business.location?.coordinates;
          if (!coords) return null;

          return (
            <Marker
              key={business.id}
              coordinate={{ latitude: coords.lat, longitude: coords.lng }}
              pinColor={business.featured ? '#E67E22' : '#007AFF'}
              onPress={() => handleMarkerPress(business)}
            />
          );
        })}
      </MapView>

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
                return (
                  <TouchableOpacity
                    key={option}
                    style={[styles.radioOption, isSelected && styles.radioSelected]}
                    onPress={() => setFilters({ ...filters, maxDistance: isSelected ? null : option })}
                  >
                    <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]} />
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
                  return (
                    <TouchableOpacity
                      key={price}
                      style={[styles.priceButton, isSelected && styles.priceButtonSelected]}
                      onPress={() => setFilters({ ...filters, priceRange: isSelected ? null : price })}
                    >
                      <Text style={[styles.priceButtonText, isSelected && styles.priceButtonTextSelected]}>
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
                style={styles.applyButton}
                onPress={handleApplyFilters}
              >
                <Text style={styles.applyButtonText}>Apply</Text>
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
            <Text style={styles.previewMeta} numberOfLines={1}>
              {selectedBusiness.type ?? 'Restaurant'}
              {selectedBusiness.businessInfo?.cuisine?.length
                ? ` • ${selectedBusiness.businessInfo.cuisine.slice(0, 2).join(', ')}`
                : ''}
            </Text>
            <Text style={styles.previewMeta} numberOfLines={1}>
              {selectedBusiness.location?.town ?? 'Lanarkshire'}
              {selectedBusiness.businessInfo?.priceRange ? ` • ${selectedBusiness.businessInfo.priceRange}` : ''}
            </Text>
          </View>

          <TouchableOpacity style={styles.detailsButton} onPress={handleOpenDetails}>
            <Text style={styles.detailsButtonText}>View</Text>
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity
        accessibilityRole="button"
        style={styles.refreshFab}
        onPress={fetchBusinesses}
        disabled={isLoading}
      >
        <Text style={styles.refreshFabText}>{isLoading ? '…' : '↻'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    padding: 12,
    paddingTop: Platform.OS === 'ios' ? 60 : 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
  },
  filterButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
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
    borderColor: '#007AFF',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleSelected: {
    backgroundColor: '#007AFF',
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
    borderColor: '#007AFF',
    alignItems: 'center',
  },
  priceButtonSelected: {
    backgroundColor: '#007AFF',
  },
  priceButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#007AFF',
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
    backgroundColor: '#007AFF',
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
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
    color: '#888',
    marginTop: 2,
  },
  detailsButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  detailsButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  refreshFab: {
    position: 'absolute',
    right: 20,
    top: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 6,
  },
  refreshFabText: {
    fontSize: 18,
    fontWeight: '700',
  },
});

