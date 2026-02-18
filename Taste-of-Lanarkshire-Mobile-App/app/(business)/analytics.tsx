import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  useColorScheme,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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

  const [yearModalVisible, setYearModalVisible] = useState(false);
  const [monthModalVisible, setMonthModalVisible] = useState(false);

  const currentYear = new Date().getFullYear();
  const years = ['all', ...Array.from({ length: 5 }, (_, i) => String(currentYear - i))];
  const months = [
    'all',
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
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

  const handleYearSelect = (year: string) => {
    setCustomFilter((prev) => ({ ...prev, year }));
    setYearModalVisible(false);
    setTimeFrame('custom');
  };

  const handleMonthSelect = (month: string) => {
    setCustomFilter((prev) => ({ ...prev, month }));
    setMonthModalVisible(false);
    setTimeFrame('custom');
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
    <>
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


          {timeFrame === 'custom' && (
            <View style={analyticsStyles.customFiltersWrapper}>
              <View style={analyticsStyles.customFilters}>
                <TouchableOpacity
                  testID="year-dropdown"
                  style={[
                    analyticsStyles.dropdown,
                    { backgroundColor: isDark ? '#374151' : '#f3f4f6' },
                  ]}
                  onPress={() => setYearModalVisible(true)}
                >
                  <Text style={[styles.text, analyticsStyles.dropdownText]}>
                    Year: {customFilter.year === 'all' ? 'All Years' : customFilter.year}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={isDark ? '#fff' : '#000'} />
                </TouchableOpacity>

                <TouchableOpacity
                  testID="month-dropdown"
                  style={[
                    analyticsStyles.dropdown,
                    { backgroundColor: isDark ? '#374151' : '#f3f4f6' },
                  ]}
                  onPress={() => setMonthModalVisible(true)}
                >
                  <Text style={[styles.text, analyticsStyles.dropdownText]}>
                    Month: {customFilter.month === 'all' ? 'All Months' : customFilter.month}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={isDark ? '#fff' : '#000'} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>


        <View style={analyticsStyles.section}>
          <Text style={[styles.text, analyticsStyles.sectionTitle]}>Summary</Text>

          <View style={analyticsStyles.statsGrid}>
            <View style={[analyticsStyles.statCard, styles.alternate]}>
              <Text style={[styles.text, analyticsStyles.statLabel]}>Profile Views</Text>
              <Text style={[styles.text, analyticsStyles.statValue]}>{analytics.views.toLocaleString()}</Text>
            </View>

            <View style={[analyticsStyles.statCard, styles.alternate]}>
              <Text style={[styles.text, analyticsStyles.statLabel]}>Clicks</Text>
              <Text style={[styles.text, analyticsStyles.statValue]}>{analytics.clicks.toLocaleString()}</Text>
            </View>

            <View style={[analyticsStyles.statCard, styles.alternate]}>
              <Text style={[styles.text, analyticsStyles.statLabel]}>Favourites</Text>
              <Text style={[styles.text, analyticsStyles.statValue]}>{analytics.favourites.toLocaleString()}</Text>
            </View>

            <View style={[analyticsStyles.statCard, styles.alternate]}>
              <Text style={[styles.text, analyticsStyles.statLabel]}>Average Rating</Text>
              <Text style={[styles.text, analyticsStyles.statValue]}>{analytics.avgRating.toFixed(1)} / 5</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Year Modal */}
      <Modal
        visible={yearModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setYearModalVisible(false)}
      >
        <TouchableOpacity
          style={analyticsStyles.modalOverlay}
          activeOpacity={1}
          onPress={() => setYearModalVisible(false)}
        >
          <View style={[analyticsStyles.modalContent, { backgroundColor: isDark ? '#1f2937' : '#ffffff' }]}>
            <Text style={[styles.text, analyticsStyles.modalTitle]}>Select Year</Text>
            <ScrollView style={analyticsStyles.modalScroll}>
              {years.map((year) => (
                <TouchableOpacity
                  key={year}
                  style={analyticsStyles.modalOption}
                  onPress={() => handleYearSelect(year)}
                >
                  <Text style={styles.text}>{year === 'all' ? 'All Years' : year}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Month Modal */}
      <Modal
        visible={monthModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMonthModalVisible(false)}
      >
        <TouchableOpacity
          style={analyticsStyles.modalOverlay}
          activeOpacity={1}
          onPress={() => setMonthModalVisible(false)}
        >
          <View style={[analyticsStyles.modalContent, { backgroundColor: isDark ? '#1f2937' : '#ffffff' }]}>
            <Text style={[styles.text, analyticsStyles.modalTitle]}>Select Month</Text>
            <ScrollView style={analyticsStyles.modalScroll}>
              {months.map((month) => (
                <TouchableOpacity
                  key={month}
                  style={analyticsStyles.modalOption}
                  onPress={() => handleMonthSelect(month)}
                >
                  <Text style={styles.text}>{month === 'all' ? 'All Months' : month}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const analyticsStyles = StyleSheet.create({
  centered: { justifyContent: 'center', alignItems: 'center', padding: 20 },
  errorText: { color: '#ef4444', textAlign: 'center', marginBottom: 20 },
  retryButton: { paddingHorizontal: 24, paddingVertical: 12, backgroundColor: '#2563eb', borderRadius: 16 },

  header: { padding: 16 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },

  timeFrameWrapper: { alignItems: 'center' },
  timeFrameContainer: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  timeFrameButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 18 },
  timeFrameButtonActive: { backgroundColor: '#2563eb' },
  timeFrameText: { fontSize: 14 },
  timeFrameTextActive: { color: '#ffffff', fontWeight: '600' },

  customFiltersWrapper: { marginTop: 16, alignItems: 'center' },
  customFilters: { flexDirection: 'row', gap: 12, justifyContent: 'center' },

  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18, // more radius
  },
  dropdownText: { fontSize: 14 },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: { width: '80%', maxHeight: '70%', borderRadius: 18, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 12 },
  modalScroll: { maxHeight: 400 },
  modalOption: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14 },

  section: { padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 12 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: { flex: 1, minWidth: '45%', padding: 16, borderRadius: 18 },
  statLabel: { fontSize: 14, opacity: 0.7, marginBottom: 4 },
  statValue: { fontSize: 24, fontWeight: 'bold' },

});
