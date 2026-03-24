import {
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useColorScheme,
  Alert,
  Linking,
} from 'react-native';

import { router } from 'expo-router';
import { getStyle, getColors } from '@/constants/styles';
import { useAuth } from '@/contexts/AuthContext';

import Purchases from 'react-native-purchases';
import { PurchasesError } from 'react-native-purchases';
import { addDoc, collection, getDocs, query, setDoc, where } from 'firebase/firestore';
import { auth, db } from '@/config/firebase';

export default function SetupStep4() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const styles_colors = getColors(scheme)
  const { logOut, isSetupComplete } = useAuth();

  // Cancel/back button
  const handleLogout = async () => {
    Alert.alert(
      'Cancel setup?',
      'Your setup progress will be saved but you will be signed out.',
      [
        { text: 'Continue setup', style: 'cancel' },
        {
          text: 'Exit setup',
          style: 'destructive',
          onPress: async () => {
            await logOut();
            router.replace('/');
          },
        },
      ]
    );
  };

  //  Restore purchases 
  const handleRestore = async () => {
    try {
      const customerInfo = await Purchases.restorePurchases();
      if (customerInfo.entitlements.active?.['Taste of Lanarkshire Pro']) {
        Alert.alert('Restored', 'Your subscription has been restored.');
        if (isSetupComplete === false) {
          router.replace('/(auth)/business/setup/step1');
        } else {
          router.replace('/(business)/business_home');
        }
      } else {
        Alert.alert('No active subscription', 'No previous subscription was found.');
      }
    } catch (error: any) {
      const message = (error as PurchasesError).message || 'Failed to restore purchases.';
      Alert.alert('Restore Error', message);
    }
  };

  // Manual JS RevenueCat purchase
  const handlePayment = async () => {
    try {
      const offerings = await Purchases.getOfferings();
      const currentOffering = offerings.current;

      if (!currentOffering || !currentOffering.availablePackages.length) {
        return Alert.alert('Product unavailable', 'Please try again later.');
      }

      // Pick the first available annual package automatically
      const yearlyPackage = currentOffering.availablePackages.find(
        (pkg) => pkg.packageType === 'ANNUAL'
      );
      if (!yearlyPackage) {
        return Alert.alert('Product unavailable', 'Please try again later.');
      }

      const { customerInfo } = await Purchases.purchasePackage(yearlyPackage);
      const entitlement = customerInfo.entitlements.active['Taste of Lanarkshire Pro'];


      if (entitlement && auth.currentUser) {
        const user = auth.currentUser;

        // Check if business document exists
        const businessQuery = await getDocs(
          query(collection(db, 'businesses'), where('ownerId', '==', user.uid))
        );

        let businessDocRef;
        let businessId;

        if (businessQuery.empty) {
          // No business yet so create one with ownerId
          const newBusinessRef = await addDoc(collection(db, 'businesses'), {
            ownerId: user.uid,
            createdAt: new Date(),
            subscriptionActive: true,
          });
          businessDocRef = newBusinessRef;
          businessId = newBusinessRef.id;
        } else {
          const businessDoc = businessQuery.docs[0];
          businessDocRef = businessDoc.ref;
          businessId = businessDoc.id;

          // Update subscriptionActive flag in db
          await setDoc(
            businessDocRef,
            { subscriptionActive: true },
            { merge: true }
          );
        }

        //  Add subscription document in db
        const expirationDate = entitlement.expirationDate
          ? new Date(entitlement.expirationDate)
          : null;

        await addDoc(collection(db, 'subscriptions'), {
          businessId,
          status: "active",
          startDate: new Date(),
          endDate: expirationDate,
          paymentMethod: "RevenueCat",
          amount: 50,
          currency: "GBP",
          createdAt: new Date(),
        });

        // Update business with subscription expiry
        await setDoc(
          businessDocRef,
          { subscriptionExpiry: expirationDate },
          { merge: true }
        );
        // redirect to index - it will handle redirection to correct page
        router.replace('/');

      } else {
        Alert.alert('Purchase not completed', 'Your subscription did not go through.');
      }
    } catch (error: any) {
      const message =
        (error as PurchasesError).message || 'An error occurred during purchase.';
      Alert.alert('Purchase Error', message);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <Text style={styles.title}>Subscription</Text>
          <View style={styles.form}>

            <Text style={[styles.text, { textAlign: 'center', marginBottom: 24 }]}>
              A business subscription is required to access the platform.
            </Text>

            <View style={{padding: 24, borderRadius: 16, backgroundColor: styles_colors.background_alternate}}>
              
              <Text style={[styles.label, {fontSize: 36, fontWeight: '700', textAlign: 'center'}]}> £50 / year </Text>
              <Text style={[styles.label, {textAlign: 'center', opacity: 0.7, marginTop: 4,}]}> Billed annually — less than £5 per month </Text>

              <View style={{height: 1, backgroundColor: styles_colors.subtitle, marginVertical: 24 }}/>

              <Text style={[styles.label, { marginBottom: 12 }]}> What's included: </Text>

              <Text style={styles.text}> + Featured on the app map</Text>
              <Text style={styles.text}> + Appear in search results</Text>
              <Text style={styles.text}> + Customer favourites</Text>
              <Text style={styles.text}> + Analytics insights</Text>

              <View style={{height: 1, backgroundColor: styles_colors.subtitle, marginVertical: 24 }}/>

              <Text style={[styles.label, { marginBottom: 8 }]}> Payment summary </Text>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={styles.text}>Total</Text>
                <Text style={[styles.label]}>£50.00</Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
              <TouchableOpacity style={[ styles.button, { backgroundColor: '#981717ff', flex: 1 } ]} onPress={handleLogout} >
                <Text style={[styles.buttonText, { color: '#fff' }]}> Cancel </Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.button, { flex: 1 }]} onPress={handlePayment} >
                <Text style={styles.buttonText}> Continue </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={{ marginTop: 12, alignSelf: 'center' }} onPress={handleRestore}>
              <Text style={{ color: '#0066cc', textDecorationLine: 'underline' }}>Restore Purchases</Text>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 24, gap: 16, flexWrap: 'wrap', }}>
              <Text style={{ color: '#555', textDecorationLine: 'underline' }} onPress={() => Linking.openURL('https://tasteoflanarkshire.com/terms')}>
                Terms of Service
              </Text>
              <Text style={{ color: '#555', textDecorationLine: 'underline' }} onPress={() => Linking.openURL('https://tasteoflanarkshire.com/privacy')}>
                Privacy Policy
              </Text>
            </View>

            <Text style={{ textAlign: 'center', fontSize: 12, color: '#777', marginTop: 16}}>
              Secure payment powered by RevenueCat. Cancel anytime before renewal.
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}