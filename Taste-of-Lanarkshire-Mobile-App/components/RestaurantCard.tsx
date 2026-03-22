import React, { forwardRef } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { getStyle } from '@/constants/styles';

export type Restaurant = {
  id: string;
  name: string;
  cuisine?: string | string[];
  type?: string;
  avgRating?: number;
  reviewCount?: number;
  priceRange?: string;
  distanceKm?: number | null;
  openingHours?: Record<string, { open: string; close: string; closed: boolean }>;
  image?: string;
  location?: any;
  promotion?: string;
  promotionExists?: boolean;
  promotionEndDate?: any;
  /** Promoted/featured business (used for "Has promo" filter until dedicated promo field exists). */
  featured?: boolean;
};

interface RestaurantCardProps {
  restaurant: Restaurant;
  onTagPress?: (tag: string) => void;
  onPress?: () => void;
}

const RestaurantCard = forwardRef<View, RestaurantCardProps>((
  { restaurant, onTagPress, onPress },
  ref
) => {
  const scheme = useColorScheme() ?? 'light';
  const appStyles = getStyle(scheme);

  const dark = scheme === 'dark';
  // extract color values from the style objects returned by getStyle
  const titleColor = dark ? '#ffffff' : ((appStyles.title as any)?.color ?? '#000000');
  const cardBg = (appStyles.alternate as any)?.backgroundColor ?? (appStyles.container as any)?.backgroundColor ?? (dark ? '#191919' : '#ffffff');
  const cardBorder = (appStyles.input as any)?.borderColor ?? (dark ? '#444' : '#ddd');
  const tagBg = (appStyles.input as any)?.backgroundColor ?? (dark ? '#333' : '#eee');
  const tagText = dark ? ((appStyles.text as any)?.color ?? '#fff') : ((appStyles.subtitle as any)?.color ?? '#666');
  const metaText = dark ? '#DADADA' : '#4B5563';

  const colors = {
    cardBg,
    cardBorder,
    titleColor,
    tagBg,
    tagText,
  };

  const styles = StyleSheet.create({
    wrapper: {
      marginHorizontal: 16,
      marginVertical: 8,
      borderRadius: 12,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.cardBorder,
      backgroundColor: colors.cardBg,
      padding: 10,
      alignItems: 'stretch',
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      width: '100%',
    },
    image: {
      width: 84,
      height: 84,
      borderRadius: 8,
      backgroundColor: '#ccc',
    },
    content: {
      marginLeft: 12,
      flex: 1,
      minWidth: 0,
      justifyContent: 'center',
    },
    name: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.titleColor,
      flexShrink: 1,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      flexWrap: 'wrap',
      rowGap: 4,
      columnGap: 12,
    },
    typeText: {
      fontSize: 14,
      fontWeight: '400',
      color: metaText,
      flexShrink: 1,
      position: 'relative',
      top: 2,
    },
    tagsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginTop: 8,
    },
    tag: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
      marginRight: 8,
      marginBottom: 6,
      maxWidth: '100%',
      flexShrink: 0,
      alignSelf: 'flex-start',
    },
    tagText: {
      fontSize: 12,
      color: colors.tagText,
      flexShrink: 0,
    },
    metaRow: {
      flexDirection: 'column',
      alignItems: 'flex-start',
      marginTop: 8,
      width: '100%',
    },
    metaItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      width: '100%',
      minWidth: 0,
    },
    metaText: {
      fontSize: 13,
      color: metaText,
      fontWeight: '600',
      flex: 1,
      flexShrink: 1,
    },
    promotionText: {
      marginTop: 6,
      fontSize: 15,
      fontStyle: 'italic',
      color: '#0A84FF',
      textAlign: 'center',
      width: '100%',
    },
  });

  const cuisines: string[] = Array.isArray(restaurant.cuisine)
    ? restaurant.cuisine
    : (typeof restaurant.cuisine === 'string' && restaurant.cuisine.length > 0)
      ? restaurant.cuisine.split(',').map(s => s.trim()).filter(Boolean)
      : [];

  const distanceMiles = typeof restaurant.distanceKm === 'number'
    ? restaurant.distanceKm * 0.621371
    : null;

  const typeLabel = typeof restaurant.type === 'string' && restaurant.type.trim().length > 0
    ? restaurant.type.trim().replace(/_/g, ' ').replace(/(^|\s)\S/g, (c) => c.toUpperCase())
    : null;

  const promotionText = typeof restaurant.promotion === 'string' ? restaurant.promotion.trim() : '';
  const rawPromotionEndDate = restaurant.promotionEndDate;
  let promotionExpiryMs: number | null = null;
  if (rawPromotionEndDate instanceof Date) {
    promotionExpiryMs = rawPromotionEndDate.getTime();
  } else if (typeof rawPromotionEndDate?.toDate === 'function') {
    promotionExpiryMs = rawPromotionEndDate.toDate().getTime();
  } else if (typeof rawPromotionEndDate === 'string' || typeof rawPromotionEndDate === 'number') {
    const parsedDate = new Date(rawPromotionEndDate);
    promotionExpiryMs = Number.isNaN(parsedDate.getTime()) ? null : parsedDate.getTime();
  }
  const isPromotionUnexpired = promotionExpiryMs === null || promotionExpiryMs >= Date.now();
  const showPromotion = promotionText.length > 0 && restaurant.promotionExists !== false && isPromotionUnexpired;

  return (
    <TouchableOpacity activeOpacity={0.85} style={styles.wrapper} onPress={onPress} ref={ref}>
      <View style={styles.topRow}>
        <Image
          source={restaurant.image ? { uri: restaurant.image } : require('../assets/images/icon.png')}
          style={styles.image}
        />
        <View style={styles.content}>
          <View style={styles.headerRow}>
            <Text style={styles.name}>{restaurant.name}</Text>
            {typeLabel && (
              <Text style={styles.typeText}>{typeLabel}</Text>
            )}
          </View>

          {cuisines.length > 0 && (
            <View style={styles.tagsRow}>
              {cuisines.map((c, i) => (
                <TouchableOpacity
                  key={`${restaurant.id}-c-${i}`}
                  testID={`restaurant-tag-${restaurant.id}-${c}`}
                  onPress={() => onTagPress?.(c)}
                  activeOpacity={0.8}
                  style={[styles.tag, { backgroundColor: colors.tagBg }]}
                >
                  <Text style={styles.tagText}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.metaRow}>
            {distanceMiles !== null ? (
              <View style={styles.metaItem}>
                <Ionicons name="location" size={14} color={metaText} style={{ marginTop: 2 }} />
                <Text style={[styles.metaText, { marginLeft: 4 }]}>
                  {distanceMiles.toFixed(1)} miles away{restaurant.priceRange ? ` • ${restaurant.priceRange}` : ''}
                </Text>
              </View>
            ) : restaurant.priceRange ? (
              <Text style={styles.metaText}>{restaurant.priceRange}</Text>
            ) : null}
          </View>
        </View>
      </View>

      {showPromotion && (
        <Text numberOfLines={1} ellipsizeMode="tail" style={styles.promotionText}>
          {promotionText}
        </Text>
      )}
    </TouchableOpacity>
  );
});

RestaurantCard.displayName = 'RestaurantCard';

export default RestaurantCard;