import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import { doc, getDoc } from 'firebase/firestore';
import { useLocalSearchParams, useRouter, useSegments } from 'expo-router';

import { db } from '@/config/firebase';
import { getStyle } from '@/constants/styles';

type BusinessDoc = {
  name: string;
  type?: string;
  featured?: boolean;
  avgRating?: number;
  reviewCount?: number;
  location?: {
    address?: string;
    town?: string;
    postcode?: string;
  };
  businessInfo?: {
    cuisine?: string[];
    priceRange?: string;
    description?: string;
    phoneNumber?: string;
    website?: string;
    openingHours?: Record<string, string>;
  };
  media?: {
    photos?: string[];
  };
};

export default function BusinessDetailScreen() {
  const { businessId, returnTo } = useLocalSearchParams<{ 
    businessId?: string | string[];
    returnTo?: string;
  }>();
  const resolvedBusinessId = useMemo(
    () => (Array.isArray(businessId) ? businessId[0] : businessId),
    [businessId],
  );

  const colorScheme = useColorScheme() ?? 'light';
  const themeStyles = getStyle(colorScheme);
  const router = useRouter();
  const segments = useSegments();

  const handleBack = () => {
    // If returnTo parameter is provided, navigate there (use replace to avoid adding to stack)
    if (returnTo) {
      router.replace(returnTo as any);
      return;
    }
    
    // Check if we can go back in navigation history
    // If we came from map (which is in tabs), navigate explicitly to map
    const isFromMap = segments.includes('map') || segments.length === 2; // tabs/business/[id] means we're in tabs
    
    if (isFromMap || segments.length <= 2) {
      // Navigate explicitly to map screen (use replace to avoid adding to navigation stack)
      router.replace('/(tabs)/map');
    } else {
      // Otherwise use default back behavior
      router.back();
    }
  };

  const [business, setBusiness] = useState<BusinessDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const cuisines = business?.businessInfo?.cuisine?.join(', ') ?? '—';
  const description = business?.businessInfo?.description ?? 'Description coming soon.';
  const priceRange = business?.businessInfo?.priceRange ?? 'Not specified';

  return (
    <ScrollView style={themeStyles.container} contentContainerStyle={detailStyles.content}>
      <TouchableOpacity style={detailStyles.closeButton} onPress={handleBack}>
        <Text style={detailStyles.closeButtonText}>Back</Text>
      </TouchableOpacity>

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
          <Text style={[detailStyles.title, { color: themeStyles.text.color }]}>
            {business.name}
          </Text>
          <Text style={detailStyles.subtitle}>
            {(business.type ?? 'Restaurant').replace(/_/g, ' ').replace(/(^|\s)\S/g, (c) => c.toUpperCase())}
            {business.avgRating ? ` • ★ ${business.avgRating.toFixed(1)}` : ''}
            {business.reviewCount ? ` (${business.reviewCount} reviews)` : ''}
          </Text>

          <View style={detailStyles.section}>
            <Text style={detailStyles.sectionLabel}>Address</Text>
            <Text style={detailStyles.sectionValue}>
              {business.location?.address ?? 'Address coming soon'}
            </Text>
            <Text style={detailStyles.sectionValue}>
              {[business.location?.town, business.location?.postcode].filter(Boolean).join(', ') ||
                'Lanarkshire'}
            </Text>
          </View>

          <View style={detailStyles.section}>
            <Text style={detailStyles.sectionLabel}>Cuisines</Text>
            <Text style={detailStyles.sectionValue}>{cuisines}</Text>
          </View>

          <View style={detailStyles.section}>
            <Text style={detailStyles.sectionLabel}>Price range</Text>
            <Text style={detailStyles.sectionValue}>{priceRange}</Text>
          </View>

          <View style={detailStyles.section}>
            <Text style={detailStyles.sectionLabel}>Description</Text>
            <Text style={detailStyles.sectionValue}>{description}</Text>
          </View>

          <View style={detailStyles.section}>
            <Text style={detailStyles.sectionLabel}>Contact</Text>
            <Text style={detailStyles.sectionValue}>
              {business.businessInfo?.phoneNumber ?? 'Phone not provided'}
            </Text>
            <Text style={detailStyles.sectionValue}>
              {business.businessInfo?.website ?? 'Website not provided'}
            </Text>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const detailStyles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 18,
    flexGrow: 1,
  },
  closeButton: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#E8ECF2',
    marginBottom: 8,
  },
  closeButtonText: {
    color: '#1F2933',
    fontWeight: '600',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  statusText: {
    marginTop: 12,
    fontSize: 14,
  },
  errorText: {
    fontSize: 15,
    textAlign: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 15,
    color: '#6B7280',
  },
  section: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#F5F7FA',
  },
  sectionLabel: {
    fontSize: 13,
    textTransform: 'uppercase',
    color: '#6B7280',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  sectionValue: {
    fontSize: 15,
    color: '#1F2933',
    marginBottom: 4,
  },
});


