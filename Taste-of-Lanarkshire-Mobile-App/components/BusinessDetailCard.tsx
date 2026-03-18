import {
  Modal,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';

import { getStyle } from '@/constants/styles';

/*
 * Parameters
 * ... TODO do this later
*/

export default function BusinessDetailCard({business, visible, toggleVisible}) {

  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyle(colorScheme);

  return (
    <Modal
    animationType="slide"
    transparent={true}
    visible={visible}
    style={{margin: 0}}
    >
      <ScrollView style={[{borderRadius: 20}, styles.container]} height='100%' marginBottom='0%' contentContainerStyle={detailStyles.content}>
      
        {!business && (
          <>
          <Text style={styles.text}>Invalid business data...</Text>
          </>
        )}
        {business && (
          <>
            <View flex='1' flexDirection="row" justifyContent="space-between" alignItems="center">
              <Text style={[detailStyles.title, { color: styles.text.color }]}>
                {business.name}
              </Text>
              <TouchableOpacity onPress={toggleVisible}>
                <Text style={styles.text}>
                X
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={detailStyles.subtitle}>
              {business.type ?? 'Restaurant'}
            </Text>
            <Text style={detailStyles.subtitle}>
              {business.avgRating ? ` • ★ ${business.avgRating.toFixed(1)}` : 'No Ratings'}
            </Text>
            <Text style={detailStyles.subtitle}>
              {business.reviewCount ? ` (${business.reviewCount} reviews)` : 'No Reviews'}
            </Text>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Address</Text>
              <Text style={styles.text}>
                {business.location?.address ?? 'Address coming soon'}
              </Text>
              <Text style={styles.text}>
                {[business.location?.town, business.location?.postcode].filter(Boolean).join(', ') ||
                  'Lanarkshire'}
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Cuisines</Text>
              <Text style={styles.text}>{business?.businessInfo?.cuisine?.join(', ') ?? '--'}</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Price range</Text>
              <Text style={styles.text}>{business.businessInfo?.priceRange ?? 'No proce range specified'}</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.text}>{business.businessInfo?.description ?? 'No description'}</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Contact</Text>
              <Text style={styles.text}>
                {business.businessInfo?.phoneNumber ?? 'Phone not provided'}
              </Text>
              <Text style={styles.text}>
                {business.businessInfo?.website ?? 'Website not provided'}
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </Modal>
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


