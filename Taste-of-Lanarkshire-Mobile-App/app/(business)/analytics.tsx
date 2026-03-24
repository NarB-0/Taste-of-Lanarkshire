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
import { getStyle, getColors } from '@/constants/styles';
import { subscribeToBusinessTotals, subscribeToViewsLast7Days } from '@/services/analyticsService';
import { auth } from '@/config/firebase';

/** Dashboard-aligned text + buttons; chart keeps original blue (see LineChart below). */
function filterPalette(scheme: string) {
  const dark = scheme === 'dark';
  return {
    primary: dark ? '#BAE6FD' : '#111827',
    primaryText: dark ? '#111827' : '#F9FAFB',
    secondary: dark ? '#E0F2FE' : '#DBEAFE',
    text: dark ? '#FFFFFF' : '#111827',
  };
}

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
  const themeColors = getColors(scheme);
  const filter = filterPalette(scheme);
  const localStyles = getLocalStyles(scheme, themeColors, filter);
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

  // sum of views over the last 7 days for the chart card header
  const last7DaysTotal = chartData.reduce((sum, item) => sum + item.views, 0);

  useEffect(() => {
    const unsubscribe = loadAnalytics();
    return unsubscribe;
  }, []);

  const loadAnalytics = () => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      setError('Please sign in to view analytics.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribeTotals = subscribeToBusinessTotals(
      currentUser.uid,
      (totals) => {
        setAnalytics({
          views: totals.views,
          favourites: totals.favourites,
        });
        setLoading(false);
      }
    );

    const unsubscribeViews = subscribeToViewsLast7Days(
      currentUser.uid,
      (data) => {
        setChartData(data);
      }
    );

    return () => {
      unsubscribeTotals();
      unsubscribeViews();
    };
  };

  if (loading) {
    return (
      <View style={[styles.container, localStyles.centered]}>
        <ActivityIndicator size="large" color={filter.primary} />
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
      <ScrollView
        contentContainerStyle={localStyles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={localStyles.titleRow}>
          <Text style={localStyles.titleText}>Business Insights</Text>
          <View style={localStyles.titleAccent} />
        </View>

        <View style={localStyles.section}>
          <View style={localStyles.sectionTitleRow}>
            <View style={localStyles.sectionAccentBar} />
            <Text style={localStyles.sectionTitle}>Summary</Text>
          </View>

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
          <View style={localStyles.sectionTitleRow}>
            <View style={localStyles.sectionAccentBar} />
            <Text style={localStyles.sectionTitle}>Engagement</Text>
          </View>

          <View style={localStyles.chartCard}>
            <Text style={localStyles.chartLabel}>Profile Views</Text>
            <Text style={localStyles.chartHeroValue}>
              {last7DaysTotal.toLocaleString()}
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
              width={Dimensions.get('window').width - 48}
              height={220}
              fromZero
              segments={5}
              formatYLabel={(value) => `${Math.round(Number(value))}`}
              chartConfig={{
                backgroundColor: isDark ? '#1E1E1E' : '#F7F7F7',
                backgroundGradientFrom: isDark ? '#1E1E1E' : '#F7F7F7',
                backgroundGradientTo: isDark ? '#1E1E1E' : '#F7F7F7',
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

function getLocalStyles(
  scheme: string,
  themeColors: ReturnType<typeof getColors>,
  filter: ReturnType<typeof filterPalette>
) {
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
      color: filter.text,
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
      backgroundColor: filter.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    retryButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: filter.primaryText,
    },
    emptyText: {
      fontSize: 14,
      color: filter.text,
    },
    banner: {
      height: 84,
      backgroundColor: themeColors.background_header,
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
      color: filter.text,
      textAlign: 'center',
    },
    titleAccent: {
      marginTop: 14,
      width: 56,
      height: 4,
      borderRadius: 2,
      backgroundColor: filter.primary,
    },
    section: {
      paddingHorizontal: 16,
      paddingBottom: 16,
    },
    sectionTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 12,
    },
    sectionAccentBar: {
      width: 4,
      height: 22,
      borderRadius: 2,
      backgroundColor: filter.primary,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: filter.text,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    statsGrid: {
      gap: 12,
    },
    card: {
      padding: 16,
      borderRadius: 16,
      backgroundColor: themeColors.background_alternate,
      borderWidth: 1,
      borderColor: themeColors.border_input,
      borderLeftWidth: 4,
      borderLeftColor: filter.primary,
    },
    statLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: themeColors.subtitle,
      marginBottom: 4,
    },
    statValue: {
      fontSize: 24,
      fontWeight: '700',
      color: filter.primary,
    },
    chartCard: {
      padding: 16,
      borderRadius: 16,
      backgroundColor: themeColors.background_alternate,
      borderWidth: 1,
      borderColor: themeColors.border_input,
      borderTopWidth: 3,
      borderTopColor: filter.primary,
      alignItems: 'center',
    },
    chartLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: filter.primary,
    },
    chartHeroValue: {
      fontSize: 28,
      fontWeight: '700',
      color: filter.primary,
      marginTop: 4,
    },
    chartSubText: {
      fontSize: 13,
      fontWeight: '600',
      color: dark ? filter.secondary : '#2563EB',
      marginTop: 4,
      marginBottom: 12,
    },
    chart: {
      marginTop: 8,
      borderRadius: 12,
    },
  });
}