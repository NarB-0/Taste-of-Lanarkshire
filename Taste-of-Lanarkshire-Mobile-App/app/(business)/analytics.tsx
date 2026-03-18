import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  useColorScheme,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { getStyle } from '@/constants/styles';
import { fetchBusinessTotals, fetchViewsLast7Days } from '@/services/analyticsService';
import { auth } from '@/config/firebase';
import { LogoImageCropped } from '@/components/logo_image_cropped';

interface BusinessAnalytics {
  views: number;
  favourites: number;
}

interface ChartPoint {
  label: string;
  views: number;
  dateKey: string;
}

export default function AnalyticsScreen() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const localStyles = getLocalStyles(scheme);
  const isDark = scheme === 'dark';

  const [analytics, setAnalytics] = useState<BusinessAnalytics | null>(null);
  const [chartData, setChartData] = useState<ChartPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const rawViews = chartData.map((item) => item.views);
  const rawMax = Math.max(...rawViews, 0);
  // round max up to a clean number
  const niceMax =
    rawMax <= 10
      ? 10
      : rawMax <= 50
        ? Math.ceil(rawMax / 5) * 5
        : Math.ceil(rawMax / 10) * 10;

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
        setChartData([]);
        return;
      }

      const [totals, last7Days] = await Promise.all([
        fetchBusinessTotals(currentUser.uid),
        fetchViewsLast7Days(currentUser.uid),
      ]);

      setAnalytics({
        views: totals.views,
        favourites: totals.favourites,
      });

      setChartData(last7Days);
    } catch (err: any) {
      console.error('Error loading analytics:', err);
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, localStyles.centered]}>
        <ActivityIndicator size="large" color={scheme === 'dark' ? '#fff' : '#000'} />
        <Text style={localStyles.helperText}>Loading analytics...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, localStyles.centered]}>
        <Text style={localStyles.errorText}>{error}</Text>
        <TouchableOpacity
          testID="retry-button"
          style={localStyles.retryButton}
          onPress={loadAnalytics}
        >
          <Text style={localStyles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!analytics) {
    return (
      <View style={[styles.container, localStyles.centered]}>
        <Text style={localStyles.emptyText}>No analytics data available</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={localStyles.banner}>
        <LogoImageCropped style={localStyles.bannerLogo} />
      </View>

      <ScrollView
        contentContainerStyle={localStyles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={localStyles.titleRow}>
          <Text style={localStyles.titleText}>Business Insights</Text>
        </View>

        <View style={localStyles.section}>
          <Text style={localStyles.sectionTitle}>Summary</Text>

          <View style={localStyles.statsGrid}>
            <View style={localStyles.card}>
              <Text style={localStyles.statLabel}>Profile Views</Text>
              <Text style={localStyles.statValue}>
                {analytics.views.toLocaleString()}
              </Text>
            </View>

            <View style={localStyles.card}>
              <Text style={localStyles.statLabel}>Favourites</Text>
              <Text style={localStyles.statValue}>
                {analytics.favourites.toLocaleString()}
              </Text>
            </View>
          </View>
        </View>

        <View style={localStyles.section}>
          <Text style={localStyles.sectionTitle}>Engagement</Text>

          <View style={localStyles.chartCard}>
            <Text style={localStyles.chartLabel}>Profile Views</Text>
            <Text style={localStyles.chartValue}>
              {analytics.views.toLocaleString()}
            </Text>
            <Text style={localStyles.chartSubText}>Last 7 Days</Text>

            <LineChart
              data={{
                labels: chartData.map((item) => item.label),
                datasets: [
                  {
                    data: rawViews.length > 0 ? rawViews : [0],
                    color: (opacity = 1) => `rgba(37, 99, 235, ${opacity})`,
                    strokeWidth: 2,
                  },
                  {
                    data: Array(rawViews.length > 0 ? rawViews.length : 1).fill(niceMax),
                    color: () => 'rgba(0,0,0,0)',
                    strokeWidth: 0,
                  },
                ],
              }}
              width={Dimensions.get('window').width - 32}
              height={220}
              fromZero
              segments={5}
              formatYLabel={(value) => `${Math.round(Number(value))}`}
              chartConfig={{
                backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF',
                backgroundGradientFrom: isDark ? '#1E1E1E' : '#FFFFFF',
                backgroundGradientTo: isDark ? '#1E1E1E' : '#FFFFFF',
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(37, 99, 235, ${opacity})`,
                labelColor: (opacity = 1) =>
                  isDark
                    ? `rgba(255, 255, 255, ${opacity})`
                    : `rgba(17, 17, 17, ${opacity})`,
                style: { borderRadius: 12 },
                propsForBackgroundLines: {
                  strokeDasharray: '',
                  stroke: isDark ? '#333' : '#E5E5E5',
                },
                propsForDots: {
                  r: '4',
                },
              }}
              bezier
              style={localStyles.chart}
              withInnerLines
              withOuterLines={false}
              withVerticalLines={false}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function getLocalStyles(scheme: string) {
  const dark = scheme === 'dark';

  return StyleSheet.create({
    centered: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    helperText: {
      marginTop: 10,
      fontSize: 14,
      color: dark ? '#fff' : '#000',
    },
    errorText: {
      color: '#ef4444',
      textAlign: 'center',
      marginBottom: 20,
      fontSize: 14,
    },
    retryButton: {
      height: 44,
      paddingHorizontal: 16,
      borderRadius: 12,
      backgroundColor: dark ? '#FFFFFF' : '#2F2F2F',
      alignItems: 'center',
      justifyContent: 'center',
    },
    retryButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: dark ? '#111' : '#fff',
    },
    emptyText: {
      fontSize: 14,
      color: dark ? '#fff' : '#000',
    },
    banner: {
      height: 84,
      backgroundColor: dark ? '#111' : '#e1e1e1',
      justifyContent: 'flex-end',
      alignItems: 'center',
      paddingBottom: 18,
    },
    bannerLogo: {
      width: 300,
      height: 22,
      resizeMode: 'contain',
    },
    scrollContent: {
      paddingBottom: 24,
    },
    titleRow: {
      paddingHorizontal: 16,
      paddingTop: 22,
      paddingBottom: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    titleText: {
      fontSize: 26,
      fontWeight: '700',
      color: dark ? '#fff' : '#000',
      textAlign: 'center',
    },
    section: {
      paddingHorizontal: 16,
      paddingBottom: 16,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: dark ? '#fff' : '#111',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 12,
    },
    statsGrid: {
      gap: 12,
    },
    card: {
      padding: 16,
      borderRadius: 16,
      backgroundColor: dark ? '#1E1E1E' : '#F7F7F7',
      borderWidth: 1,
      borderColor: dark ? '#333' : '#DDD',
    },
    statLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: dark ? '#CCC' : '#666',
      marginBottom: 4,
    },
    statValue: {
      fontSize: 24,
      fontWeight: '700',
      color: dark ? '#fff' : '#111',
    },
    chartCard: {
      padding: 16,
      borderRadius: 16,
      backgroundColor: dark ? '#1E1E1E' : '#F7F7F7',
      borderWidth: 1,
      borderColor: dark ? '#333' : '#DDD',
      alignItems: 'center',
    },
    chartLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: dark ? '#fff' : '#111',
    },
    chartValue: {
      fontSize: 28,
      fontWeight: '700',
      color: dark ? '#fff' : '#111',
      marginTop: 4,
    },
    chartSubText: {
      fontSize: 13,
      color: dark ? '#CCC' : '#666',
      marginTop: 4,
      marginBottom: 12,
    },
    chart: {
      marginTop: 8,
      borderRadius: 12,
    },
  });
}