import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import MapView, { MapPressEvent, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useRouter } from 'expo-router';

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
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const provider = useMemo(() => {
    if (Platform.OS === 'android') {
      return PROVIDER_GOOGLE;
    }
    return undefined;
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

  return (
    <View style={themeStyles.container}>
      <MapView
        style={styles.map}
        provider={provider}
        initialRegion={INITIAL_REGION}
        onPress={handleMapPress}
      >
        {businesses.map((business) => {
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

