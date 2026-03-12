import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  useColorScheme,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { getStyle } from '@/constants/styles';
import { fetchBusinessTotals } from '@/services/analyticsService';
import { auth } from '@/config/firebase';

interface BusinessAnalytics {
  views: number;
  favourites: number;
}

export default function AnalyticsScreen() {
  const styles = getStyle(useColorScheme());

  const [analytics, setAnalytics] = useState<BusinessAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      const currentUser = auth.currentUser;

      if (!currentUser) {
        setError('Please sign in to view analytics.');
        setAnalytics(null);
        return;
      }

      const totals = await fetchBusinessTotals(currentUser.uid);

      setAnalytics({
        views: totals.views,
        favourites: totals.favourites,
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
    <ScrollView style={styles.container}>
      <View style={analyticsStyles.header}>
        <Text style={[styles.text, analyticsStyles.title]}>Business Insights</Text>
      </View>

      <View style={analyticsStyles.section}>
        <Text style={[styles.text, analyticsStyles.sectionTitle]}>Summary</Text>

        <View style={analyticsStyles.statsGrid}>
          <View style={[analyticsStyles.statCard, styles.alternate]}>
            <Text style={[styles.text, analyticsStyles.statLabel]}>Profile Views</Text>
            <Text style={[styles.text, analyticsStyles.statValue]}>
              {analytics.views.toLocaleString()}
            </Text>
          </View>

          <View style={[analyticsStyles.statCard, styles.alternate]}>
            <Text style={[styles.text, analyticsStyles.statLabel]}>Favourites</Text>
            <Text style={[styles.text, analyticsStyles.statValue]}>
              {analytics.favourites.toLocaleString()}
            </Text>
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
    flex: 1,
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
    marginBottom: 8,
    textAlign: 'center',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  statsGrid: {
    gap: 12,
  },
  statCard: {
    padding: 16,
    borderRadius: 18,
  },
  statLabel: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});