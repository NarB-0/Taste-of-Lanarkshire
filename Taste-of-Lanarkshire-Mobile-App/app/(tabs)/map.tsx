import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  useColorScheme,
} from 'react-native';
import MapView, { MapPressEvent, Marker, Region } from 'react-native-maps';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import Ionicons from '@expo/vector-icons/Ionicons';
// @ts-ignore - slider types are provided via React Native community package
import Slider from '@react-native-community/slider';

import { db } from '@/config/firebase';
import { getStyle } from '@/constants/styles';
import {
  BUSINESS_TYPE_OPTIONS,
  type RestaurantFilters,
  useRestaurantFilters,
} from '@/contexts/RestaurantFiltersContext';
import { trackBusinessView } from '@/services/analyticsService';


type Coordinates = {
  lat: number;
  lng: number;
};

type Business = {
  id: string;
  name: string;
  type?: string;
  featured?: boolean;
  promotion?: string;
  promotionExists?: boolean;
  promotionEndDate?: any;
  avgRating?: number;
  image?: string;
  location?: {
    town?: string;
    address?: string;
    coordinates?: Coordinates;
  };
  businessInfo?: {
    cuisine?: string[] | string;
    priceRange?: string;
    description?: string;
  };
  distanceKm?: number;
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
function getCuisineArray(cuisine?: string[] | string): string[] {
  if (Array.isArray(cuisine)) return cuisine;
  if (typeof cuisine === 'string') {
    return cuisine
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
  }
  return [];
}

const INITIAL_REGION: Region = {
  latitude: 55.652,
  longitude: -3.766,
  latitudeDelta: 0.5,
  longitudeDelta: 0.5,
};

export default function MapScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const themeStyles = getStyle(colorScheme);
  const router = useRouter();
  // logic to allow going from mini map to map view
  const { businessId } = useLocalSearchParams<{ businessId?: string | string[] }>();
  const resolvedBusinessId = useMemo(
    () => (Array.isArray(businessId) ? businessId[0] : businessId),
    [businessId],
  );
  const mapRef = useRef<MapView>(null);
  const lastFocusedIdRef = useRef<string | null>(null);

  const [mapRegion, setMapRegion] = useState<Region>(INITIAL_REGION);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [filteredBusinesses, setFilteredBusinesses] = useState<Business[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    location: true,
    venue: true,
    price: true,
    availability: true,
  });
  const toggleSection = (key: keyof typeof expandedSections) =>
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  const { queryText, setQueryText, tags, setTags, filters, setFilters, filtersCount } =
    useRestaurantFilters();
  const [draftFilters, setDraftFilters] = useState<RestaurantFilters>(filters);
  const [draftTags, setDraftTags] = useState<string[]>(tags);
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const skipAutoFitRef = useRef(false);

  const availableCuisines = useMemo(() => {
    if (!businesses.length) return [] as string[];
    const set = new Set<string>();
    businesses.forEach((b) => {
      const values = Array.isArray(b.businessInfo?.cuisine)
        ? b.businessInfo?.cuisine
        : (typeof b.businessInfo?.cuisine === 'string'
          ? (b.businessInfo?.cuisine as string).split(',')
          : []);
      values
        .map((v) => v.trim())
        .filter(Boolean)
        .forEach((v) => set.add(v));
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [businesses]);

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
          const raw = docSnapshot.data() as any;
          const coords = raw.location?.coordinates;

          if (!coords || typeof coords.lat !== 'number' || typeof coords.lng !== 'number') {
            return null;
          }

          const image: string | undefined =
            raw.media?.photos?.[0] ||
            raw.media?.logo ||
            raw.image ||
            undefined;

          const business: Business = {
            ...raw,
            id: docSnapshot.id,
            image,
            location: {
              ...raw.location,
              coordinates: {
                lat: Number(coords.lat),
                lng: Number(coords.lng),
              },
            },
          };

          return business;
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

  useEffect(() => {
    if (!resolvedBusinessId || businesses.length === 0) {
      return;
    }

    if (lastFocusedIdRef.current === resolvedBusinessId) {
      return;
    }

    const target = businesses.find((b) => b.id === resolvedBusinessId);
    const coords = target?.location?.coordinates;
    if (!target || !coords) return;

    lastFocusedIdRef.current = resolvedBusinessId;
    setSelectedBusiness(target);
    if (mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: coords.lat,
          longitude: coords.lng,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        800,
      );
    }
  }, [resolvedBusinessId, businesses]);

  // Debounce search query - only trigger auto-fit after 5 seconds of no typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(queryText);
    }, 5000); // 5 second delay

    return () => clearTimeout(timer);
  }, [queryText]);

  // Apply filters whenever businesses, filters, searchQuery, or userLocation changes
  useEffect(() => {
    let filtered = [...businesses];

    // Apply tag filters (cuisine tags, shared with list view)
    if (tags.length > 0) {
      filtered = filtered.filter((b) => {
        const cuisineValues = b.businessInfo?.cuisine ?? [];
        const cuisineString = Array.isArray(cuisineValues)
          ? cuisineValues.join(' ')
          : String(cuisineValues ?? '');
        const lower = cuisineString.toLowerCase();
        return tags.every((t) => lower.includes(t.toLowerCase()));
      });
    }

    // Apply search query filter
    if (queryText.trim()) {
      const queryLower = queryText.toLowerCase();
      filtered = filtered.filter((b) => {
        const cuisines = getCuisineArray(b.businessInfo?.cuisine);

        return (
          b.name.toLowerCase().includes(queryLower) ||
          (b.location?.town?.toLowerCase() ?? '').includes(queryLower) ||
          cuisines.some((c) => c.toLowerCase().includes(queryLower))
        );
      });
    }

    // Apply area filter (location.town / address)
    if (filters.area.trim()) {
      const areaLower = filters.area.trim().toLowerCase();
      filtered = filtered.filter((b) => {
        const town = b.location?.town?.toLowerCase() ?? '';
        const address = b.location?.address?.toLowerCase() ?? '';
        return town.includes(areaLower) || address.includes(areaLower);
      });
    }

    // Apply business type filter
    if (filters.businessTypes.length > 0) {
      filtered = filtered.filter((b) =>
        b.type ? filters.businessTypes.includes(b.type) : false,
      );
    }

    // Apply has active promotion filter
    if (filters.hasPromo) {
      filtered = filtered.filter((b) => {
        const promoText = typeof b.promotion === 'string' ? b.promotion.trim() : '';
        if (!b.promotionExists || promoText.length === 0) return false;

        const rawEndDate = b.promotionEndDate;
        if (!rawEndDate) return true;

        let endDate: Date | null = null;
        if (rawEndDate instanceof Date) {
          endDate = rawEndDate;
        } else if (typeof rawEndDate?.toDate === 'function') {
          endDate = rawEndDate.toDate();
        } else if (typeof rawEndDate === 'string' || typeof rawEndDate === 'number') {
          const parsed = new Date(rawEndDate);
          endDate = Number.isNaN(parsed.getTime()) ? null : parsed;
        }

        return endDate ? endDate.getTime() >= Date.now() : true;
      });
    }

    // Apply price range filter (shared with list)
    if (filters.priceRange.length > 0) {
      filtered = filtered.filter((b) =>
        b.businessInfo?.priceRange
          ? filters.priceRange.includes(b.businessInfo.priceRange as any)
          : false,
      );
    }

    // Apply "open today" filter
    if (filters.openToday) {
      filtered = filtered.filter((b) => {
        const openingHours = b.businessInfo as any;
        const hours = openingHours?.openingHours as
          | Record<string, { open: string; close: string; closed: boolean }>
          | undefined;
        if (!hours) return false;
        const dayKeys = [
          'sunday',
          'monday',
          'tuesday',
          'wednesday',
          'thursday',
          'friday',
          'saturday',
        ];
        const todayKey = dayKeys[new Date().getDay()];
        const today = hours[todayKey];
        if (!today) return false;
        return !today.closed;
      });
    }

    // Apply distance filter (requires user location), using shared miles-based slider
    let withDistance = filtered;
    if (userLocation) {
      withDistance = filtered.map((b) => {
        const coords = b.location?.coordinates;
        if (!coords) {
          return b;
        }
        const distanceKm = calculateDistance(
          userLocation.lat,
          userLocation.lng,
          coords.lat,
          coords.lng,
        );
        return {
          ...b,
          // attach distance in km for potential future use
          distanceKm,
        } as Business & { distanceKm?: number };
      });
    }

    if (filters.maxDistanceMiles > 0) {
      if (!userLocation) {
        setFilteredBusinesses([]);
        return;
      }
      const maxMiles = filters.maxDistanceMiles;
      withDistance = withDistance.filter((b: any) => {
        if (typeof b.distanceKm !== 'number') return false;
        const miles = b.distanceKm * 0.621371;
        return miles <= maxMiles;
      });
    }

    // Deduplicate filtered results by ID to prevent duplicate markers
    const uniqueFiltered = Array.from(
      new Map(withDistance.map((b) => [b.id, b as Business])).values(),
    );

    setFilteredBusinesses(uniqueFiltered);
  }, [businesses, filters, queryText, tags, userLocation]);

  // Simple client-side clustering so that when *heavily* zoomed out,
  // nearby markers are merged into a single existing pin.
  // At normal / close zoom levels, we show all pins individually
  // to keep behaviour predictable and avoid "jumping".
  const clusters = useMemo(() => {
    if (!filteredBusinesses.length) return [];

    const zoomSpan = mapRegion.longitudeDelta;

    // If we're not very zoomed out, don't cluster at all – just
    // render each business as its own pin for consistency.
    if (zoomSpan <= 0.5) {
      return filteredBusinesses
        .map((business) => {
          const coords = business.location?.coordinates;
          if (!coords) return null;
          return {
            latitude: coords.lat,
            longitude: coords.lng,
            businesses: [business],
          };
        })
        .filter(Boolean) as {
          latitude: number;
          longitude: number;
          businesses: Business[];
        }[];
    }

    // When heavily zoomed out, use a fixed radius to merge
    // pins that would clearly overlap.
    const clusterRadius = 0.12; // rough "town-sized" bucket at regional zoom

    type Cluster = {
      latitude: number;
      longitude: number;
      businesses: Business[];
    };

    const result: Cluster[] = [];

    filteredBusinesses.forEach((business) => {
      const coords = business.location?.coordinates;
      if (!coords) return;

      const { lat, lng } = coords;

      // Try to find an existing cluster that this business fits into
      let targetCluster: Cluster | undefined;
      for (const cluster of result) {
        const latDiff = Math.abs(cluster.latitude - lat);
        const lngDiff = Math.abs(cluster.longitude - lng);
        if (latDiff <= clusterRadius && lngDiff <= clusterRadius) {
          targetCluster = cluster;
          break;
        }
      }

      if (!targetCluster) {
        result.push({
          // Use the FIRST business in the cluster as the representative pin.
          // This keeps the cluster pin anchored on a real business location,
          // instead of a "fake" centroid that jumps around.
          latitude: lat,
          longitude: lng,
          businesses: [business],
        });
      } else {
        // Add to existing cluster (keep original anchor position)
        targetCluster.businesses.push(business);
      }
    });

    return result;
  }, [filteredBusinesses, mapRegion]);

  // Auto-fit map to show filtered businesses at a sensible "district" scale.
  // This runs when filters settle (debounced query) and when filtered count changes.
  useEffect(() => {
    // Skip auto-fit if user manually located themselves
    if (skipAutoFitRef.current) {
      return; // Don't reset here - let handleLocateUser reset it after animation
    }

    // Don't auto-fit if user is actively typing (queryText !== debouncedSearchQuery)
    if (queryText !== debouncedSearchQuery && queryText.trim().length > 0) {
      return; // User is still typing, don't zoom
    }

    if (filteredBusinesses.length === 0 || !mapRef.current) return;

    const coordsList = filteredBusinesses
      .map((business) => business.location?.coordinates)
      .filter(
        (coords): coords is Coordinates =>
          coords !== undefined &&
          typeof coords.lat === 'number' &&
          typeof coords.lng === 'number',
      );

    if (coordsList.length === 0) return;

    // Compute bounding box of all visible businesses
    let minLat = coordsList[0].lat;
    let maxLat = coordsList[0].lat;
    let minLng = coordsList[0].lng;
    let maxLng = coordsList[0].lng;

    coordsList.forEach(({ lat, lng }) => {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    });

    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;

    const spanLat = Math.max(maxLat - minLat, 0.01); // avoid zero span
    const spanLng = Math.max(maxLng - minLng, 0.01);

    const isDefaultView =
      filters.maxDistanceMiles === 0 &&
      filters.minRating === 0 &&
      !filters.openToday &&
      filters.priceRange.length === 0 &&
      filters.businessTypes.length === 0 &&
      !filters.hasPromo &&
      debouncedSearchQuery.trim().length === 0;

    let latitudeDelta: number;
    let longitudeDelta: number;

    if (isDefaultView) {
      // On initial load / after full reset, show ALL pins (UK-wide)
      // without clamping so the user sees the full coverage area.
      latitudeDelta = spanLat * 2.0;
      longitudeDelta = spanLng * 2.0;
    } else {
      // District/neighbourhood zoom: clamp spans so we avoid both
      // building-level zoom and full-region zoom. Biased a bit more
      // toward zooming in for clearer pins.
      const MIN_DELTA = 0.08;
      const MAX_DELTA = 0.3;

      latitudeDelta = Math.min(
        Math.max(spanLat * 1.8, MIN_DELTA),
        MAX_DELTA,
      );
      longitudeDelta = Math.min(
        Math.max(spanLng * 1.8, MIN_DELTA),
        MAX_DELTA,
      );
    }

    mapRef.current.animateToRegion(
      {
        latitude: centerLat,
        longitude: centerLng,
        latitudeDelta,
        longitudeDelta,
      },
      400,
    );
    // Only trigger when debouncedSearchQuery or filters change, not on every filteredBusinesses change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    debouncedSearchQuery,
    filters.maxDistanceMiles,
    filters.openToday,
    filters.priceRange,
    filters.businessTypes,
    filters.hasPromo,
    filters.area,
    filteredBusinesses.length,
  ]);

  const handleOpenFilters = useCallback(() => {
    setDraftFilters(filters);
    setDraftTags(tags);
    setShowFilters(true);
  }, [filters, tags]);

  const handleApplyFilters = useCallback(() => {
    setFilters(() => draftFilters);
    setTags(() => draftTags);
    setShowFilters(false);
  }, [draftFilters, draftTags, setFilters, setTags]);

  const handleResetFilters = useCallback(() => {
    const reset: RestaurantFilters = {
      priceRange: [],
      maxDistanceMiles: 0,
      minRating: 0,
      openToday: false,
      area: '',
      businessTypes: [],
      hasPromo: false,
    };
    setDraftFilters(reset);
    setDraftTags([]);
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

    trackBusinessView(selectedBusiness.id).catch((err) => {
      console.error('Failed to track business view:', err);
    });

    router.push({
      pathname: '/(tabs)/business/[businessId]',
      params: {
        businessId: selectedBusiness.id,
        returnTo: '/(tabs)/map',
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

      // Get last known location (faster than requesting a fresh fix)
      const location = await Location.getLastKnownPositionAsync();
      if (!location) {
        console.log('No last known location available');
        skipAutoFitRef.current = false;
        return;
      }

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

  const previewCuisines = selectedBusiness
  ? getCuisineArray(selectedBusiness.businessInfo?.cuisine)
  : [];

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={themeStyles.container}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={INITIAL_REGION}
          onRegionChangeComplete={(region) => setMapRegion(region)}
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

          {clusters.map((cluster, index) => {
            const { latitude, longitude, businesses: clusterBusinesses } = cluster;
            if (clusterBusinesses.length === 0) return null;

            // Render a single marker for individual businesses
            if (clusterBusinesses.length === 1) {
              const business = clusterBusinesses[0];
              const coords = business.location?.coordinates;
              if (!coords) return null;

              const markerColor = colorScheme === 'dark' ? '#888' : '#666';

              return (
                <Marker
                  key={business.id}
                  coordinate={{ latitude, longitude }}
                  onPress={() => handleMarkerPress(business)}
                  anchor={{ x: 0.5, y: 1 }}
                >
                  <View style={styles.customMarkerContainer}>
                    <View
                      style={[
                        styles.customMarkerCircle,
                        { borderColor: markerColor },
                      ]}
                    >
                      {typeof business.image === 'string' && business.image.length > 0 ? (
                        <Image
                          source={{ uri: business.image as string }}
                          style={styles.customMarkerImage}
                        />
                      ) : (
                        <View
                          style={[
                            styles.customMarkerPlaceholder,
                            { backgroundColor: markerColor },
                          ]}
                        />
                      )}
                    </View>
                    <View
                      style={[
                        styles.customMarkerTriangle,
                        { borderTopColor: markerColor },
                      ]}
                    />
                  </View>
                </Marker>
              );
            }

            // Render a clustered pin using the same icon design.
            // When tapped, zoom in towards the cluster instead of opening details.
            return (
              <Marker
                key={`cluster-${index}`}
                coordinate={{ latitude, longitude }}
                anchor={{ x: 0.5, y: 1 }}
                onPress={() => {
                  // Zoom in towards the cluster when tapped
                  if (mapRef.current) {
                    mapRef.current.animateToRegion(
                      {
                        ...mapRegion,
                        latitude,
                        longitude,
                        latitudeDelta: mapRegion.latitudeDelta / 2,
                        longitudeDelta: mapRegion.longitudeDelta / 2,
                      },
                      300,
                    );
                  }
                }}
              >
                {(() => {
                  const business = clusterBusinesses[0];
                  const markerColor = colorScheme === 'dark' ? '#888' : '#666';

                  return (
                    <View style={styles.customMarkerContainer}>
                      <View
                        style={[
                          styles.customMarkerCircle,
                          { borderColor: markerColor },
                        ]}
                      >
                        {typeof business.image === 'string' && business.image.length > 0 ? (
                          <Image
                            source={{ uri: business.image as string }}
                            style={styles.customMarkerImage}
                          />
                        ) : (
                          <View
                            style={[
                              styles.customMarkerPlaceholder,
                              { backgroundColor: markerColor },
                            ]}
                            onPress={() =>
                              setDraftFilters((prev) => ({
                                ...prev,
                                businessTypes: selected
                                  ? prev.businessTypes.filter((t) => t !== opt.value)
                                  : [...prev.businessTypes, opt.value],
                              }))
                            }
                          >
                            <Text
                              style={[
                                styles.tagChipText,
                                selected && styles.tagChipTextSelected,
                              ]}
                            >
                              {opt.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                  <View style={styles.filterSection}>
                    <Text style={[styles.filterLabel, { color: themeStyles.text.color }]}>Cuisine Type</Text>
                    <View style={styles.tagsWrap}>
                      {availableCuisines.length === 0 && (
                        <Text style={{ color: themeStyles.subtitle.color }}>No cuisines available</Text>
                      )}
                      {availableCuisines.map((cuisine) => {
                        const selected = draftTags.includes(cuisine);
                        return (
                          <TouchableOpacity
                            key={cuisine}
                            style={[
                              styles.tagChip,
                              selected && styles.tagChipSelected,
                            ]}
                            onPress={() =>
                              setDraftTags((prev) =>
                                prev.includes(cuisine)
                                  ? prev.filter((t) => t !== cuisine)
                                  : [...prev, cuisine],
                              )
                            }
                          >
                            <Text
                              style={[
                                styles.tagChipText,
                                selected && styles.tagChipTextSelected,
                              ]}
                            >
                              {cuisine}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* Price & quality */}
            <View style={styles.accordionBlock}>
              <TouchableOpacity
                style={styles.accordionHeader}
                onPress={() => toggleSection('price')}
                activeOpacity={0.7}
              >
                <Text style={[styles.accordionTitle, { color: themeStyles.text.color }]}>Price & quality</Text>
                <Ionicons
                  name={expandedSections.price ? 'chevron-down' : 'chevron-forward'}
                  size={20}
                  color={themeStyles.subtitle.color}
                />
              </TouchableOpacity>
              {expandedSections.price && (
                <View style={styles.accordionContent}>
                  <View style={styles.filterSection}>
                    <Text style={[styles.filterLabel, { color: themeStyles.text.color }]}>Cost</Text>
                    <View style={styles.priceRangeContainer}>
                      {['£', '££', '£££'].map((price) => {
                        const isSelected = draftFilters.priceRange.includes(price as any);
                        const borderColor = themeStyles.input.borderColor;
                        const selectedBg = themeStyles.button.backgroundColor;
                        const selectedTextColor = themeStyles.buttonText.color;
                        return (
                          <TouchableOpacity
                            key={price}
                            style={[
                              styles.priceButton,
                              { borderColor },
                              isSelected && { ...styles.priceButtonSelected, backgroundColor: selectedBg },
                            ]}
                            onPress={() =>
                              setDraftFilters((prev) => ({
                                ...prev,
                                priceRange: isSelected
                                  ? prev.priceRange.filter((value) => value !== price)
                                  : [...prev.priceRange, price as any],
                              }))
                            }
                          >
                            <Text
                              style={[
                                styles.priceButtonText,
                                { color: borderColor },
                                isSelected && {
                                  ...styles.priceButtonTextSelected,
                                  color: selectedTextColor,
                                },
                              ]}
                            >
                              {price}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* Availability */}
            <View style={styles.accordionBlock}>
              <TouchableOpacity
                style={styles.accordionHeader}
                onPress={() => toggleSection('availability')}
                activeOpacity={0.7}
              >
                <Text style={[styles.accordionTitle, { color: themeStyles.text.color }]}>Availability</Text>
                <Ionicons
                  name={expandedSections.availability ? 'chevron-down' : 'chevron-forward'}
                  size={20}
                  color={themeStyles.subtitle.color}
                />
              </TouchableOpacity>
              {expandedSections.availability && (
                <View style={styles.accordionContent}>
                  <View style={styles.filterSection}>
                    <TouchableOpacity
                      style={styles.checkboxRow}
                        onPress={() =>
                          setDraftFilters((prev) => ({ ...prev, openToday: !prev.openToday }))
                        }
                    >
                      <Ionicons
                        name={draftFilters.openToday ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={themeStyles.text.color}
                      />
                      <Text style={[styles.checkboxLabel, { color: themeStyles.text.color }]}>
                        Open today
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.filterSection}>
                    <TouchableOpacity
                      style={styles.checkboxRow}
                        onPress={() =>
                          setDraftFilters((prev) => ({ ...prev, hasPromo: !prev.hasPromo }))
                        }
                    >
                      <Ionicons
                        name={draftFilters.hasPromo ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={themeStyles.text.color}
                      />
                      <Text style={[styles.checkboxLabel, { color: themeStyles.text.color }]}>
                        Has active promotion
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
            </ScrollView>

        {/* Floating Search Bar - tap outside to dismiss keyboard */}
        <View style={styles.searchContainer} pointerEvents="box-none">
          <View style={styles.searchInputWrapper}>
            <TextInput
              style={[styles.searchInput, {
                color: themeStyles.text.color,
                backgroundColor: colorScheme === 'dark' ? '#333' : '#FFFFFF',
                paddingRight: queryText ? 40 : 12,
              }]}
              placeholder="Search restaurants..."
              placeholderTextColor={colorScheme === 'dark' ? '#888' : '#999'}
              value={queryText}
              onChangeText={setQueryText}
              returnKeyType="search"
              blurOnSubmit={true}
              onSubmitEditing={() => Keyboard.dismiss()}
            />
            {queryText.length > 0 && (
              <TouchableOpacity
                style={styles.clearButton}
                onPress={() => {
                  setQueryText('');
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
              handleOpenFilters();
            }}
          >
            <Text style={[styles.filterButtonText, { color: themeStyles.buttonText.color }]}>
              {`Filters${filtersCount > 0 ? ` (${filtersCount})` : ''}`}
            </Text>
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
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
              <View style={[styles.modalContent, { backgroundColor: colorScheme === 'dark' ? '#1E1E1E' : '#FFFFFF' }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: themeStyles.text.color }]}>Filters</Text>
                  <TouchableOpacity onPress={() => setShowFilters(false)}>
                    <Text style={[styles.modalClose, { color: themeStyles.text.color }]}>✕</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView
                  style={styles.modalScroll}
                  contentContainerStyle={styles.modalScrollContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {/* Location */}
                  <View style={styles.accordionBlock}>
                    <TouchableOpacity
                      style={styles.accordionHeader}
                      onPress={() => toggleSection('location')}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.accordionTitle, { color: themeStyles.text.color }]}>Location</Text>
                      <Ionicons
                        name={expandedSections.location ? 'chevron-down' : 'chevron-forward'}
                        size={20}
                        color={themeStyles.subtitle.color}
                      />
                    </TouchableOpacity>
                    {expandedSections.location && (
                      <View style={styles.accordionContent}>
                        <View style={styles.filterSection}>
                          <Text style={[styles.filterLabel, { color: themeStyles.text.color }]}>Area</Text>
                          <TextInput
                            style={[
                              styles.filterInput,
                              {
                                color: themeStyles.text.color,
                                backgroundColor: colorScheme === 'dark' ? '#333' : '#F5F5F5',
                                borderColor: colorScheme === 'dark' ? '#555' : '#DDD',
                              },
                            ]}
                            placeholder="e.g. Hamilton, Lanark..."
                            placeholderTextColor={colorScheme === 'dark' ? '#888' : '#999'}
                            value={draftFilters.area}
                            onChangeText={(text) =>
                              setDraftFilters((prev) => ({ ...prev, area: text }))
                            }
                          />
                        </View>
                        <View style={styles.filterSection}>
                          <Text style={[styles.filterLabel, { color: themeStyles.text.color }]}>Max distance</Text>
                          <Text style={{ color: themeStyles.subtitle.color, marginBottom: 8 }}>
                            {draftFilters.maxDistanceMiles > 0
                              ? `${draftFilters.maxDistanceMiles} miles`
                              : 'Any distance'}
                          </Text>
                          <Slider
                            minimumValue={0}
                            maximumValue={50}
                            step={1}
                            value={draftFilters.maxDistanceMiles}
                            onValueChange={(value: number) =>
                              setDraftFilters((prev) => ({ ...prev, maxDistanceMiles: value }))
                            }
                            minimumTrackTintColor={colorScheme === 'dark' ? '#FFFFFF' : '#2F2F2F'}
                            maximumTrackTintColor={colorScheme === 'dark' ? '#555' : '#CCC'}
                            thumbTintColor={colorScheme === 'dark' ? '#FFFFFF' : '#2F2F2F'}
                          />
                        </View>
                      </View>
                    )}
                  </View>

                  {/* Venue & cuisine */}
                  <View style={styles.accordionBlock}>
                    <TouchableOpacity
                      style={styles.accordionHeader}
                      onPress={() => toggleSection('venue')}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.accordionTitle, { color: themeStyles.text.color }]}>Venue & cuisine</Text>
                      <Ionicons
                        name={expandedSections.venue ? 'chevron-down' : 'chevron-forward'}
                        size={20}
                        color={themeStyles.subtitle.color}
                      />
                    </TouchableOpacity>
                    {expandedSections.venue && (
                      <View style={styles.accordionContent}>
                        <View style={styles.filterSection}>
                          <Text style={[styles.filterLabel, { color: themeStyles.text.color }]}>Business type</Text>
                          <View style={styles.tagsWrap}>
                            {BUSINESS_TYPE_OPTIONS.map((opt) => {
                              const selected = draftFilters.businessTypes.includes(opt.value);
                              return (
                                <TouchableOpacity
                                  key={opt.value}
                                  style={[
                                    styles.tagChip,
                                    selected && styles.tagChipSelected,
                                  ]}
                                  onPress={() =>
                                    setDraftFilters((prev) => ({
                                      ...prev,
                                      businessTypes: selected
                                        ? prev.businessTypes.filter((t) => t !== opt.value)
                                        : [...prev.businessTypes, opt.value],
                                    }))
                                  }
                                >
                                  <Text
                                    style={[
                                      styles.tagChipText,
                                      selected && styles.tagChipTextSelected,
                                    ]}
                                  >
                                    {opt.label}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </View>
                        <View style={styles.filterSection}>
                          <Text style={[styles.filterLabel, { color: themeStyles.text.color }]}>Cuisine Type</Text>
                          <View style={styles.tagsWrap}>
                            {availableCuisines.length === 0 && (
                              <Text style={{ color: themeStyles.subtitle.color }}>No cuisines available</Text>
                            )}
                            {availableCuisines.map((cuisine) => {
                              const selected = draftTags.includes(cuisine);
                              return (
                                <TouchableOpacity
                                  key={cuisine}
                                  style={[
                                    styles.tagChip,
                                    selected && styles.tagChipSelected,
                                  ]}
                                  onPress={() =>
                                    setDraftTags((prev) =>
                                      prev.includes(cuisine)
                                        ? prev.filter((t) => t !== cuisine)
                                        : [...prev, cuisine],
                                    )
                                  }
                                >
                                  <Text
                                    style={[
                                      styles.tagChipText,
                                      selected && styles.tagChipTextSelected,
                                    ]}
                                  >
                                    {cuisine}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </View>
                      </View>
                    )}
                  </View>

                  {/* Price & quality */}
                  <View style={styles.accordionBlock}>
                    <TouchableOpacity
                      style={styles.accordionHeader}
                      onPress={() => toggleSection('price')}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.accordionTitle, { color: themeStyles.text.color }]}>Price & quality</Text>
                      <Ionicons
                        name={expandedSections.price ? 'chevron-down' : 'chevron-forward'}
                        size={20}
                        color={themeStyles.subtitle.color}
                      />
                    </TouchableOpacity>
                    {expandedSections.price && (
                      <View style={styles.accordionContent}>
                        <View style={styles.filterSection}>
                          <Text style={[styles.filterLabel, { color: themeStyles.text.color }]}>Cost</Text>
                          <View style={styles.priceRangeContainer}>
                            {['£', '££', '£££'].map((price) => {
                              const isSelected = draftFilters.priceRange.includes(price as any);
                              const borderColor = themeStyles.input.borderColor;
                              const selectedBg = themeStyles.button.backgroundColor;
                              const selectedTextColor = themeStyles.buttonText.color;
                              return (
                                <TouchableOpacity
                                  key={price}
                                  style={[
                                    styles.priceButton,
                                    { borderColor },
                                    isSelected && { ...styles.priceButtonSelected, backgroundColor: selectedBg },
                                  ]}
                                  onPress={() =>
                                    setDraftFilters((prev) => ({
                                      ...prev,
                                      priceRange: isSelected
                                        ? prev.priceRange.filter((value) => value !== price)
                                        : [...prev.priceRange, price as any],
                                    }))
                                  }
                                >
                                  <Text
                                    style={[
                                      styles.priceButtonText,
                                      { color: borderColor },
                                      isSelected && {
                                        ...styles.priceButtonTextSelected,
                                        color: selectedTextColor,
                                      },
                                    ]}
                                  >
                                    {price}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </View>
                        <View style={styles.filterSection}>
                          <Text style={[styles.filterLabel, { color: themeStyles.text.color }]}>Minimum rating</Text>
                          <Text style={{ color: themeStyles.subtitle.color, marginBottom: 8 }}>
                            {draftFilters.minRating > 0
                              ? `At least ${draftFilters.minRating.toFixed(1)} ★`
                              : 'Any rating'}
                          </Text>
                          <Slider
                            minimumValue={0}
                            maximumValue={5}
                            step={0.5}
                            value={draftFilters.minRating}
                            onValueChange={(value: number) =>
                              setDraftFilters((prev) => ({ ...prev, minRating: value }))
                            }
                            minimumTrackTintColor={colorScheme === 'dark' ? '#FFFFFF' : '#2F2F2F'}
                            maximumTrackTintColor={colorScheme === 'dark' ? '#555' : '#CCC'}
                            thumbTintColor={colorScheme === 'dark' ? '#FFFFFF' : '#2F2F2F'}
                          />
                        </View>
                      </View>
                    )}
                  </View>

                  {/* Availability */}
                  <View style={styles.accordionBlock}>
                    <TouchableOpacity
                      style={styles.accordionHeader}
                      onPress={() => toggleSection('availability')}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.accordionTitle, { color: themeStyles.text.color }]}>Availability</Text>
                      <Ionicons
                        name={expandedSections.availability ? 'chevron-down' : 'chevron-forward'}
                        size={20}
                        color={themeStyles.subtitle.color}
                      />
                    </TouchableOpacity>
                    {expandedSections.availability && (
                      <View style={styles.accordionContent}>
                        <View style={styles.filterSection}>
                          <TouchableOpacity
                            style={styles.checkboxRow}
                            onPress={() =>
                              setDraftFilters((prev) => ({ ...prev, openToday: !prev.openToday }))
                            }
                          >
                            <Ionicons
                              name={draftFilters.openToday ? 'checkbox' : 'square-outline'}
                              size={20}
                              color={themeStyles.text.color}
                            />
                            <Text style={[styles.checkboxLabel, { color: themeStyles.text.color }]}>
                              Open today
                            </Text>
                          </TouchableOpacity>
                        </View>
                        <View style={styles.filterSection}>
                          <TouchableOpacity
                            style={styles.checkboxRow}
                            onPress={() =>
                              setDraftFilters((prev) => ({ ...prev, hasPromo: !prev.hasPromo }))
                            }
                          >
                            <Ionicons
                              name={draftFilters.hasPromo ? 'checkbox' : 'square-outline'}
                              size={20}
                              color={themeStyles.text.color}
                            />
                            <Text style={[styles.checkboxLabel, { color: themeStyles.text.color }]}>
                              Has promo
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                </ScrollView>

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
            </TouchableWithoutFeedback>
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
                {(selectedBusiness.type ?? 'Restaurant').replace(/_/g, ' ').replace(/(^|\s)\S/g, (c: string) => c.toUpperCase())}
                {previewCuisines.length
                  ? ` • ${previewCuisines.slice(0, 2).join(', ')}`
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
    </TouchableWithoutFeedback>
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
    height: '85%',
    maxHeight: '85%',
  },
  modalScroll: {
    flex: 1,
  },
  modalScrollContent: {
    paddingBottom: 40,
  },
  accordionBlock: {
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.08)',
  },
  accordionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingRight: 4,
  },
  accordionTitle: {
    fontSize: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  accordionContent: {
    paddingBottom: 8,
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
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  tagChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#777',
    backgroundColor: '#FFFFFF',
  },
  tagChipSelected: {
    backgroundColor: '#2F2F2F',
    borderColor: '#2F2F2F',
  },
  tagChipText: {
    fontSize: 12,
    color: '#111',
  },
  tagChipTextSelected: {
    color: '#FFFFFF',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  customMarkerContainer: {
    alignItems: 'center',
  },
  customMarkerCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  customMarkerImage: {
    width: '100%',
    height: '100%',
  },
  customMarkerPlaceholder: {
    width: '100%',
    height: '100%',
  },
  customMarkerTriangle: {
    width: 0,
    height: 0,
    marginTop: -2,
    borderTopWidth: 9,
    borderTopColor: '#FF0000', // overridden dynamically
    borderLeftWidth: 7,
    borderLeftColor: 'transparent',
    borderRightWidth: 7,
    borderRightColor: 'transparent',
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

