import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  useColorScheme,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import Ionicons from '@expo/vector-icons/Ionicons';
import { arrayRemove, arrayUnion, doc, getDoc, updateDoc } from 'firebase/firestore';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { auth, db } from '@/config/firebase';
import { getStyle } from '@/constants/styles';
import { useActiveTab, getTabFromReturnTo } from '@/contexts/ActiveTabContext';

import {
  incrementBusinessFavourite,
  decrementBusinessFavourite,
  trackBusinessView,
} from '@/services/analyticsService';

type BusinessDoc = {
  name: string;
  type?: string;
  featured?: boolean;
  promotion?: string;
  promotionExists?: boolean;
  promotionEndDate?: any;
  location?: {
    address?: string;
    town?: string;
    postcode?: string;
    coordinates?: {
      lat?: number;
      lng?: number;
    };
  };
  businessInfo?: {
    cuisine?: string[];
    priceRange?: string;
    description?: string;
    phoneNumber?: string;
    website?: string;
    openingHours?: Record<string, DayHours>;
  };
  media?: {
    logo?: string;
    photos?: string[];
  };
};

type DayHours = {
  open: string;
  close: string;
  closed: boolean;
};

const DAYS = [
  { key: 'sunday', label: 'Sunday' },
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
];

export default function BusinessDetailScreen() {
  const { businessId, returnTo } = useLocalSearchParams<{
    businessId?: string | string[];
    returnTo?: string;
  }>();

  const resolvedBusinessId = useMemo(
    () => (Array.isArray(businessId) ? businessId[0] : businessId),
    [businessId]
  );

  const colorScheme = useColorScheme() ?? 'light';
  const themeStyles = getStyle(colorScheme);
  const router = useRouter();
  const { setActiveTabOverride } = useActiveTab();

  // Set active tab highlight based on where user came from
  useEffect(() => {
    const tab = getTabFromReturnTo(returnTo);
    setActiveTabOverride(tab);
    return () => setActiveTabOverride(null);
  }, [returnTo, setActiveTabOverride]);

  const [business, setBusiness] = useState<BusinessDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);


  const handleBack = () => {
    // If returnTo parameter is provided, navigate there (use replace to avoid adding to stack)
    if (returnTo) {
      router.replace(returnTo as any);
      return;
    }
    router.back();
  };

  const [showHours, setShowHours] = useState(false);
  const [showImage, setShowImage] = useState(false);
  const [showMapChoice, setShowMapChoice] = useState(false);
  const [mapChoiceTitleLineCount, setMapChoiceTitleLineCount] = useState(1);
  const imageScale = useRef(new Animated.Value(0.9)).current;
  const [isFavourite, setIsFavourite] = useState(false);
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const [toastText, setToastText] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadBusiness = async () => {
      if (!resolvedBusinessId) {
        setError('Missing business identifier.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const businessRef = doc(db, 'businesses', resolvedBusinessId);
        const snapshot = await getDoc(businessRef);

        if (!snapshot.exists()) {
          throw new Error('Business not found');
        }

        if (!isMounted) return;
        setBusiness(snapshot.data() as BusinessDoc);
      } catch (err) {
        console.error('Failed to load business details', err);
        if (!isMounted) return;
        setError('Unable to load this business. Please try again later.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadBusiness();

    return () => {
      isMounted = false;
    };
  }, [resolvedBusinessId]);

  useEffect(() => {
    if (!resolvedBusinessId) return;

    trackBusinessView(resolvedBusinessId).catch((err) => {
      console.error('Failed to track business view', err);
    });
  }, [resolvedBusinessId]);

  useEffect(() => {
    let isMounted = true;

    const loadFavourite = async () => {
      const currentUser = auth.currentUser;
      if (!currentUser || !resolvedBusinessId) return;

      try {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        const favourites = (userDoc.data()?.favourites ?? []) as string[];
        if (isMounted) {
          setIsFavourite(favourites.includes(resolvedBusinessId));
        }
      } catch (err) {
        console.error('Failed to load favourites', err);
      }
    };

    loadFavourite();

    return () => {
      isMounted = false;
    };
  }, [resolvedBusinessId]);



  const cuisines = business?.businessInfo?.cuisine ?? [];
  const description = business?.businessInfo?.description ?? 'Description coming soon.';
  const priceRange = business?.businessInfo?.priceRange ?? 'Not specified';
  const coverImage = business?.media?.photos?.[0] ?? null;
  const coords = business?.location?.coordinates;
  const hasCoords = typeof coords?.lat === 'number' && typeof coords?.lng === 'number';

  const promotionText = typeof business?.promotion === 'string' ? business.promotion.trim() : '';
  const rawPromotionEndDate = business?.promotionEndDate;
  let promotionExpiryMs: number | null = null;
  if (rawPromotionEndDate instanceof Date) {
    promotionExpiryMs = rawPromotionEndDate.getTime();
  } else if (typeof rawPromotionEndDate?.toDate === 'function') {
    promotionExpiryMs = rawPromotionEndDate.toDate().getTime();
  } else if (typeof rawPromotionEndDate === 'string' || typeof rawPromotionEndDate === 'number') {
    const parsedDate = new Date(rawPromotionEndDate);
    promotionExpiryMs = Number.isNaN(parsedDate.getTime()) ? null : parsedDate.getTime();
  }
  const isPromotionActive =
    promotionText.length > 0 &&
    business?.promotionExists !== false &&
    (promotionExpiryMs === null || promotionExpiryMs >= Date.now());

  const dayIndex = new Date().getDay();
  const today = DAYS[dayIndex];
  const openingHours = business?.businessInfo?.openingHours ?? {};
  const todayHours = today ? openingHours[today.key] : undefined;
  const todayLabel = today
    ? today.label
    : 'Today';
  const todaySummary = todayHours
    ? (todayHours.closed
      ? `Closed today (${todayLabel})`
      : `Open ${todayHours.open} - ${todayHours.close} Today (${todayLabel})`)
    : 'Opening hours not provided';

  const tagItems = [
    business?.type ? business.type.replace(/_/g, ' ').replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : null,
    ...cuisines,
    priceRange,
  ].filter(Boolean) as string[];

  const handleOpenMapView = () => {
    if (!resolvedBusinessId) return;
    router.push({
      pathname: '/(tabs)/map',
      params: { businessId: resolvedBusinessId },
    });
  };

  const showToast = (message: string) => {
    setToastText(message);
    toastOpacity.setValue(0);
    Animated.timing(toastOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      Animated.timing(toastOpacity, {
        toValue: 0,
        duration: 400,
        delay: 1200,
        useNativeDriver: true,
      }).start();
    });
  };

  const handleToggleFavourite = async () => {
  const currentUser = auth.currentUser;
  if (!currentUser || !resolvedBusinessId) return;

  const userRef = doc(db, 'users', currentUser.uid);
  const newFavouriteState = !isFavourite;

  // Update UI immediately so the heart icon responds to the tap regardless of
  // whether the Firestore write succeeds — revert only if it actually fails
  setIsFavourite(newFavouriteState);
  showToast(
    newFavouriteState
      ? `${business?.name ?? 'Restaurant'} added to Favourites.`
      : `${business?.name ?? 'Restaurant'} removed from Favourites.`
  );

  try {
    // Update the user's favourites list — this is the critical write.
    // If this fails, revert the optimistic UI update.
    if (newFavouriteState) {
      await updateDoc(userRef, { favourites: arrayUnion(resolvedBusinessId) });
    } else {
      await updateDoc(userRef, { favourites: arrayRemove(resolvedBusinessId) });
    }
  } catch (err) {
    console.error('Failed to update favourites', err);
    // Revert the heart icon only if the user document write itself failed
    setIsFavourite(!newFavouriteState);
    return;
  }

  // Analytics update is best-effort — a failure here (e.g. Cloud Function not
  // yet deployed, or business doc missing) should never revert the heart icon
  try {
    if (newFavouriteState) {
      await incrementBusinessFavourite(resolvedBusinessId);
    } else {
      await decrementBusinessFavourite(resolvedBusinessId);
    }
  } catch (err) {
    console.warn('Failed to update favourite analytics count, ignoring', err);
  }
};

  const handleOpenImage = () => {
    if (!coverImage) return;
    setShowImage(true);
    imageScale.setValue(0.9);
    Animated.spring(imageScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
  };

  const handleOpenDirections = () => {
    const addressParts = [
      business?.location?.address,
      business?.location?.town,
      business?.location?.postcode,
    ].filter(Boolean);
    const addressLabel = addressParts.join(', ');
    const destination = hasCoords
      ? `${coords?.lat},${coords?.lng}`
      : addressLabel;

    if (!destination) return;

    if (Platform.OS === 'ios') {
      setShowMapChoice(true);
      return;
    }

    const url = Platform.select({
      ios: `http://maps.apple.com/?daddr=${encodeURIComponent(destination)}`,
      android: `geo:0,0?q=${encodeURIComponent(destination)}`,
      default: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`,
    });

    if (url) {
      Linking.openURL(url).catch((err) => console.error('Failed to open map app', err));
    }
  };

  const openDirectionsInApp = async (app: 'apple' | 'google') => {
    const addressParts = [
      business?.location?.address,
      business?.location?.town,
      business?.location?.postcode,
    ].filter(Boolean);
    const addressLabel = addressParts.join(', ');
    const destination = hasCoords
      ? `${coords?.lat},${coords?.lng}`
      : addressLabel;

    if (!destination) return;

    if (app === 'apple') {
      const appleUrl = `http://maps.apple.com/?daddr=${encodeURIComponent(destination)}`;
      Linking.openURL(appleUrl).catch((err) => console.error('Failed to open Apple Maps', err));
      return;
    }

    const googleScheme = `comgooglemaps://?daddr=${encodeURIComponent(destination)}`;
    const googleWeb = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;

    try {
      const canOpen = await Linking.canOpenURL(googleScheme);
      const url = canOpen ? googleScheme : googleWeb;
      await Linking.openURL(url);
    } catch (err) {
      console.error('Failed to open Google Maps', err);
      Linking.openURL(googleWeb).catch((fallbackErr) =>
        console.error('Failed to open Google Maps fallback', fallbackErr),
      );
    }
  };

  const handleCallPhone = async (rawPhone: string) => {
    const phone = rawPhone.trim();
    if (!phone) return;

    const normalized = phone.replace(/(?!^\+)\D/g, '');
    const dialValue = normalized || phone;
    const telUrl = Platform.OS === 'ios' ? `telprompt:${dialValue}` : `tel:${dialValue}`;

    try {
      await Linking.openURL(telUrl);
    } catch (err) {
      console.error('Failed to open phone dialer', err);
    }
  };

  const handleOpenWebsite = async (rawWebsite: string) => {
    const website = rawWebsite.trim();
    if (!website) return;

    const hasProtocol = /^https?:\/\//i.test(website);
    const url = hasProtocol ? website : `https://${website}`;

    try {
      const canOpen = await Linking.canOpenURL(url);
      if (!canOpen) return;
      await Linking.openURL(url);
    } catch (err) {
      console.error('Failed to open website', err);
    }
  };

  return (
    <View style={themeStyles.container}>
    <ScrollView style={detailStyles.scroll} contentContainerStyle={detailStyles.content}>
      <View style={detailStyles.titleRow}>
        <TouchableOpacity
          style={detailStyles.backIconButton}
          onPress={handleBack}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="arrow-back" size={24} color={themeStyles.text.color} />
        </TouchableOpacity>
        <Text
          pointerEvents="none"
          style={[
            detailStyles.title,
            detailStyles.titleCentered,
            { color: themeStyles.text.color },
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {business?.name}
        </Text>
        <TouchableOpacity
          style={detailStyles.favouriteButton}
          onPress={handleToggleFavourite}
          testID="favourite-toggle"
          accessibilityLabel="Toggle favourite"
        >
          <Ionicons
            name={isFavourite ? 'heart' : 'heart-outline'}
            size={26}
            color={themeStyles.text.color}
          />
        </TouchableOpacity>
      </View>

      {loading && (
        <View style={detailStyles.centered}>
          <ActivityIndicator size="large" color={themeStyles.text.color} />
          <Text style={[detailStyles.statusText, { color: themeStyles.text.color }]}>
            Loading restaurant…
          </Text>
        </View>
      )}

      {!loading && error && (
        <View style={detailStyles.centered}>
          <Text style={[detailStyles.errorText, { color: '#FF6B6B' }]}>{error}</Text>
        </View>
      )}

      {!loading && !error && business && (
        <>

          {coverImage ? (
            <TouchableOpacity activeOpacity={0.9} onPress={handleOpenImage}>
              <Image source={{ uri: coverImage }} style={detailStyles.coverImage} />
            </TouchableOpacity>
          ) : (
            <View style={detailStyles.coverPlaceholder}>
              <Text style={detailStyles.coverPlaceholderText}>Cover image unavailable</Text>
            </View>
          )}

          {tagItems.length > 0 && (
            <View style={detailStyles.tagsRow}>
              {tagItems.slice(0, 6).map((tag, index) => (
                <View key={`${tag}-${index}`} style={detailStyles.tagChip}>
                  <Text style={detailStyles.tagText}>{tag}</Text>
                </View>
              ))}
            </View>
          )}

          <Text style={[detailStyles.descriptionText, { color: themeStyles.subtitle.color }]}>
            {description}
          </Text>

          {isPromotionActive && (
            <Text style={detailStyles.promotionText}>
              {promotionText}
            </Text>
          )}

          <TouchableOpacity
            style={[
              detailStyles.openingRow,
              { backgroundColor: (themeStyles.input as any)?.backgroundColor ?? '#F3F4F6' },
            ]}
            onPress={() => setShowHours(true)}
          >
            <Text style={[detailStyles.openingLabel, { color: themeStyles.text.color }]}>
              {todaySummary}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={themeStyles.subtitle.color}
              style={detailStyles.openingChevron}
            />
          </TouchableOpacity>

            <View style={detailStyles.sectionHeaderRow}>
              <Text style={[detailStyles.sectionHeader, { color: themeStyles.text.color }]}>Location</Text>
            </View>

            <View style={detailStyles.addressRow}>
              <Ionicons name="location" size={18} color={themeStyles.subtitle.color} />
              <View style={detailStyles.addressTextGroup}>
                <Text style={[detailStyles.addressText, { color: themeStyles.text.color }]}>
                  {business.location?.address ?? 'Address coming soon'}
                </Text>
                <Text style={[detailStyles.addressText, { color: themeStyles.subtitle.color }]}>
                  {[business.location?.town, business.location?.postcode].filter(Boolean).join(', ') ||
                    'Lanarkshire'}
                </Text>
              </View>
            </View>

            <TouchableOpacity style={detailStyles.mapCard} activeOpacity={0.9} onPress={handleOpenMapView}>
              {hasCoords ? (
                <MapView
                  style={detailStyles.mapView}
                  pointerEvents="none"
                  initialRegion={{
                    latitude: coords?.lat ?? 0,
                    longitude: coords?.lng ?? 0,
                    latitudeDelta: 0.003,
                    longitudeDelta: 0.003,
                  }}
                >
                  <Marker coordinate={{ latitude: coords?.lat ?? 0, longitude: coords?.lng ?? 0 }} />
                </MapView>
              ) : (
                <View style={detailStyles.mapPlaceholder}>
                  <Text style={detailStyles.mapPlaceholderText}>Map unavailable</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                detailStyles.directionsButton,
                { backgroundColor: (themeStyles.input as any)?.backgroundColor ?? '#F3F4F6' },
              ]}
              onPress={handleOpenDirections}
            >
              <Text style={[detailStyles.directionsText, { color: themeStyles.text.color }]}>
                Navigate In Maps
              </Text>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={themeStyles.subtitle.color}
                style={detailStyles.directionsIcon}
              />
            </TouchableOpacity>

            {(business.businessInfo?.phoneNumber || business.businessInfo?.website) ? (
              <>
                <View style={detailStyles.sectionHeaderRow}>
                  <Text style={[detailStyles.sectionHeader, { color: themeStyles.text.color }]}>Contact</Text>
                </View>
                <View
                  style={[
                    detailStyles.contactCard,
                    { backgroundColor: (themeStyles.input as any)?.backgroundColor ?? '#F3F4F6' },
                  ]}
                >
                  {business.businessInfo?.phoneNumber ? (
                    <TouchableOpacity
                      style={detailStyles.contactRow}
                      onPress={() => handleCallPhone(business.businessInfo?.phoneNumber ?? '')}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel={`Call ${business.businessInfo.phoneNumber}`}
                    >
                      <Ionicons name="call" size={18} color={themeStyles.subtitle.color} />
                      <Text style={[detailStyles.contactText, { color: themeStyles.text.color }]}>
                        {business.businessInfo.phoneNumber}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                  {business.businessInfo?.website ? (
                    <TouchableOpacity
                      style={detailStyles.contactRow}
                      onPress={() => handleOpenWebsite(business.businessInfo?.website ?? '')}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel={`Open website ${business.businessInfo.website}`}
                    >
                      <Ionicons name="globe" size={18} color={themeStyles.subtitle.color} />
                      <Text style={[detailStyles.contactText, { color: themeStyles.text.color }]}>
                        {business.businessInfo.website}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </>
            ) : null}
          </>
        )}

        <Modal transparent visible={showHours} animationType="fade" onRequestClose={() => setShowHours(false)}>
          <View style={detailStyles.modalBackdrop}>
            <View
              style={[
                detailStyles.modalCard,
                { backgroundColor: colorScheme === 'dark' ? '#1E1E1E' : '#FFFFFF' },
              ]}
            >
              <View style={detailStyles.modalHeader}>
                <Text style={[detailStyles.modalTitle, { color: themeStyles.text.color }]}>Opening Times</Text>
                <TouchableOpacity onPress={() => setShowHours(false)}>
                  <Ionicons name="close" size={18} color={themeStyles.text.color} />
                </TouchableOpacity>
              </View>
              {DAYS.map((day) => {
                const hours = openingHours[day.key];
                const isToday = day.key === today?.key;
                const value = hours
                  ? (hours.closed ? '— closed —' : `${hours.open} - ${hours.close}`)
                  : '—';
                return (
                  <View key={day.key} style={detailStyles.modalRow}>
                    <Text
                      style={[
                        detailStyles.modalDay,
                        { color: themeStyles.subtitle.color },
                        isToday ? detailStyles.modalDayActive : null,
                        isToday ? { color: themeStyles.text.color } : null,
                      ]}
                    >
                      {day.label}
                    </Text>
                    <Text
                      style={[
                        detailStyles.modalTime,
                        { color: themeStyles.subtitle.color },
                        isToday ? detailStyles.modalDayActive : null,
                        isToday ? { color: themeStyles.text.color } : null,
                      ]}
                    >
                      {value}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </Modal>

        <Modal transparent visible={showImage} animationType="fade" onRequestClose={() => setShowImage(false)}>
          <TouchableWithoutFeedback onPress={() => setShowImage(false)}>
            <View
              style={[
                detailStyles.imageBackdrop,
                { backgroundColor: colorScheme === 'dark' ? 'rgba(0,0,0,0.9)' : 'rgba(0,0,0,0.8)' },
              ]}
            >
              <TouchableOpacity
                style={detailStyles.imageCloseButton}
                onPress={() => setShowImage(false)}
              >
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableWithoutFeedback>
                <Animated.View style={[detailStyles.imageWrapper, { transform: [{ scale: imageScale }] }]}
                >
                  <Image source={{ uri: coverImage ?? undefined }} style={detailStyles.fullscreenImage} />
                </Animated.View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>

        <Modal
          transparent
          visible={showMapChoice}
          animationType="fade"
          onRequestClose={() => setShowMapChoice(false)}
        >
          <TouchableWithoutFeedback onPress={() => setShowMapChoice(false)}>
            <View style={detailStyles.modalBackdrop}>
              <TouchableWithoutFeedback>
                <View
                  style={[
                    detailStyles.modalCard,
                    { backgroundColor: colorScheme === 'dark' ? '#1E1E1E' : '#FFFFFF' },
                  ]}
                >
                  <View style={detailStyles.mapChoiceHeader}>
                    <Text
                      style={[detailStyles.mapChoiceTitle, { color: themeStyles.text.color }]}
                      onTextLayout={(event) => {
                        const lineCount = event.nativeEvent.lines.length || 1;
                        setMapChoiceTitleLineCount((prev) => (prev === lineCount ? prev : lineCount));
                      }}
                    >
                      Where would you like to open this?
                    </Text>
                    <TouchableOpacity
                      style={[
                        detailStyles.mapChoiceCloseButton,
                        mapChoiceTitleLineCount > 1
                          ? detailStyles.mapChoiceCloseButtonMultiLine
                          : detailStyles.mapChoiceCloseButtonSingleLine,
                      ]}
                      onPress={() => setShowMapChoice(false)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="close" size={22} color={themeStyles.text.color} />
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity
                    style={[
                      detailStyles.mapChoiceButton,
                      { backgroundColor: colorScheme === 'dark' ? '#2A2A2A' : '#F3F4F6' },
                    ]}
                    onPress={() => {
                      setShowMapChoice(false);
                      openDirectionsInApp('apple');
                    }}
                  >
                    <Text style={[detailStyles.mapChoiceText, { color: themeStyles.text.color }]}>Apple Maps</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      detailStyles.mapChoiceButton,
                      { backgroundColor: colorScheme === 'dark' ? '#2A2A2A' : '#F3F4F6' },
                    ]}
                    onPress={() => {
                      setShowMapChoice(false);
                      openDirectionsInApp('google');
                    }}
                  >
                    <Text style={[detailStyles.mapChoiceText, { color: themeStyles.text.color }]}>Google Maps</Text>
                  </TouchableOpacity>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>

      </ScrollView>
      <Animated.View
        pointerEvents="none"
        style={[detailStyles.toast, { opacity: toastOpacity }]}
      >
        <Text style={detailStyles.toastText}>{toastText}</Text>
      </Animated.View>
    </View>
  );
}

const detailStyles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 18,
    flexGrow: 1,
  },
  scroll: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleCentered: {
    flex: 1,
    minWidth: 0,
    textAlign: 'center',
    marginHorizontal: 12,
  },
  backIconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    borderRadius: 12,
    zIndex: 2,
  },
  favouriteButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    borderRadius: 12,
  },
    minHeight: 52,
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  statusText: {
    marginTop: 12,
    flexShrink: 1,
    fontSize: 14,
  },
  errorText: {
    alignItems: 'flex-start',
    textAlign: 'center',
    gap: 8,
  },
  title: {
    fontSize: 24,
    paddingVertical: 6,
    fontWeight: '800',
  },
  coverImage: {
    width: '100%',
    height: 190,
    borderRadius: 18,
    backgroundColor: '#E5E7EB',
  },
  coverPlaceholder: {
    width: '100%',
    height: 190,
    borderRadius: 18,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverPlaceholderText: {
    color: '#6B7280',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  tagChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  tagText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '600',
  },
  descriptionText: {
    fontSize: 15,
    color: '#4B5563',
    lineHeight: 22,
  },
  promotionText: {
    fontSize: 15,
    fontStyle: 'italic',
    color: '#0A84FF',
    textAlign: 'center',
    marginVertical: 4,
  },
  openingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  openingLabel: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '600',
    flex: 1,
    flexShrink: 1,
    paddingRight: 8,
  },
  openingChevron: {
    flexShrink: 0,
    marginLeft: 4,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  addressTextGroup: {
    flex: 1,
  },
  addressText: {
    fontSize: 14,
    color: '#374151',
  },
  mapCard: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
  },
  mapView: {
    height: 140,
    width: '100%',
  },
  mapPlaceholder: {
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapPlaceholderText: {
    color: '#6B7280',
  },
  directionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  directionsText: {
    fontWeight: '700',
    flex: 1,
    flexShrink: 1,
    textAlign: 'center',
    paddingLeft: 18,
  },
  directionsIcon: {
    marginLeft: 8,
    flexShrink: 0,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  sectionMeta: {
    fontSize: 12,
    color: '#6B7280',
  },
  contactCard: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    gap: 10,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    minWidth: 0,
  },
  contactText: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
    flexShrink: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 560,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    padding: 16,
    gap: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    flexShrink: 1,
    paddingRight: 8,
  },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  modalDay: {
    fontSize: 15,
    color: '#374151',
    flex: 1,
    flexShrink: 1,
    paddingRight: 8,
  },
  modalDayActive: {
    fontWeight: '700',
  },
  modalTime: {
    fontSize: 15,
    color: '#374151',
    marginLeft: 8,
    flexShrink: 0,
    textAlign: 'right',
  },
  imageBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  imageWrapper: {
    width: '100%',
    maxHeight: '75%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  fullscreenImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  imageCloseButton: {
    position: 'absolute',
    top: 48,
    right: 20,
    padding: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  mapChoiceButton: {
    minHeight: 52,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    justifyContent: 'center',
  },
  mapChoiceText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    flexShrink: 1,
  },
  mapChoiceHeader: {
    position: 'relative',
    minHeight: 28,
  },
  mapChoiceTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    flexShrink: 1,
    paddingRight: 40,
  },
  mapChoiceCloseButton: {
    position: 'absolute',
    right: 0,
    padding: 6,
    borderRadius: 18,
  },
  mapChoiceCloseButtonSingleLine: {
    top: '50%',
    transform: [{ translateY: -17 }],
  },
  mapChoiceCloseButtonMultiLine: {
    top: 0,
  },
  toast: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: '45%',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
  },
});