import React, { useEffect, useState, useMemo } from 'react';
import { View, FlatList, useColorScheme, ActivityIndicator, Text, ScrollView, TouchableOpacity, Image, StyleSheet, Alert, KeyboardAvoidingView, Platform, } from 'react-native';
import { getStyle } from '@/constants/styles';
import RestaurantCard, { Restaurant } from '@/components/RestaurantCard';
import SearchBar from '@/components/SearchBar';
import { useRouter } from 'expo-router';

// Firestore imports
import { collection, query, where, doc, onSnapshot, documentId, } from 'firebase/firestore';
import firebase, { auth, db } from '@/config/firebase';
import Ionicons from '@expo/vector-icons/Ionicons';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function Favourites() {
export default function Favourites() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const router = useRouter();

  const [restaurants, setRestaurants] = useState<Restaurant[] | null>(null);
  const [loadingVisible, setLoadingVisible] = useState(false);
  const [queryText, setQueryText] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [userData, updateUserData] = useState<string[] | null>(null);

  // Listen to the user document in real-time
  useEffect(() => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const unsubscribe = onSnapshot(
      doc(db, 'users', currentUser.uid),
      (docSnap) => {
        const data = docSnap.data();
        updateUserData(data?.favourites || []);
      },
      (error) => console.error('User snapshot error', error)
    );

    return unsubscribe;
  }, []);

  // Listen to businesses based on favourites
    if (!currentUser) return;

    const unsubscribe = onSnapshot(
      doc(db, 'users', currentUser.uid),
      (docSnap) => {
        const data = docSnap.data();
        updateUserData(data?.favourites || []);
      },
      (error) => console.error('User snapshot error', error)
    );

    return unsubscribe;
  }, []);

  // Listen to businesses based on favourites
  useEffect(() => {
    if (!userData || userData.length === 0) {
      setRestaurants([]);
      setLoadingVisible(false);
      return;
    }

    if (!userData || userData.length === 0) {
      setRestaurants([]);
      setLoadingVisible(false);
      return;
    }

    let mounted = true;
    setLoadingVisible(true);

    const q = query(collection(db, 'businesses'), where(documentId(), 'in', userData));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (!mounted) return;

        const now = new Date();

        const items: Restaurant[] = snapshot.docs.map((doc) => {
    setLoadingVisible(true);

    const q = query(collection(db, 'businesses'), where(documentId(), 'in', userData));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (!mounted) return;

        const now = new Date();

        const items: Restaurant[] = snapshot.docs.map((doc) => {
          const data = doc.data() as any;

          const promotionEnd = data.promotionEndDate?.toDate?.();
          const isPromotionActive = data.promotionExists === true && promotionEnd && promotionEnd > now;

          return {
            id: doc.id,
            name: data.name || data.businessInfo?.name || 'Unnamed',
            cuisine: data.businessInfo?.cuisine || data.cuisine || undefined,
            type: data.type || undefined,
            priceRange: data.businessInfo?.priceRange || data.priceRange || undefined,
            promotion: isPromotionActive ? data.promotion : undefined,
            promotionExists: isPromotionActive,
            promotion: isPromotionActive ? data.promotion : undefined,
            promotionExists: isPromotionActive,
            image: data.media?.photos?.[0] || data.media?.logo || data.image || undefined,
            location: data.location || undefined,
          };
        });

        // Order businesses to match the order they were added to favourites, newest first
        const ordered = userData
          .map(id => items.find(item => item.id === id))
          .filter(Boolean) as Restaurant[];

        setRestaurants([...ordered].reverse());
        setLoadingVisible(false);
      },
      (error) => {
        console.warn('Failed to fetch businesses snapshot', error);
        setLoadingVisible(false);
      }
    );

    return () => { mounted = false; unsubscribe(); };
    return () => { mounted = false; unsubscribe(); };
  }, [userData]);


  const filtered = useMemo(() => {
    if (!restaurants) return [];
    let results = restaurants;

    if (tags.length > 0) {
      results = results.filter(r => {
        const cuisineField = Array.isArray(r.cuisine) ? r.cuisine.join(' ') : (r.cuisine ?? '');
        const lower = cuisineField.toString().toLowerCase();
        return tags.every(t => lower.includes(t.toLowerCase()));
      });
    }

    const q = queryText.trim().toLowerCase();
    if (!q) return results;
    return results.filter(r => {
      const nameMatch = r.name?.toLowerCase().includes(q);
      const cuisineField = Array.isArray(r.cuisine) ? r.cuisine.join(' ') : (r.cuisine ?? '');
      const cuisineMatch = cuisineField.toString().toLowerCase().includes(q);
      return nameMatch || cuisineMatch;
    });
  }, [restaurants, queryText, tags]);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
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

        <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={{ color: scheme === 'dark' ? '#fff' : '#000' }}>
            You haven't added any favourites yet.
          </Text>
          <Text style={{ color: scheme === 'dark' ? '#fff' : '#000' }}>
            Start exploring and save places you love!
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 }}>
        <TouchableOpacity onPress={handleBack} style={{ padding: 6, borderRadius: 12 }}>
          <Ionicons name="arrow-back" size={24} color={scheme === 'dark' ? '#fff' : '#000'} />
        </TouchableOpacity>
        <Text style={{ fontSize: 34, fontWeight: '700', marginLeft: 12, color: scheme === 'dark' ? '#fff' : '#000' }}>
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

      {tags.length > 0 && (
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
              setTags(prev => prev.includes(tag) ? prev : [...prev, tag]);
            }}
          />
        )}
        contentContainerStyle={{ paddingVertical: 8, paddingBottom: tags.length > 0 ? 48 : 8 }}
      />
    </View>
  );
}