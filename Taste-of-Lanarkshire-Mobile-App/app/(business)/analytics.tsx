import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  useColorScheme,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db, auth } from '@/config/firebase';
import { getStyle } from '@/constants/styles';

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

  // (kept for next commits)
  const [yearModalVisible, setYearModalVisible] = useState(false);
  const [monthModalVisible, setMonthModalVisible] = useState(false);
  const [chartExpanded, setChartExpanded] = useState(false);

  const generateHistory = (): number[] => {
    // still mock for now (real-data plan below)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
          testID="retry-button"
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
    <ScrollView style={styles.container} ref={scrollViewRef}>
      <View style={analyticsStyles.header}>
        <Text style={[styles.text, analyticsStyles.title]}>Business Insights</Text>

        <View style={analyticsStyles.timeFrameWrapper}>
          <View style={analyticsStyles.timeFrameContainer}>
            <TouchableOpacity
              style={[
                analyticsStyles.timeFrameButton,
                { backgroundColor: isDark ? '#374151' : '#e5e7eb' },
                timeFrame === 'last7days' && analyticsStyles.timeFrameButtonActive,
              ]}
              onPress={() => setTimeFrame('last7days')}
            >
              <Text
                style={[
                  styles.text,
                  analyticsStyles.timeFrameText,
                  timeFrame === 'last7days' && analyticsStyles.timeFrameTextActive,
                ]}
              >
                Last 7 Days
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                analyticsStyles.timeFrameButton,
                { backgroundColor: isDark ? '#374151' : '#e5e7eb' },
                timeFrame === 'custom' && analyticsStyles.timeFrameButtonActive,
              ]}
              onPress={() => setTimeFrame('custom')}
            >
              <Text
                style={[
                  styles.text,
                  analyticsStyles.timeFrameText,
                  timeFrame === 'custom' && analyticsStyles.timeFrameTextActive,
                ]}
              >
                Custom
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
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
    borderRadius: 16,
  },
  header: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  timeFrameWrapper: {
    alignItems: 'center',
  },
  timeFrameContainer: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
  },
  timeFrameButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 18, 
  },
  timeFrameButtonActive: {
    backgroundColor: '#2563eb',
  },
  timeFrameText: {
    fontSize: 14,
  },
  timeFrameTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
});
