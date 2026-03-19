import React, { useEffect, useState, useMemo } from 'react';
import { View, FlatList, useColorScheme, ActivityIndicator, Text, ScrollView, TouchableOpacity, Image, StyleSheet, Alert, KeyboardAvoidingView, Platform, } from 'react-native';
import { getStyle } from '@/constants/styles';
import RestaurantCard, { Restaurant } from '@/components/RestaurantCard';
import SearchBar from '@/components/SearchBar';
import { useRouter } from 'expo-router';

// Firestore imports
import { collection, query, where, getDocs, doc, getDoc, documentId, } from 'firebase/firestore';
import firebase, { auth, db } from '@/config/firebase';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function TabTwoScreen() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const router = useRouter();

  const [restaurants, setRestaurants] = useState<Restaurant[] | null>(null);
  const [loadingVisible, setLoadingVisible] = useState(false);
  const [queryText, setQueryText] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  
  const [ userData, updateUserData ] = useState(null);

  const getUserData = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return []; // Maybe this should throw an error instead
    const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
    const favourites = userDoc.data().favourites || [];
    return { favourites: favourites, };
  }

  useEffect(() => {
    getUserData()
    .then(data => updateUserData(data))
    .catch(error => {
      console.error("error");
    });
  }, [])

  useEffect(() => {
    if (userData == null){return;}
    let mounted = true;
    
    // Local mock fallback (used if Firestore read fails)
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
      let items: Restaurant[] = [];
      try {
        // Query approved businesses from Firestore (emulator or real)
        const q = query(collection(db, 'businesses'), where(documentId(), 'in', userData.favourites));
        const snapshot = await getDocs(q);
        items = snapshot.docs.map(doc => {
          const data = doc.data() as any;
          return {
            id: doc.id,
            name: data.name || data.businessInfo?.name || 'Unnamed',
            cuisine: data.businessInfo?.cuisine || data.cuisine || undefined,
            type: data.type || undefined,
            priceRange: data.businessInfo?.priceRange || data.priceRange || undefined,
            promotion: typeof data.promotion === 'string' ? data.promotion : undefined,
            promotionExists: data.promotionExists === true,
            image: data.media?.photos?.[0] || data.media?.logo || data.image || undefined,
            location: data.location || undefined,
          };
        });

      } catch (error) {
        // fallback to local mock data if Firestore fetch fails
        console.warn('Failed to fetch businesses from Firestore', error);
      } finally {
        clearTimeout(spinnerTimer);
        if (mounted) {
          setRestaurants(items.length ? items : mockRestaurants);
          setLoadingVisible(false);
        }
      }
    };

    fetchBusinesses();

    return () => { mounted = false; };
  }, [userData]);
  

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
    if (!q) return results;
    return results.filter(r => {
      const nameMatch = r.name?.toLowerCase().includes(q);
      const cuisineField = Array.isArray(r.cuisine) ? r.cuisine.join(' ') : (r.cuisine ?? '');
      const cuisineMatch = cuisineField.toString().toLowerCase().includes(q);
      return nameMatch || cuisineMatch;
    });
  }, [restaurants, queryText, tags]);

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
  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <View style={styles.container}>

      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 }}>
        <TouchableOpacity onPress={handleBack} style={{ padding: 6, borderRadius: 12 }}>
          <Ionicons name="arrow-back" size={24} color={scheme === 'dark' ? '#fff' : '#000'} />
        </TouchableOpacity>
        <Text style={{ fontSize: 34, fontWeight: '700', marginLeft: 12, color: scheme === 'dark' ? '#fff' : '#000' }}>
          Favourites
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
                      <Image source={require('@/assets/images/close.png')} style={{ width: 8, height: 8, tintColor: chipTextColor }} />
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
                  returnTo: '/(tabs)/profile/favourites',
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
