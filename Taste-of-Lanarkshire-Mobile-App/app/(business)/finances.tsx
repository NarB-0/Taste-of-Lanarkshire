import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useColorScheme,
  Alert,
  Linking,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { getColors, getStyle } from '@/constants/styles';
import Purchases, { CustomerInfo } from 'react-native-purchases';

/** Matches `app/(auth)/business/setup/subscription.tsx` (signup paywall). */
const BRAND_SLATE = '#111827';
const BRAND_SKY = '#BAE6FD';
const ON_SLATE = '#F9FAFB';

function brandPalette(scheme: string) {
  const dark = scheme === 'dark';
  return {
    headlineMono: dark ? '#FFFFFF' : '#000000',
    ink: dark ? BRAND_SKY : BRAND_SLATE,
    surface: dark ? BRAND_SKY : BRAND_SLATE,
    onSurface: dark ? BRAND_SLATE : ON_SLATE,
  };
}

const handleCancelSubscription = async () => {
  Alert.alert(
    'Cancel Subscription?',
    'Are you sure you want to cancel your subscription? You will lose access at the end of the billing period.',
    [
      { text: 'Keep Subscription', style: 'cancel' },
      {
        text: 'Cancel Subscription',
        style: 'destructive',
        onPress: () => {
          const platformUrl =
            Platform.OS === 'ios'
              ? 'https://apps.apple.com/account/subscriptions'
              : 'https://play.google.com/store/account/subscriptions';
          Alert.alert(
            'Manage Subscription',
            'You will be redirected to your platform to cancel the subscription.',
            [
              {
                text: 'Go',
                onPress: () => Linking.openURL(platformUrl),
              },
              { text: 'Cancel', style: 'cancel' },
            ]
          );
        },
      },
    ]
  );
};

export default function FinancesScreen() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const themeColors = getColors(scheme);
  const brand = brandPalette(scheme);

  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Purchases.getCustomerInfo()
      .then((info) => setCustomerInfo(info))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !customerInfo) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={brand.ink} />
        <Text style={[styles.text, { marginTop: 12, color: brand.ink }]}>Loading subscription…</Text>
      </View>
    );
  }

  const entitlement = customerInfo?.entitlements?.active?.['Taste of Lanarkshire Pro'];
  const isActive = entitlement?.isActive;

  const expiryDate = entitlement?.expirationDate ? new Date(entitlement.expirationDate).toDateString() : null;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <View style={styles.form}>
            <Text style={[styles.title, { color: brand.headlineMono }]}>Subscription Summary</Text>

            <View
              style={[
                localStyles.planCard,
                {
                  backgroundColor: themeColors.background_alternate,
                  borderColor: themeColors.border_input,
                },
              ]}
            >
              <Text
                style={[
                  styles.label,
                  {
                    fontSize: 36,
                    fontWeight: '700',
                    textAlign: 'center',
                    color: brand.ink,
                  },
                ]}
              >
                £50 / year
              </Text>
              <Text
                style={[
                  styles.label,
                  {
                    textAlign: 'center',
                    marginTop: 4,
                    color: brand.ink,
                    opacity: 0.85,
                  },
                ]}
              >
                Annual business subscription
              </Text>

              <View style={[localStyles.divider, { backgroundColor: themeColors.border_input }]} />

              <Text style={[styles.label, { marginBottom: 12, color: brand.ink }]}>Subscription details</Text>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={[styles.text, { color: brand.ink }]}>Status</Text>
                <Text style={[styles.label, { color: brand.ink }]}>{isActive ? 'Active' : 'Inactive'}</Text>
              </View>

              {isActive && expiryDate && (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                  <Text style={[styles.text, { color: brand.ink }]}>Next renewal</Text>
                  <Text style={[styles.label, { color: brand.ink }]}>{expiryDate}</Text>
                </View>
              )}

              {isActive && (
                <>
                  <View style={[localStyles.divider, { backgroundColor: themeColors.border_input }]} />

                  <Text style={[styles.label, { marginBottom: 12, color: brand.ink }]}>What&apos;s included</Text>

                  <Text style={[styles.text, { color: brand.ink }]}>+ Featured on the app map</Text>
                  <Text style={[styles.text, { color: brand.ink }]}>+ Appear in search results</Text>
                  <Text style={[styles.text, { color: brand.ink }]}>+ Customer favourites</Text>
                  <Text style={[styles.text, { color: brand.ink }]}>+ Analytics insights</Text>
                </>
              )}
            </View>

            {isActive && (
              <View style={{ marginTop: 24 }}>
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: '#981717' }]}
                  onPress={handleCancelSubscription}
                >
                  <Text style={[styles.buttonText, { color: '#fff' }]}>Manage or Cancel Subscription</Text>
                </TouchableOpacity>

                <Text
                  style={[
                    styles.text,
                    {
                      marginTop: 12,
                      textAlign: 'center',
                      fontSize: 12,
                      color: brand.ink,
                      opacity: 0.75,
                    },
                  ]}
                >
                  Cancelling keeps your access until the end of the current billing period.
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const localStyles = StyleSheet.create({
  planCard: {
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
  },
  divider: {
    height: 1,
    marginVertical: 24,
  },
});
