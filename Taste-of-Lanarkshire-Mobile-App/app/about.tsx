/**
 * About Us Screen
 * 
 * Page to learn more about our app and team
 */

import { Text, useColorScheme, View, ScrollView, TouchableOpacity } from 'react-native';
import { getColors, getStyle } from '@/constants/styles';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';


export default function AboutUsScreen() {

  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const colors = getColors(scheme);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <ScrollView
      style={[styles.container]}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 16, paddingBottom: 8 }}>
        <TouchableOpacity testID="back-button" onPress={handleBack} style={{ padding: 6, borderRadius: 12 }}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground_default} />
        </TouchableOpacity>
        <Text style={{ fontSize: 28, fontWeight: '700', marginLeft: 12, color: colors.foreground_default }}>
          About Us
        </Text>
      </View>
      <Text style={styles.subtitle}>Learn more about our app and team</Text>

      <View style={[styles.card, { marginBottom: 20 }]}>
        <Text style={styles.sectionTitle}>Our Mission</Text>
        <Text style={styles.text}>
          Our mission is to provide a seamless experience connecting customers with local food and drink businesses.
          We prioritize simplicity, security, and efficiency to make every interaction smooth and enjoyable.
        </Text>
      </View>

      <View style={[styles.card, { marginBottom: 20 }]}>
        <Text style={styles.sectionTitle}>What We Do</Text>
        <Text style={styles.text}>
          We equip businesses with tools to manage subscriptions, track performance, and reach new customers.
          Users gain access to convenient services, promotions, and personalized experiences.
        </Text>
      </View>

      <View style={[styles.card, { marginBottom: 20 }]}>
        <Text style={styles.sectionTitle}>Our Team</Text>
        <Text style={styles.text}>
          Our team is led by Jill Connell, the company's founder, (and is built by six Computing Science students from Glasgow University). Together, we are dedicated to delivering exceptional value and high quality experiences to our users.
        </Text>
      </View>

      <Text style={[styles.text, { marginTop: 10, textAlign: 'center', color: colors.subtitle }]}>
        Thank you for choosing our app! We continually strive to improve and deliver the best experience possible.
      </Text>
    </ScrollView>
  );
}