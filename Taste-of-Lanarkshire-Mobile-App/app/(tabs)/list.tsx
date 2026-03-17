import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  FlatList,
  useColorScheme,
  ActivityIndicator,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  Modal,
  StyleSheet,
  Keyboard,
} from 'react-native';
import { getStyle } from '@/constants/styles';
import RestaurantCard, { Restaurant } from '@/components/RestaurantCard';
import SearchBar from '@/components/SearchBar';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import Ionicons from '@expo/vector-icons/Ionicons';
import Slider from '@react-native-community/slider';
import { trackBusinessView } from '@/services/analyticsService';

// Firestore imports
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { BUSINESS_TYPE_OPTIONS, type RestaurantFilters, useRestaurantFilters } from '@/contexts/RestaurantFiltersContext';

export default function TabTwoScreen() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const localStyles = getLocalStyles(scheme);

  const [restaurants, setRestaurants] = useState<Restaurant[] | null>(null);
  const [loadingVisible, setLoadingVisible] = useState(false);
  const {
    queryText,
    setQueryText,
    tags,
    setTags,
    filters,
    setFilters,
    filtersCount,
  } = useRestaurantFilters();
  const router = useRouter();
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [draftFilters, setDraftFilters] = useState(filters);
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [expandedSections, setExpandedSections] = useState({
    location: true,
    venue: true,
    price: true,
    availability: true,
  });
  const toggleSection = (key: keyof typeof expandedSections) =>
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const calculateDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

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

  // Local mock fallback (used if Firestore read fails)
  useEffect(() => {
    let mounted = true;
    const mockRestaurants: Restaurant[] = [
      {
        id: '1',
        name: 'Bingsu',
        cuisine: 'Dessert',
        image: 'https://images.unsplash.com/photo-1543779509-0f16e3f22d8c?w=800&h=800&fit=crop&q=60',
      },
      {
        id: '2',
        name: 'Station Kitchen',
        cuisine: 'Asian, Chinese',
        image: 'https://images.unsplash.com/photo-1604908177522-4f3b8a5a7f2a?w=800&h=800&fit=crop&q=60',
      },
      {
        id: '3',
        name: 'Restaurant Name',
        cuisine: 'Modern',
        image: 'https://images.unsplash.com/photo-1551782450-a2132b4ba21d?w=800&h=800&fit=crop&q=60',
      },
    ];

    const fetchBusinesses = async () => {
      const spinnerTimer = setTimeout(() => setLoadingVisible(true), 200);
      try {
        // Query approved businesses from Firestore (emulator or real)
        const q = query(collection(db, 'businesses'), where('status', '==', 'approved'));
        const snapshot = await getDocs(q);
        const items: Restaurant[] = snapshot.docs.map(doc => {
          const data = doc.data() as any;
          return {
            id: doc.id,
            name: data.name || data.businessInfo?.name || 'Unnamed',
            type: data.type || undefined,
            cuisine: data.businessInfo?.cuisine || data.cuisine || undefined,
            priceRange: data.businessInfo?.priceRange || data.priceRange || undefined,
            avgRating: typeof data.avgRating === 'number' ? data.avgRating : undefined,
            reviewCount: typeof data.reviewCount === 'number' ? data.reviewCount : undefined,
            image: data.media?.photos?.[0] || data.media?.logo || data.image || undefined,
            location: data.location || undefined,
            openingHours: data.businessInfo?.openingHours || undefined,
            promotion: typeof data.promotion === 'string' ? data.promotion : undefined,
            promotionExists: data.promotionExists === true,
            promotionEndDate: data.promotionEndDate ?? undefined,
            featured: data.featured === true,
          };
        });

        if (mounted) {
          setRestaurants(items.length ? items : mockRestaurants);
        }
      } catch (error) {
        // fallback to local mock data if Firestore fetch fails
        if (mounted) setRestaurants(mockRestaurants);
        console.warn('Failed to fetch businesses from Firestore', error);
      } finally {
        clearTimeout(spinnerTimer);
        if (mounted) {
          setLoadingVisible(false);
        }
      }
    };

    fetchBusinesses();
    return () => { mounted = false; };
  }, []);

  const availableCuisines = useMemo(() => {
    if (!restaurants) return [] as string[];
    const set = new Set<string>();
    restaurants.forEach((r) => {
      const values = Array.isArray(r.cuisine)
        ? r.cuisine
        : (typeof r.cuisine === 'string' ? r.cuisine.split(',') : []);
      values.map((v) => v.trim()).filter(Boolean).forEach((v) => set.add(v));
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [restaurants]);

  const isOpenToday = (openingHours?: Record<string, { open: string; close: string; closed: boolean }>) => {
    if (!openingHours) return false;
    const dayKeys = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const todayKey = dayKeys[new Date().getDay()];
    const today = openingHours[todayKey];
    if (!today) return false;
    return !today.closed;
  };

  const filtered = useMemo(() => {
    if (!restaurants) return [];
    // Start with all restaurants
    let results = restaurants;

    // If tags exist, narrow results to those matching ALL selected tags
    if (tags.length > 0) {
      results = results.filter(r => {
        const cuisineField = Array.isArray(r.cuisine) ? r.cuisine.join(' ') : (r.cuisine ?? '');
        const lower = cuisineField.toString().toLowerCase();
        return tags.every(t => lower.includes(t.toLowerCase()));
      });
    }

    // If there is a text query, further filter the (possibly tag-filtered) results
    const q = queryText.trim().toLowerCase();
    const finalResults = q ? results.filter(r => {
      const nameMatch = r.name?.toLowerCase().includes(q);
      const cuisineField = Array.isArray(r.cuisine) ? r.cuisine.join(' ') : (r.cuisine ?? '');
      const cuisineMatch = cuisineField.toString().toLowerCase().includes(q);
      return nameMatch || cuisineMatch;
    }) : results;

    let filteredResults = finalResults;

    if (filters.area.trim()) {
      const areaLower = filters.area.trim().toLowerCase();
      filteredResults = filteredResults.filter((r) => {
        const town = r.location?.town?.toLowerCase() ?? '';
        const address = r.location?.address?.toLowerCase() ?? '';
        return town.includes(areaLower) || address.includes(areaLower);
      });
    }

    if (filters.businessTypes.length > 0) {
      filteredResults = filteredResults.filter((r) =>
        r.type ? filters.businessTypes.includes(r.type) : false
      );
    }

    if (filters.hasPromo) {
      filteredResults = filteredResults.filter((r) => {
        const promoText = typeof r.promotion === 'string' ? r.promotion.trim() : '';
        if (!r.promotionExists || promoText.length === 0) return false;

        const rawEndDate = (r as any).promotionEndDate;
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

    if (filters.priceRange.length > 0) {
      filteredResults = filteredResults.filter((r) =>
        r.priceRange ? filters.priceRange.includes(r.priceRange as '£' | '££' | '£££') : false
      );
    }

    if (filters.openToday) {
      filteredResults = filteredResults.filter((r) => isOpenToday(r.openingHours));
    }

    const withDistance = filteredResults.map(r => {
      const coords = r.location?.coordinates;
      if (userLocation && coords && typeof coords.lat === 'number' && typeof coords.lng === 'number') {
        return {
          ...r,
          distanceKm: calculateDistanceKm(userLocation.lat, userLocation.lng, coords.lat, coords.lng),
        };
      }
      return { ...r, distanceKm: null };
    });

    if (filters.maxDistanceMiles > 0) {
      if (!userLocation) return [];
      return withDistance.filter((r) =>
        typeof r.distanceKm === 'number' && r.distanceKm * 0.621371 <= filters.maxDistanceMiles
      );
    }

    return withDistance;
  }, [restaurants, queryText, tags, userLocation, filters]);

  const handleOpenFilters = () => {
    setDraftFilters(filters);
    setDraftTags(tags);
    setShowFilters(true);
  };

  const handleApplyFilters = () => {
    setFilters(() => draftFilters);
    setTags(() => draftTags);
    setShowFilters(false);
  };

  const handleResetFilters = () => {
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
  };

  if (loadingVisible) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={scheme === 'dark' ? '#fff' : '#000'} />
      </View>
    );
  }

  if (!restaurants || restaurants.length === 0) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: scheme === 'dark' ? '#fff' : '#000' }}>No restaurants found</Text>
      </View>
    );
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={styles.container}>

        <View style={localStyles.titleRow}>
          <Text style={localStyles.titleText}>Explore Businesses</Text>
          <TouchableOpacity
            testID="filters-button"
            style={localStyles.filtersButton}
            onPress={handleOpenFilters}
            accessibilityLabel="Open filters"
          >
            <Ionicons name="filter" size={16} color={scheme === 'dark' ? '#fff' : '#111'} />
            <Text style={localStyles.filtersButtonText}>
              {`Filters${filtersCount > 0 ? ` (${filtersCount})` : ''}`}
            </Text>
          </TouchableOpacity>
        </View>

        <SearchBar
          value={queryText}
          onChange={setQueryText}
          onSubmit={() => { }}
          placeholder="Search..."
          hasTags={tags.length > 0}
          onClearAll={() => { setTags(() => []); setQueryText(''); }}
          containerStyle={localStyles.searchBarContainer}
          inputWrapStyle={localStyles.searchBarWrap}
          inputStyle={localStyles.searchBarInput}
        />

        {/* Selected chips shown below the search bar, horizontally scrollable */}
        {tags.length > 0 && (
          // add bottom padding on the chips container so there's space below chips
          <View style={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 0 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingRight: 12, paddingBottom: 6 }}
            >
              {tags.map(t => {
                const dark = scheme === 'dark';
                const chipBg = dark ? '#2f2f2f' : '#f0f0f0';
                const chipBorder = dark ? '#555' : '#ccc';
                const chipTextColor = dark ? '#fff' : '#111';
                return (
                  <View key={`chip-${t}`} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8, marginBottom: 6 }}>
                    <View style={{ backgroundColor: chipBg, borderWidth: 1, borderColor: chipBorder, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ color: chipTextColor, marginRight: 8 }}>{t}</Text>
                      <TouchableOpacity onPress={() => setTags(prev => prev.filter(x => x !== t))} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityLabel={`Remove ${t}`}>
                        <Image source={require('../../assets/images/close.png')} style={{ width: 8, height: 8, tintColor: chipTextColor }} />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={localStyles.filterSection}>
                    <Text style={localStyles.filterLabel}>Cuisine Type</Text>
                    <View style={localStyles.tagsWrap}>
                      {availableCuisines.length === 0 && (
                        <Text style={localStyles.filterValue}>No cuisines available</Text>
                      )}
                      {availableCuisines.map((c) => {
                        const selected = draftTags.includes(c);
                        return (
                          <TouchableOpacity
                            key={c}
                            testID={`cuisine-chip-${c}`}
                            style={[localStyles.tagChip, selected && localStyles.tagChipSelected]}
                            onPress={() =>
                              setDraftTags((prev) =>
                                prev.includes(c)
                                  ? prev.filter((t) => t !== c)
                                  : [...prev, c]
                              )
                            }
                          >
                            <Text style={[localStyles.tagChipText, selected && localStyles.tagChipTextSelected]}>
                              {c}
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
            <View style={localStyles.accordionBlock}>
              <TouchableOpacity
                style={localStyles.accordionHeader}
                onPress={() => toggleSection('price')}
                activeOpacity={0.7}
              >
                <Text style={localStyles.accordionTitle}>Price & quality</Text>
                <Ionicons
                  name={expandedSections.price ? 'chevron-down' : 'chevron-forward'}
                  size={20}
                  color={scheme === 'dark' ? '#ccc' : '#666'}
                />
              </TouchableOpacity>
              {expandedSections.price && (
                <View style={localStyles.accordionContent}>
                  <View style={localStyles.filterSection}>
                    <Text style={localStyles.filterLabel}>Cost</Text>
                    <View style={localStyles.priceRangeContainer}>
                      {(['£', '££', '£££'] as const).map((price) => {
                        const isSelected = draftFilters.priceRange.includes(price);
                        return (
                          <TouchableOpacity
                            key={price}
                            testID={`price-range-${price}`}
                            style={[
                              localStyles.priceButton,
                              isSelected && localStyles.priceButtonSelected,
                            ]}
                            onPress={() =>
                              setDraftFilters((prev) => ({
                                ...prev,
                                priceRange: isSelected
                                  ? prev.priceRange.filter((value) => value !== price)
                                  : [...prev.priceRange, price],
                              }))
                            }
                          >
                            <Text style={[
                              localStyles.priceButtonText,
                              isSelected && localStyles.priceButtonTextSelected,
                            ]}>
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
            <View style={localStyles.accordionBlock}>
              <TouchableOpacity
                style={localStyles.accordionHeader}
                onPress={() => toggleSection('availability')}
                activeOpacity={0.7}
              >
                <Text style={localStyles.accordionTitle}>Availability</Text>
                <Ionicons
                  name={expandedSections.availability ? 'chevron-down' : 'chevron-forward'}
                  size={20}
                  color={scheme === 'dark' ? '#ccc' : '#666'}
                />
              </TouchableOpacity>
              {expandedSections.availability && (
                <View style={localStyles.accordionContent}>
                  <View style={localStyles.filterSection}>
                    <TouchableOpacity
                      testID="filters-open-today"
                      style={localStyles.checkboxRow}
                      onPress={() =>
                        setDraftFilters((prev) => ({ ...prev, openToday: !prev.openToday }))
                      }
                    >
                      <Ionicons
                        name={draftFilters.openToday ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={scheme === 'dark' ? '#fff' : '#111'}
                      />
                      <Text style={localStyles.checkboxLabel}>Open today</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={localStyles.filterSection}>
                    <TouchableOpacity
                      testID="filters-has-promo"
                      style={localStyles.checkboxRow}
                      onPress={() =>
                        setDraftFilters((prev) => ({ ...prev, hasPromo: !prev.hasPromo }))
                      }
                    >
                      <Ionicons
                        name={draftFilters.hasPromo ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={scheme === 'dark' ? '#fff' : '#111'}
                      />
                      <Text style={localStyles.checkboxLabel}>Has active promotion</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
            </ScrollView>
          </View>
        )}

        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <RestaurantCard
              restaurant={item}
              onPress={() => {
                trackBusinessView(item.id).catch((err) => {
                  console.error('Failed to track business view:', err);
                });

                router.push({
                  pathname: '/(tabs)/business/[businessId]',
                  params: {
                    businessId: item.id,
                    returnTo: '/(tabs)/list',
                  },
                });
              }}
              onTagPress={(tag) => {
                // add tag to selected tags (avoid duplicates); keep the typed query so
                // users can search within the tag-filtered results
                setTags(prev => prev.includes(tag) ? prev : [...prev, tag]);
              }}
            />
          )}
          contentContainerStyle={{ paddingVertical: 8, paddingBottom: tags.length > 0 ? 48 : 8 }}
          keyboardDismissMode="on-drag"
        />

        <Modal
          visible={showFilters}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowFilters(false)}
        >
          <View style={localStyles.modalOverlay}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
              <View style={localStyles.modalContent}>
                <View style={localStyles.modalHeader}>
                  <Text style={localStyles.modalTitle}>Filters</Text>
                  <TouchableOpacity onPress={() => setShowFilters(false)}>
                    <Text style={localStyles.modalClose}>✕</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView
                  style={localStyles.modalScroll}
                  contentContainerStyle={localStyles.modalScrollContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {/* Location */}
                  <View style={localStyles.accordionBlock}>
                    <TouchableOpacity
                      style={localStyles.accordionHeader}
                      onPress={() => toggleSection('location')}
                      activeOpacity={0.7}
                    >
                      <Text style={localStyles.accordionTitle}>Location</Text>
                      <Ionicons
                        name={expandedSections.location ? 'chevron-down' : 'chevron-forward'}
                        size={20}
                        color={scheme === 'dark' ? '#ccc' : '#666'}
                      />
                    </TouchableOpacity>
                    {expandedSections.location && (
                      <View style={localStyles.accordionContent}>
                        <View style={localStyles.filterSection}>
                          <Text style={localStyles.filterLabel}>Area</Text>
                          <TextInput
                            style={localStyles.filterInput}
                            placeholder="e.g. Hamilton, Lanark..."
                            placeholderTextColor={scheme === 'dark' ? '#888' : '#999'}
                            value={draftFilters.area}
                            onChangeText={(text) => setDraftFilters((prev) => ({ ...prev, area: text }))}
                          />
                        </View>
                        <View style={localStyles.filterSection}>
                          <Text style={localStyles.filterLabel}>Max distance</Text>
                          <Text style={localStyles.filterValue}>
                            {draftFilters.maxDistanceMiles > 0 ? `${draftFilters.maxDistanceMiles} miles` : 'Any distance'}
                          </Text>
                          <Slider
                            testID="max-distance-slider"
                            minimumValue={0}
                            maximumValue={50}
                            step={1}
                            value={draftFilters.maxDistanceMiles}
                            onValueChange={(value) =>
                              setDraftFilters((prev) => ({ ...prev, maxDistanceMiles: value }))
                            }
                            minimumTrackTintColor={scheme === 'dark' ? '#FFFFFF' : '#2F2F2F'}
                            maximumTrackTintColor={scheme === 'dark' ? '#555' : '#CCC'}
                            thumbTintColor={scheme === 'dark' ? '#FFFFFF' : '#2F2F2F'}
                          />
                        </View>
                      </View>
                    )}
                  </View>

                  {/* Venue & cuisine */}
                  <View style={localStyles.accordionBlock}>
                    <TouchableOpacity
                      style={localStyles.accordionHeader}
                      onPress={() => toggleSection('venue')}
                      activeOpacity={0.7}
                    >
                      <Text style={localStyles.accordionTitle}>Venue & cuisine</Text>
                      <Ionicons
                        name={expandedSections.venue ? 'chevron-down' : 'chevron-forward'}
                        size={20}
                        color={scheme === 'dark' ? '#ccc' : '#666'}
                      />
                    </TouchableOpacity>
                    {expandedSections.venue && (
                      <View style={localStyles.accordionContent}>
                        <View style={localStyles.filterSection}>
                          <Text style={localStyles.filterLabel}>Business type</Text>
                          <View style={localStyles.tagsWrap}>
                            {BUSINESS_TYPE_OPTIONS.map((opt) => {
                              const selected = draftFilters.businessTypes.includes(opt.value);
                              return (
                                <TouchableOpacity
                                  key={opt.value}
                                  testID={`business-type-${opt.value}`}
                                  style={[localStyles.tagChip, selected && localStyles.tagChipSelected]}
                                  onPress={() =>
                                    setDraftFilters((prev) => ({
                                      ...prev,
                                      businessTypes: selected
                                        ? prev.businessTypes.filter((t) => t !== opt.value)
                                        : [...prev.businessTypes, opt.value],
                                    }))
                                  }
                                >
                                  <Text style={[localStyles.tagChipText, selected && localStyles.tagChipTextSelected]}>
                                    {opt.label}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </View>
                        <View style={localStyles.filterSection}>
                          <Text style={localStyles.filterLabel}>Cuisine Type</Text>
                          <View style={localStyles.tagsWrap}>
                            {availableCuisines.length === 0 && (
                              <Text style={localStyles.filterValue}>No cuisines available</Text>
                            )}
                            {availableCuisines.map((c) => {
                              const selected = draftTags.includes(c);
                              return (
                                <TouchableOpacity
                                  key={c}
                                  testID={`cuisine-chip-${c}`}
                                  style={[localStyles.tagChip, selected && localStyles.tagChipSelected]}
                                  onPress={() =>
                                    setDraftTags((prev) =>
                                      prev.includes(c)
                                        ? prev.filter((t) => t !== c)
                                        : [...prev, c]
                                    )
                                  }
                                >
                                  <Text style={[localStyles.tagChipText, selected && localStyles.tagChipTextSelected]}>
                                    {c}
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
                  <View style={localStyles.accordionBlock}>
                    <TouchableOpacity
                      style={localStyles.accordionHeader}
                      onPress={() => toggleSection('price')}
                      activeOpacity={0.7}
                    >
                      <Text style={localStyles.accordionTitle}>Price & quality</Text>
                      <Ionicons
                        name={expandedSections.price ? 'chevron-down' : 'chevron-forward'}
                        size={20}
                        color={scheme === 'dark' ? '#ccc' : '#666'}
                      />
                    </TouchableOpacity>
                    {expandedSections.price && (
                      <View style={localStyles.accordionContent}>
                        <View style={localStyles.filterSection}>
                          <Text style={localStyles.filterLabel}>Cost</Text>
                          <View style={localStyles.priceRangeContainer}>
                            {(['£', '££', '£££'] as const).map((price) => {
                              const isSelected = draftFilters.priceRange.includes(price);
                              return (
                                <TouchableOpacity
                                  key={price}
                                  testID={`price-range-${price}`}
                                  style={[
                                    localStyles.priceButton,
                                    isSelected && localStyles.priceButtonSelected,
                                  ]}
                                  onPress={() =>
                                    setDraftFilters((prev) => ({
                                      ...prev,
                                      priceRange: isSelected
                                        ? prev.priceRange.filter((value) => value !== price)
                                        : [...prev.priceRange, price],
                                    }))
                                  }
                                >
                                  <Text style={[
                                    localStyles.priceButtonText,
                                    isSelected && localStyles.priceButtonTextSelected,
                                  ]}>
                                    {price}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </View>
                        <View style={localStyles.filterSection}>
                          <Text style={localStyles.filterLabel}>Minimum rating</Text>
                          <Text style={localStyles.filterValue}>
                            {draftFilters.minRating > 0
                              ? `At least ${draftFilters.minRating.toFixed(1)} ★`
                              : 'Any rating'}
                          </Text>
                          <Slider
                            testID="min-rating-slider"
                            minimumValue={0}
                            maximumValue={5}
                            step={0.5}
                            value={draftFilters.minRating}
                            onValueChange={(value) =>
                              setDraftFilters((prev) => ({ ...prev, minRating: value }))
                            }
                            minimumTrackTintColor={scheme === 'dark' ? '#FFFFFF' : '#2F2F2F'}
                            maximumTrackTintColor={scheme === 'dark' ? '#555' : '#CCC'}
                            thumbTintColor={scheme === 'dark' ? '#FFFFFF' : '#2F2F2F'}
                          />
                        </View>
                      </View>
                    )}
                  </View>

                  {/* Availability */}
                  <View style={localStyles.accordionBlock}>
                    <TouchableOpacity
                      style={localStyles.accordionHeader}
                      onPress={() => toggleSection('availability')}
                      activeOpacity={0.7}
                    >
                      <Text style={localStyles.accordionTitle}>Availability</Text>
                      <Ionicons
                        name={expandedSections.availability ? 'chevron-down' : 'chevron-forward'}
                        size={20}
                        color={scheme === 'dark' ? '#ccc' : '#666'}
                      />
                    </TouchableOpacity>
                    {expandedSections.availability && (
                      <View style={localStyles.accordionContent}>
                        <View style={localStyles.filterSection}>
                          <TouchableOpacity
                            testID="filters-open-today"
                            style={localStyles.checkboxRow}
                            onPress={() =>
                              setDraftFilters((prev) => ({ ...prev, openToday: !prev.openToday }))
                            }
                          >
                            <Ionicons
                              name={draftFilters.openToday ? 'checkbox' : 'square-outline'}
                              size={20}
                              color={scheme === 'dark' ? '#fff' : '#111'}
                            />
                            <Text style={localStyles.checkboxLabel}>Open today</Text>
                          </TouchableOpacity>
                        </View>
                        <View style={localStyles.filterSection}>
                          <TouchableOpacity
                            testID="filters-has-promo"
                            style={localStyles.checkboxRow}
                            onPress={() =>
                              setDraftFilters((prev) => ({ ...prev, hasPromo: !prev.hasPromo }))
                            }
                          >
                            <Ionicons
                              name={draftFilters.hasPromo ? 'checkbox' : 'square-outline'}
                              size={20}
                              color={scheme === 'dark' ? '#fff' : '#111'}
                            />
                            <Text style={localStyles.checkboxLabel}>Has promo</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                </ScrollView>

                <View style={localStyles.modalActions}>
                  <TouchableOpacity
                    testID="filters-reset"
                    style={localStyles.resetButton}
                    onPress={handleResetFilters}
                  >
                    <Text style={localStyles.resetButtonText}>Reset</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    testID="filters-apply"
                    style={localStyles.applyButton}
                    onPress={handleApplyFilters}
                  >
                    <Text style={localStyles.applyButtonText}>Apply</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Modal>
      </View>
    </TouchableWithoutFeedback>
  );
}

function getLocalStyles(scheme: string) {
  const dark = scheme === 'dark';
  return StyleSheet.create({
    titleRow: {
      paddingHorizontal: 16,
      paddingTop: 22,
      paddingBottom: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    titleText: {
      fontSize: 26,
      fontWeight: '700',
      color: dark ? '#fff' : '#000',
    },
    searchBarContainer: {
      paddingHorizontal: 16,
      paddingTop: 0,
      paddingBottom: 14,
    },
    searchBarWrap: {
      height: 48,
      borderRadius: 12,
    },
    searchBarInput: {
      fontSize: 15,
    },
    filtersButton: {
      height: 44,
      paddingHorizontal: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: dark ? '#3A3A3A' : '#DDD',
      backgroundColor: dark ? '#1E1E1E' : '#F7F7F7',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    filtersButtonText: {
      fontSize: 13,
      fontWeight: '600',
      color: dark ? '#fff' : '#111',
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
      backgroundColor: dark ? '#1E1E1E' : '#FFFFFF',
    },
    modalScroll: {
      flex: 1,
    },
    modalScrollContent: {
      paddingBottom: 32,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
    },
    modalTitle: {
      fontSize: 24,
      fontWeight: '700',
      color: dark ? '#fff' : '#111',
    },
    modalClose: {
      fontSize: 24,
      fontWeight: '300',
      color: dark ? '#fff' : '#111',
    },
    accordionBlock: {
      marginBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: dark ? '#333' : '#eee',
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
      color: dark ? '#fff' : '#111',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    accordionContent: {
      paddingBottom: 8,
    },
    filterSection: {
      marginBottom: 20,
    },
    filterLabel: {
      fontSize: 15,
      fontWeight: '600',
      color: dark ? '#fff' : '#111',
      marginBottom: 8,
    },
    filterInput: {
      borderRadius: 12,
      padding: 14,
      fontSize: 16,
      borderWidth: 1,
      borderColor: dark ? '#555' : '#DDD',
      backgroundColor: dark ? '#333' : '#F5F5F5',
      color: dark ? '#fff' : '#111',
    },
    filterValue: {
      fontSize: 13,
      color: dark ? '#CCC' : '#666',
      marginBottom: 8,
    },
    priceRangeContainer: {
      flexDirection: 'row',
      gap: 12,
    },
    priceButton: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: dark ? '#777' : '#222',
      alignItems: 'center',
    },
    priceButtonSelected: {
      backgroundColor: dark ? '#FFFFFF' : '#2F2F2F',
      borderColor: dark ? '#FFFFFF' : '#2F2F2F',
    },
    priceButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: dark ? '#FFFFFF' : '#111',
    },
    priceButtonTextSelected: {
      color: dark ? '#111' : '#FFFFFF',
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
      borderColor: dark ? '#777' : '#222',
      backgroundColor: dark ? '#1E1E1E' : '#FFFFFF',
    },
    tagChipSelected: {
      backgroundColor: dark ? '#FFFFFF' : '#2F2F2F',
      borderColor: dark ? '#FFFFFF' : '#2F2F2F',
    },
    tagChipText: {
      fontSize: 12,
      color: dark ? '#FFFFFF' : '#111',
    },
    tagChipTextSelected: {
      color: dark ? '#111' : '#FFFFFF',
    },
    checkboxRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    checkboxLabel: {
      fontSize: 14,
      color: dark ? '#fff' : '#111',
      fontWeight: '500',
    },
    modalActions: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 4,
    },
    resetButton: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 12,
      backgroundColor: dark ? '#333' : '#F2F2F2',
      alignItems: 'center',
    },
    resetButtonText: {
      fontSize: 15,
      fontWeight: '600',
      color: dark ? '#fff' : '#111',
    },
    applyButton: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 12,
      backgroundColor: dark ? '#FFFFFF' : '#2F2F2F',
      alignItems: 'center',
    },
    applyButtonText: {
      fontSize: 15,
      fontWeight: '600',
      color: dark ? '#111' : '#fff',
    },
  });
}
