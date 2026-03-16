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
  const styles = getStyle(useColorScheme());
  const isDark = useColorScheme() === 'dark';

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

      <View style={analyticsStyles.section}>
        <Text style={[styles.text, analyticsStyles.sectionTitle]}>Engagement</Text>

        <View style={[analyticsStyles.chartContainer, styles.alternate]}>
          <Text style={[styles.text, analyticsStyles.chartLabel]}>Profile Views</Text>
          <Text style={[styles.text, analyticsStyles.chartSubLabel]}>
            {analytics.views.toLocaleString()}
          </Text>
          <Text style={analyticsStyles.chartChange}>Last 7 Days</Text>

          <LineChart
            data={{
              labels: chartData.map((item) => item.label),
              datasets: [
                {
                  data: rawViews,
                  color: (opacity = 1) => `rgba(37, 99, 235, ${opacity})`,
                  strokeWidth: 2,
                },
                {
                  // invisible guide dataset to force a cleaner Y-axis max
                  data: Array(rawViews.length).fill(niceMax),
                  color: () => 'rgba(0,0,0,0)',
                  strokeWidth: 0,
                },
              ],
            }}
            width={Dimensions.get('window').width - 64}
            height={220}
            fromZero
            segments={5}
            formatYLabel={(value) => `${Math.round(Number(value))}`}
            chartConfig={{
              backgroundColor: isDark ? '#1f2937' : '#ffffff',
              backgroundGradientFrom: isDark ? '#1f2937' : '#ffffff',
              backgroundGradientTo: isDark ? '#1f2937' : '#ffffff',
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(37, 99, 235, ${opacity})`,
              labelColor: (opacity = 1) =>
                isDark
                  ? `rgba(255, 255, 255, ${opacity})`
                  : `rgba(0, 0, 0, ${opacity})`,
              style: { borderRadius: 16 },
              propsForBackgroundLines: {
                strokeDasharray: '',
                stroke: isDark ? '#374151' : '#e5e7eb',
              },
              propsForDots: {
                r: '4',
              },
            }}
            bezier
            style={analyticsStyles.chart}
            withInnerLines
            withOuterLines={false}
            withVerticalLines={false}
          />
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
  chartContainer: {
    padding: 16,
    borderRadius: 18,
    alignItems: 'center',
  },
  chartLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  chartSubLabel: {
    fontSize: 28,
    fontWeight: 'bold',
    marginVertical: 4,
  },
  chartChange: {
    fontSize: 14,
    color: '#059669',
    marginBottom: 16,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
});