import {
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useColorScheme,
  Alert,
} from 'react-native';

import { router } from 'expo-router';
import { getStyle, getColors } from '@/constants/styles';
import { useAuth } from '@/contexts/AuthContext';

export default function SetupStep4() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const styles_colors = getColors(scheme)
  const { logOut } = useAuth();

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

  const handlePayment = async () => {
    // todo: call backend Stripe Checkout
    Alert.alert(
      'Stripe Checkout will open here.'
    );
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

            <Text style={{ textAlign: 'center', fontSize: 12, color: '#777', marginTop: 16 }} >
               Secure payment powered by Stripe. Cancel anytime before renewal.
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}