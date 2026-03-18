import React, { useState, useEffect } from 'react'
import { Text, View, KeyboardAvoidingView, Platform, ScrollView, useColorScheme, Alert, Linking, TouchableOpacity } from 'react-native';
import { getColors, getStyle } from '@/constants/styles';
// import getBusinessData from '@/helpers/finances-helper'
import Purchases, { CustomerInfo } from 'react-native-purchases';


const handleCancelSubscription = async () => {
  Alert.alert(
    'Cancel Subscription?',
    'Are you sure you want to cancel your subscription? You will lose access at the end of the billing period.',
    [
      { text: 'Keep Subscription', style: 'cancel' },
      { text: 'Cancel Subscription', style: 'destructive',
        onPress: () => {
          // RevenueCat does not directly cancel subscriptions in-app
          // Redirect user to App Store / Play Store subscription management
          const platformUrl =
            Platform.OS === 'ios'
              ? 'https://apps.apple.com/account/subscriptions'
              : 'https://play.google.com/store/account/subscriptions';
          Alert.alert(
            'Manage Subscription',
            'You will be redirected to your platform to cancel the subscription.',
            [{
              text: 'Go',
              onPress: () => Linking.openURL(platformUrl),
            },
            { text: 'Cancel', style: 'cancel' },
          ]);
        },
      },
    ]);
};

export default function FinancesScreen() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const styles_colors = getColors(scheme);

  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Purchases.getCustomerInfo()
      .then(info => setCustomerInfo(info))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !customerInfo) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>Loading subscription…</Text>
      </View>
    );
  }

  const entitlement = customerInfo?.entitlements?.active?.['Taste of Lanarkshire Pro'];;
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

            <Text style={styles.title}>Subscription Summary</Text>

            <View style={{ padding: 24, borderRadius: 16, backgroundColor: styles_colors.background_alternate, }}>
              <Text style={[styles.label, { fontSize: 36, fontWeight: '700', textAlign: 'center' },]}>£50 / year</Text>
              <Text style={[styles.label, { textAlign: 'center', opacity: 0.7, marginTop: 4, },]}> Annual business subscription</Text>
              <View style={{ height: 1, backgroundColor: styles_colors.subtitle, marginVertical: 24, }} />
              <Text style={[styles.label, { marginBottom: 12 }]}>Subscription details</Text>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={styles.text}>Status</Text>
                <Text style={styles.label}>{isActive ? 'Active' : 'Inactive'}</Text>
              </View>

              {isActive && expiryDate && (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, }}>
                  <Text style={styles.text}>Next renewal</Text>
                  <Text style={styles.label}>{expiryDate}</Text>
                </View>
              )}

              {/* Benefits */}
              {isActive && (
                <>
                  <View style={{ height: 1, backgroundColor: styles_colors.subtitle, marginVertical: 24, }} />

                  <Text style={[styles.label, { marginBottom: 12 }]}>What's included</Text>

                  <Text style={styles.text}> + Featured on the app map</Text>
                  <Text style={styles.text}> + Appear in search results</Text>
                  <Text style={styles.text}> + Customer favourites</Text>
                  <Text style={styles.text}> + Analytics insights</Text>
                </>
              )}
            </View>

            {isActive && (
              <View style={{ marginTop: 24 }}>
                <TouchableOpacity style={[styles.button, { backgroundColor: '#981717ff' },]} onPress={handleCancelSubscription}>
                  <Text style={[styles.buttonText, { color: '#fff' }]}> Manage or Cancel Subscription</Text>
                </TouchableOpacity>

                <Text style={[styles.text, { marginTop: 12, textAlign: 'center', opacity: 0.6, fontSize: 12, },]}>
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