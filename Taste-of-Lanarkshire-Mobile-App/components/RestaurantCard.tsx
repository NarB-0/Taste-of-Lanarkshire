import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { getStyle } from '@/constants/styles';

export type Restaurant = {
  id: string;
  name: string;
  cuisine?: string | string[];
  image?: string;
  location?: any;
};

export default function RestaurantCard({
  restaurant,
  onTagPress,
  onPress,
}: {
  restaurant: Restaurant;
  onTagPress?: (tag: string) => void;
  onPress?: () => void;
}) {
  const scheme = useColorScheme() ?? 'light';
  const appStyles = getStyle(scheme);

  const dark = scheme === 'dark';
  // extract color values from the style objects returned by getStyle
  const titleColor = dark ? '#ffffff' : ((appStyles.title as any)?.color ?? '#000000');
  const cardBg = (appStyles.alternate as any)?.backgroundColor ?? (appStyles.container as any)?.backgroundColor ?? (dark ? '#191919' : '#ffffff');
  const cardBorder = (appStyles.input as any)?.borderColor ?? (dark ? '#444' : '#ddd');
  const tagBg = (appStyles.input as any)?.backgroundColor ?? (dark ? '#333' : '#eee');
  const tagText = dark ? ((appStyles.text as any)?.color ?? '#fff') : ((appStyles.subtitle as any)?.color ?? '#666');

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
      padding: 12,
      flexDirection: 'row',
      alignItems: 'center',
    },
    image: {
      width: 72,
      height: 72,
      borderRadius: 8,
      backgroundColor: '#ccc',
    },
    content: {
      marginLeft: 12,
      flex: 1,
      justifyContent: 'center',
    },
    name: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.titleColor,
    },
    tagsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginTop: 8,
    },
    tag: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 20,
      marginRight: 8,
      marginBottom: 6,
    },
    tagText: {
      fontSize: 12,
      color: colors.tagText,
    },
  });

  const cuisines: string[] = Array.isArray(restaurant.cuisine)
    ? restaurant.cuisine
    : (typeof restaurant.cuisine === 'string' && restaurant.cuisine.length > 0)
      ? restaurant.cuisine.split(',').map(s => s.trim()).filter(Boolean)
      : [];

  return (
    <TouchableOpacity activeOpacity={0.85} style={styles.wrapper} onPress={onPress}>
      <Image
        source={restaurant.image ? { uri: restaurant.image } : require('../assets/images/icon.png')}
        style={styles.image}
      />
      <View style={styles.content}>
        <Text numberOfLines={1} style={styles.name}>{restaurant.name}</Text>

        {cuisines.length > 0 && (
          <View style={styles.tagsRow}>
            {cuisines.map((c, i) => (
              <TouchableOpacity
                key={`${restaurant.id}-c-${i}`}
                onPress={(event) => {
                  event.stopPropagation?.();
                  onTagPress?.(c);
                }}
                activeOpacity={0.8}
                style={[styles.tag, { backgroundColor: colors.tagBg }]}
              >
                <Text numberOfLines={1} style={styles.tagText}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}