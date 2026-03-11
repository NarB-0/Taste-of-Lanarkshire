import React, { useMemo } from 'react';
import {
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
import { useRestaurantFilters } from '@/contexts/RestaurantFiltersContext';
import { useAuth } from '@/contexts/AuthContext';

export default function HomeScreen() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const colors = getColors(scheme);
  const localStyles = useLocalStyles(scheme);
  const router = useRouter();
  const { user } = useAuth();

  const {
    queryText,
    setQueryText,
    setFilters,
    setTags,
  } = useRestaurantFilters();

  const displayName = useMemo(() => {
    if (!user) return null;
    if (user.displayName && user.displayName.trim().length > 0) {
      return user.displayName.trim();
    }
    if (user.email) {
      return user.email.split('@')[0];
    }
    return null;
  }, [user]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    const base =
      hour < 12 ? 'Good morning' :
      hour < 18 ? 'Good afternoon' :
      'Good evening';
    return displayName ? `${base}, ${displayName}` : base;
  }, [displayName]);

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

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={localStyles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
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
      paddingTop: 32,
      paddingBottom: 32,
    },
    headerBlock: {
      marginBottom: 20,
    },
    greeting: {
      fontSize: 28,
      fontWeight: '800',
      letterSpacing: 0.1,
      color: baseText,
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
    quickActionsRow: {
      flexDirection: 'row',
      marginBottom: 24,
    },
    quickActionCardPrimary: {
      flex: 1,
      borderRadius: 18,
      padding: 16,
      marginRight: 10,
      backgroundColor: primary,
      justifyContent: 'space-between',
    },
    quickActionIconWrapPrimary: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: dark ? '#FED7AA' : '#111827',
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
  });
}