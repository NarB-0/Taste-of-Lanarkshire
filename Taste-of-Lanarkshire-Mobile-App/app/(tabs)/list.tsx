import React, { useEffect, useState, useMemo } from 'react';
import { View, FlatList, useColorScheme, ActivityIndicator, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { getStyle } from '@/constants/styles';
import RestaurantCard, { Restaurant } from '@/components/RestaurantCard';
import SearchBar from '@/components/SearchBar';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';

// Firestore imports
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/config/firebase';

export default function TabTwoScreen() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);

  const [restaurants, setRestaurants] = useState<Restaurant[] | null>(null);
  const [loadingVisible, setLoadingVisible] = useState(false);
  const [queryText, setQueryText] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const router = useRouter();
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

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

    return finalResults.map(r => {
      const coords = r.location?.coordinates;
      if (userLocation && coords && typeof coords.lat === 'number' && typeof coords.lng === 'number') {
        return {
          ...r,
          distanceKm: calculateDistanceKm(userLocation.lat, userLocation.lng, coords.lat, coords.lng),
        };
      }
      return { ...r, distanceKm: null };
    });
  }, [restaurants, queryText, tags, userLocation]);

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
    <View style={styles.container}>

      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 }}>
        <Text
          style={{
            fontSize: 34,
            fontWeight: '700',
            color: scheme === 'dark' ? '#fff' : '#000',
          }}
        >
          Search
        </Text>
      </View>


      <SearchBar
        value={queryText}
        onChange={setQueryText}
        onSubmit={() => {}}
        placeholder="Search..."
        hasTags={tags.length > 0}
        onClearAll={() => { setTags([]); setQueryText(''); }}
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
              );
            })}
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
      />
    </View>
  );
}
