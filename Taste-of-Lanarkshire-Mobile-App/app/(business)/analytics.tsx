import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  useColorScheme,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db, auth } from '@/config/firebase';
import { getStyle } from '@/constants/styles';
import { TouchableOpacity } from 'react-native';


interface BusinessAnalytics {
  views: number;
  clicks: number;
  favourites: number;
  avgRating: number;
  viewsHistory?: number[];
}

type TimeFrame = 'last7days' | 'custom';

interface CustomDateFilter {
  year: string;
  month: string;
}

export default function AnalyticsScreen() {
  const styles = getStyle(useColorScheme());
  const isDark = useColorScheme() === 'dark';
  const scrollViewRef = useRef<ScrollView>(null);
  
  const [timeFrame, setTimeFrame] = useState<TimeFrame>('last7days');
  const [customFilter, setCustomFilter] = useState<CustomDateFilter>({
    year: 'all',
    month: 'all',
  });
  const [analytics, setAnalytics] = useState<BusinessAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [yearModalVisible, setYearModalVisible] = useState(false);
  const [monthModalVisible, setMonthModalVisible] = useState(false);
  const [chartExpanded, setChartExpanded] = useState(false);

  const currentYear = new Date().getFullYear();
  const years = ['all', ...Array.from({ length: 5 }, (_, i) => String(currentYear - i))];
  const months = [
    'all',
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  const generateHistory = (): number[] => {
    const dataLength = timeFrame === 'last7days' ? 7 : 30;
    return Array.from({ length: dataLength }, (_, i) => {
      const base = 50;
      const variance = Math.sin(i / 3) * 25;
      const random = Math.random() * 15;
      return Math.floor(base + variance + random);
    });
  };

  useEffect(() => {
    loadAnalytics();
  }, [timeFrame, customFilter]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      const userId = auth.currentUser?.uid;
      if (!userId) {
        setError('Not authenticated');
        return;
      }

      const businessesQuery = query(
        collection(db, 'businesses'),
        where('ownerId', '==', userId)
      );

      const businessesSnapshot = await getDocs(businessesQuery);

      if (businessesSnapshot.empty) {
        setError('No business found for this account. Please register a business first.');
        return;
      }

      const businessDoc = businessesSnapshot.docs[0];
      const businessData = businessDoc.data();

      setAnalytics({
        views: businessData.analytics?.views || 0,
        clicks: businessData.analytics?.clickThroughs || 0,
        favourites: businessData.analytics?.saves || 0,
        avgRating: businessData.avgRating || 0,
        viewsHistory: generateHistory(),
      });
    } catch (err: any) {
      console.error('Error loading analytics:', err);
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, analyticsStyles.centered]}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={[styles.text, { marginTop: 10 }]}>Loading analytics...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, analyticsStyles.centered]}>
        <Text style={[styles.text, analyticsStyles.errorText]}>{error}</Text>
        <TouchableOpacity
          style={analyticsStyles.retryButton}
          onPress={loadAnalytics}
        >
          <Text style={[styles.text, { color: '#ffffff' }]}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!analytics) {
    return (
      <View style={[styles.container, analyticsStyles.centered]}>
        <Text style={styles.text}>No analytics data available</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Analytics Loaded</Text>
    </View>
  );
}

const analyticsStyles = StyleSheet.create({
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#ef4444',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#2563eb',
    borderRadius: 8,
  },
});