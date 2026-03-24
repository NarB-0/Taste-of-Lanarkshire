import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';

import { getColors, getStyle } from '@/constants/styles';
import SearchBar from '@/components/SearchBar';
import type { Restaurant } from '@/components/RestaurantCard';
import { useRestaurantFilters } from '@/contexts/RestaurantFiltersContext';
import { useAuth } from '@/contexts/AuthContext';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/config/firebase';

export default function HomeScreen() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const colors = getColors(scheme);
  const localStyles = useLocalStyles(scheme);
  const router = useRouter();
  const { user } = useAuth();

  const [ email, updateEmail ] = useState('');
  const [ displayName, updateDisplayName ] = useState('');
  const [ profileImage, updateProfileImage ] = useState('');

  const getUserData = async () => {
      if (!user) return []; // Maybe this should throw an error instead
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const email = userDoc.data().email || '';
      const displayName = userDoc.data().displayName || '';
      const profileImage = userDoc.data().profileImage || '';
      return {
        email: email,
        displayName: displayName,
        profileImage: profileImage,
      };
    }
  
    useEffect(() => {
      getUserData()
      .then(data => {
        updateEmail(data.email);
        updateDisplayName(data.displayName);
        updateProfileImage(data.profileImage);
      })
      .catch(error => {
        console.error(error);
      });
    }, [])

  const {
    queryText,
    setQueryText,
    setFilters,
    setTags,
  } = useRestaurantFilters();

  const [featured, setFeatured] = useState<Restaurant[] | null>(null);
  const [loadingFeatured, setLoadingFeatured] = useState(false);
  const [cuisineTags, setCuisineTags] = useState<string[]>([]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    const base =
      hour < 12 ? 'Good morning' :
      hour < 18 ? 'Good afternoon' :
      'Good evening';
    return displayName ? `${base}, ${displayName}` : base;
  }, [displayName]);

  useEffect(() => {
    let mounted = true;
    const fetchFeatured = async () => {
      setLoadingFeatured(true);
      try {
        const q = query(collection(db, 'businesses'), where('status', '==', 'approved'));
        const snapshot = await getDocs(q);
        const items: Restaurant[] = snapshot.docs
          .map((docSnapshot) => {
            const data = docSnapshot.data() as any;
            if (!data.featured) return null;
            return {
              id: docSnapshot.id,
              name: data.name || data.businessInfo?.name || 'Unnamed',
              type: data.type || undefined,
              cuisine: data.businessInfo?.cuisine || data.cuisine || undefined,
              priceRange: data.businessInfo?.priceRange || data.priceRange || undefined,
              avgRating: typeof data.avgRating === 'number' ? data.avgRating : undefined,
              reviewCount: typeof data.reviewCount === 'number' ? data.reviewCount : undefined,
              image: data.media?.photos?.[0] || data.media?.logo || data.image || undefined,
              location: data.location || undefined,
              featured: true,
            } as Restaurant;
          })
          .filter(Boolean) as Restaurant[];

        if (mounted) {
          setFeatured(items.slice(0, 6));
        }
      } catch (err) {
        console.warn('Failed to fetch featured businesses', err);
        if (mounted) setFeatured([]);
      } finally {
        if (mounted) setLoadingFeatured(false);
      }
    };

    fetchFeatured();
    return () => {
      mounted = false;
    };
  }, []);

  // Build cuisine tags from all approved businesses (not just featured)
  useEffect(() => {
    let mounted = true;
    const fetchCuisines = async () => {
      try {
        const q = query(collection(db, 'businesses'), where('status', '==', 'approved'));
        const snapshot = await getDocs(q);
        const set = new Set<string>();
        snapshot.docs.forEach((docSnapshot) => {
          const data = docSnapshot.data() as any;
          const rawCuisine = data.businessInfo?.cuisine ?? data.cuisine;
          const values = Array.isArray(rawCuisine)
            ? rawCuisine
            : (typeof rawCuisine === 'string' ? rawCuisine.split(',') : []);
          values
            .map((v: string) => v.trim())
            .filter(Boolean)
            .forEach((v: string) => set.add(v));
        });
        if (mounted) {
          setCuisineTags(Array.from(set).sort((a, b) => a.localeCompare(b)));
        }
      } catch (err) {
        console.warn('Failed to fetch cuisines for tags', err);
        if (mounted) setCuisineTags([]);
      }
    };

    fetchCuisines();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSearchSubmit = () => {
    setFilters(() => ({
      priceRange: [],
      maxDistanceMiles: 0,
      minRating: 0,
      openToday: false,
      area: '',
      businessTypes: [],
      hasPromo: false,
    }));
    setTags(() => []);
    router.push('/(tabs)/list');
  };

  const handleQuickActionMap = () => {
    router.push('/(tabs)/map?focus=user');
  };

  const handleQuickActionList = () => {
    router.push('/(tabs)/list');
  };

  const handleCuisineTagPress = (tag: string) => {
    // apply a simple cuisine tag filter and navigate to the list screen
    setFilters((prev) => ({
      ...prev,
      priceRange: [],
      maxDistanceMiles: 0,
      minRating: 0,
      openToday: false,
      area: '',
      businessTypes: [],
      hasPromo: false,
    }));
    setTags((prev) => (prev.includes(tag) ? prev : [...prev, tag]));
    setQueryText('');
    router.push('/(tabs)/list');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={localStyles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={localStyles.quickActionsRow}>
          <TouchableOpacity
            style={localStyles.quickActionCardPrimary}
            activeOpacity={0.85}
            onPress={handleQuickActionMap}
          >
            <View style={localStyles.quickActionIconWrapPrimary}>
              <Ionicons
                name="navigate"
                size={20}
                color={scheme === 'dark' ? '#111' : '#fff'}
              />
            </View>
            <Text style={localStyles.quickActionTitlePrimary}>Find food nearby</Text>
            <Text style={localStyles.quickActionSubtitlePrimary}>
              Jump straight to the map centred on you.
            </Text>
          </TouchableOpacity>

          <View style={localStyles.quickActionsColumn}>
            <TouchableOpacity
              style={localStyles.quickActionCardSecondary}
              activeOpacity={0.85}
              onPress={handleQuickActionList}
            >
              <View style={localStyles.quickActionIconWrapSecondary}>
                <Ionicons
                  name="list"
                  size={18}
                  color={colors.foreground_default}
                />
              </View>
              <View>
                <Text style={localStyles.quickActionTitleSecondary}>Browse all restaurants</Text>
                <Text style={localStyles.quickActionSubtitleSecondary}>
                  See everything in one simple list.
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        <View style={localStyles.headerBlock}>
          <Text style={localStyles.greeting}>{greeting}</Text>
        </View>

        <SearchBar
          value={queryText}
          onChange={setQueryText}
          onSubmit={handleSearchSubmit}
          placeholder="What are you in the mood for?"
          hasTags={false}
          onClearAll={() => setQueryText('')}
          containerStyle={localStyles.searchBarContainer}
          inputWrapStyle={localStyles.searchBarWrap}
          inputStyle={localStyles.searchBarInput}
        />

        {cuisineTags.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={localStyles.cuisineTagsRow}
          >
            {cuisineTags.map((tag) => (
              <TouchableOpacity
                key={tag}
                style={localStyles.cuisineTagChip}
                activeOpacity={0.8}
                onPress={() => handleCuisineTagPress(tag)}
              >
                <Text style={localStyles.cuisineTagText}>{tag}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        <View style={localStyles.sectionHeaderRow}>
          <Text style={localStyles.sectionTitle}>Featured in Lanarkshire</Text>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleQuickActionList}
          >
            <Text style={localStyles.sectionLink}>View all</Text>
          </TouchableOpacity>
        </View>

        {loadingFeatured && (
          <View style={localStyles.featuredLoading}>
            <ActivityIndicator size="small" color={colors.foreground_default} />
            <Text style={localStyles.loadingText}>Finding top picks near you…</Text>
          </View>
        )}

        {!loadingFeatured && featured && featured.length === 0 && (
          <Text style={localStyles.emptyText}>
            Featured places will appear here as businesses join the app.
          </Text>
        )}

        {!loadingFeatured && featured && featured.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={localStyles.featuredListHorizontal}
          >
            {featured.map((restaurant) => {
              const primaryCuisine = Array.isArray(restaurant.cuisine)
                ? restaurant.cuisine[0]
                : restaurant.cuisine;

              const ratingLabel =
                typeof restaurant.avgRating === 'number'
                  ? restaurant.avgRating.toFixed(1)
                  : null;

              return (
                <TouchableOpacity
                  key={restaurant.id}
                  style={localStyles.featuredCard}
                  activeOpacity={0.9}
                  onPress={() => {
                    router.push({
                      pathname: '/(tabs)/business/[businessId]',
                      params: {
                        businessId: restaurant.id,
                        returnTo: '/(tabs)/home',
                      },
                    });
                  }}
                >
                  <Image
                    source={
                      restaurant.image
                        ? { uri: restaurant.image }
                        : require('../../assets/images/icon.png')
                    }
                    style={localStyles.featuredImage}
                  />
                  <View style={localStyles.featuredTextBlock}>
                    <Text numberOfLines={1} style={localStyles.featuredName}>
                      {restaurant.name}
                    </Text>
                    {primaryCuisine && (
                      <Text numberOfLines={1} style={localStyles.featuredCuisine}>
                        {primaryCuisine}
                      </Text>
                    )}
                    <View style={localStyles.featuredMetaRow}>
                      {ratingLabel && (
                        <Text style={localStyles.featuredMetaText}>
                          ★ {ratingLabel}
                        </Text>
                      )}
                      {restaurant.priceRange && (
                        <Text style={localStyles.featuredMetaText}>
                          {ratingLabel ? ' • ' : ''}
                          {restaurant.priceRange}
                        </Text>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function useLocalStyles(scheme: string) {
  const dark = scheme === 'dark';
  const baseText = dark ? '#ffffff' : '#111111';
  const mutedText = dark ? '#A1A1AA' : '#6B7280';
  const cardBg = dark ? '#18181B' : '#F9FAFB';
  const cardBorder = dark ? '#27272A' : '#E5E7EB';
  const primary = dark ? '#F97316' : '#111827';

  return StyleSheet.create({
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 56,
      paddingBottom: 32,
    },
    headerBlock: {
      marginTop: 8,
      marginBottom: 12,
      alignItems: 'center',
    },
    greeting: {
      fontSize: 28,
      fontWeight: '800',
      letterSpacing: 0.1,
      color: baseText,
      textAlign: 'center',
    },
    subTitle: {
      marginTop: 6,
      fontSize: 15,
      color: mutedText,
    },
    searchBarContainer: {
      paddingHorizontal: 0,
      paddingTop: 4,
      paddingBottom: 18,
    },
    searchBarWrap: {
      height: 48,
      borderRadius: 14,
    },
    searchBarInput: {
      fontSize: 15,
    },
    cuisineTagsRow: {
      paddingTop: 0,
      paddingBottom: 12,
      paddingRight: 8,
    },
    cuisineTagChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      marginRight: 8,
      borderWidth: 1,
      borderColor: dark ? '#BAE6FD' : primary,
      backgroundColor: dark ? '#BAE6FD' : primary,
    },
    cuisineTagText: {
      fontSize: 13,
      fontWeight: '500',
      color: dark ? '#111827' : '#F9FAFB',
    },
    quickActionsRow: {
      flexDirection: 'row',
      marginBottom: 24,
    },
    quickActionCardPrimary: {
      flex: 1,
      borderRadius: 18,
      padding: 16,
      marginRight: 10,
      backgroundColor: dark ? '#BAE6FD' : primary,
      justifyContent: 'space-between',
    },
    quickActionIconWrapPrimary: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: dark ? '#E0F2FE' : '#111827',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    quickActionTitlePrimary: {
      fontSize: 17,
      fontWeight: '700',
      color: dark ? '#111827' : '#F9FAFB',
    },
    quickActionSubtitlePrimary: {
      marginTop: 6,
      fontSize: 13,
      lineHeight: 18,
      color: dark ? '#111827' : '#E5E7EB',
    },
    quickActionsColumn: {
      flex: 1,
    },
    quickActionCardSecondary: {
      flex: 1,
      flexDirection: 'column',
      paddingHorizontal: 16,
      paddingVertical: 16,
      borderRadius: 18,
      backgroundColor: cardBg,
      borderWidth: 1,
      borderColor: cardBorder,
    },
    quickActionIconWrapSecondary: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: dark ? '#27272A' : '#E5E7EB',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    quickActionTitleSecondary: {
      fontSize: 17,
      fontWeight: '700',
      color: baseText,
    },
    quickActionSubtitleSecondary: {
      fontSize: 12,
      color: mutedText,
      marginTop: 2,
    },
    sectionHeaderRow: {
      marginTop: 48,
      marginBottom: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: baseText,
    },
    sectionLink: {
      fontSize: 13,
      fontWeight: '500',
      color: mutedText,
    },
    featuredLoading: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 8,
    },
    loadingText: {
      marginLeft: 8,
      fontSize: 13,
      color: mutedText,
    },
    emptyText: {
      marginTop: 8,
      fontSize: 13,
      color: mutedText,
    },
    featuredListHorizontal: {
      paddingVertical: 4,
      paddingRight: 8,
    },
    featuredCard: {
      width: 220,
      marginRight: 12,
      borderRadius: 16,
      backgroundColor: cardBg,
      borderWidth: 1,
      borderColor: cardBorder,
      overflow: 'hidden',
    },
    featuredImage: {
      width: '100%',
      height: 110,
      backgroundColor: '#D4D4D8',
    },
    featuredTextBlock: {
      paddingHorizontal: 10,
      paddingVertical: 8,
      gap: 2,
    },
    featuredName: {
      fontSize: 15,
      fontWeight: '700',
      color: baseText,
    },
    featuredCuisine: {
      fontSize: 12,
      color: mutedText,
    },
    featuredMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 2,
    },
    featuredMetaText: {
      fontSize: 12,
      color: mutedText,
    },
  });
}