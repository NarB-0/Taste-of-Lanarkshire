import React, {
  useState,
  useEffect
} from 'react'

import { useRouter } from 'expo-router';

import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  Alert,
  useColorScheme
} from 'react-native';

import { useForm, Controller } from 'react-hook-form';

import DateTimePicker from '@react-native-community/datetimepicker';
import React, {
  useState,
  useEffect
} from 'react'

import { useRouter } from 'expo-router';

import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  Alert,
  useColorScheme
} from 'react-native';

import { useForm, Controller } from 'react-hook-form';

import DateTimePicker from '@react-native-community/datetimepicker';

import { getStyle } from '@/constants/styles';

import { auth, db } from "@/config/firebase";
import {
  collection,
  doc,
  getDocs,
  updateDoc,
  query,
  where,
} from 'firebase/firestore';

import { BusinessRegistrationProvider } from '@/contexts/BusinessRegistrationContext';

import RestaurantCard, { Restaurant } from '@/components/RestaurantCard';
import BusinessDetailCardEditable from '@/components/BusinessDetailCardEditable';

import getCurrentBusiness from '@/helpers/business-home-helper'
import { subscribeToBusinessTotals } from '@/services/analyticsService';

interface PromotionsForm {
  promotion: string,
  promotionExists: boolean,
  promotionEndDate: any,
}

import { auth, db } from "@/config/firebase";
import {
  collection,
  doc,
  getDocs,
  updateDoc,
  query,
  where,
} from 'firebase/firestore';

import { BusinessRegistrationProvider } from '@/contexts/BusinessRegistrationContext';

import RestaurantCard, { Restaurant } from '@/components/RestaurantCard';
import BusinessDetailCardEditable from '@/components/BusinessDetailCardEditable';

import getCurrentBusiness from '@/helpers/business-home-helper'
import { subscribeToBusinessTotals } from '@/services/analyticsService';

interface PromotionsForm {
  promotion: string,
  promotionExists: boolean,
  promotionEndDate: any,
}

export default function TabTwoScreen() {
  const styles = getStyle(useColorScheme() ?? 'light');
  const router = useRouter();
  
  const [ businessData, updateBusinessData ] = useState([]);
  const [ editDetails, updateEditDetails ] = useState(false);
  const toggleEditDetails = () => updateEditDetails(p => !p);

  const [analytics, setAnalytics] = useState<{ views: number; favourites: number } | null>(null);

  const [ hasPromotion, updateHasPromotion ] = useState(false);
  const toggleHasPromotion = () => updateHasPromotion(p => !p);
  
  const [ displayPromotionEndDate, setDisplayPromotionEndDate ] = useState(new Date());
  const [ showDatePicker, updateShowDatePicker ] = useState(false);
  const toggleDatePicker = () => updateShowDatePicker(p => !p);
  
  const [ currentPromotion, setCurrentPromotion ] = useState(""); // Remember to change these if field names change
  const [ currentPromotionExists, setCurrentPromotionExists ] = useState(false);
  const [ currentPromotionEndDate, setCurrentPromotionEndDate ] = useState(new Date());
  
  
  function getBusinessDefaults() {
    return {
      promotion: currentPromotion,
      promotionExists: currentPromotionExists,
      promotionEndDate: currentPromotionEndDate,
    }
  };
  
  function getCurrentDay() {
    let date = new Date();
    date.setHours(0);
    date.setMinutes(0);
    date.setSeconds(0);
    return date;
  }
  
  const { control, handleSubmit, reset, formState: { errors, isSubmitting }, watch, setValue } = useForm<PromotionsForm>({
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: getBusinessDefaults(),
  });
  
  useEffect(() => {
    getCurrentBusiness()
    .then(data => updateBusinessData(data))
    .catch(error => {
      console.error(error);
    });
  }, [])

  useEffect(() => {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  const unsubscribe = subscribeToBusinessTotals(
    currentUser.uid,
    (totals) => {
      setAnalytics({
        views: totals.views,
        favourites: totals.favourites,
      });
    }
  );

  return () => unsubscribe();
}, []);
  
  function makeDocFromFields(newPromotion: string, newPromotionExists: boolean, newPromotionEndDate, business) {
    return {
      ...business,
      promotion: newPromotion, // Remember to change these if field names change
      promotionExists: newPromotionExists,
      promotionEndDate: newPromotionEndDate,
    };
  }
  
  const onSubmit = async (formData: PromotionsForm) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return [];
      const q = query(collection(db, 'businesses'), where('ownerId', '==', currentUser.uid));
      const snapshot = await getDocs(q);
      let docs = snapshot.docs.map(doc => {
        return doc;
      });
      
      setCurrentPromotion(formData.promotion);
      setCurrentPromotionExists(formData.promotionExists);
      setCurrentPromotionEndDate(formData.promotionEndDate);
      console.log(JSON.stringify(makeDocFromFields(formData.promotion, formData.promotionExists, formData.promotionEndDate, businessData)));
      await updateDoc(doc(db, 'businesses', docs[0].id), makeDocFromFields(formData.promotion, formData.promotionExists, formData.promotionEndDate, businessData));
    } catch (error) {
      console.error('Error submitting business:', error);
      Alert.alert('Error', 'There was a problem submitting your promotion. Please try again.');
    }
  };
  
  return (
    <KeyboardAvoidingView
    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <Text style={styles.title}>Dashboard</Text>
          <Text style={[styles.text, customStyles.subtitle]}>Analytics</Text>
          <View style={{ flexDirection: 'row', width: '100%', gap: 12 }}>
            <View style={[styles.card, { flexGrow: 1 }]}>
              <Text style={[styles.sectionTitle, {fontSize: 14}]}>Profile Views</Text>
              <Text style={[styles.text, {fontSize: 24, fontWeight: 'bold'}]}>{ analytics?.views ?? 0}</Text>
            </View>
            <View style={[styles.card, { flexGrow: 1 }]}>
              <Text style={[styles.sectionTitle, {fontSize: 14}]}>Favourites</Text>
              <Text style={[styles.text, {fontSize: 24, fontWeight: 'bold'}]}> {analytics?.favourites ?? 0}</Text>
            </View>
          </View>
          <Text style={[styles.text, customStyles.subtitle]}>Business Details</Text>
          <TouchableOpacity testID="preview-button" style={[styles.button, { width: '100%' }]} onPress={() => { toggleEditDetails() }}>
            <Text style={styles.buttonText}>Preview & Edit Details</Text>
          </TouchableOpacity>
          <BusinessDetailCardEditable business={businessData} visible={editDetails} toggleVisible={toggleEditDetails}/>
          <Text style={[styles.text, customStyles.subtitle]}>Promotions</Text>
          <View style={[styles.card, { marginTop: 10, width: '100%' }]}>
            <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.sectionTitle}>Has Promotion</Text>
              <Controller
                control={control}
                name="promotionExists"
                render={({ field: { value, onChange, onBlur } }) => (
                  <View style={styles.inputContainer}>
                  <TouchableOpacity
                  testID="promotion-toggle"
                  style={styles.button}
                  onPress={ () => { onChange(!hasPromotion); toggleHasPromotion() } }
                  onBlur={onBlur}
                  >
                    <Text style={styles.text}>{hasPromotion ? "Yes" : "No "}</Text>
                  </TouchableOpacity>
                  </View>
                )}
              />
            </View>
            {hasPromotion && (
              <>
              <Text style={styles.sectionTitle}>Promotion</Text>
              <Controller
                control={control}
                name="promotion"
                render={({ field: { value, onChange, onBlur } }) => (
                  <View style={styles.inputContainer}>
                  <TextInput
                  style={styles.input}
                  placeholder="20% off on Fridays!"
                  placeholderTextColor="#666"
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  />
                  </View>
                )}
              />
              <Text style={styles.sectionTitle}>End Date</Text>
              <Controller
              control={control}
              name="promotionEndDate"
              render={({ field: { value, onChange, onBlur } }) => (
                <View style={styles.inputContainer}>
                <TouchableOpacity
                style={styles.input}
                onPress={ () => { toggleDatePicker() } }
                onBlur={onBlur}
                >
                <Text style={styles.text}>{displayPromotionEndDate.toDateString()}</Text>
                </TouchableOpacity>
                {showDatePicker && (
                  <>
                  <DateTimePicker mode="date" onChange={(event, date) => { onChange(date); setDisplayPromotionEndDate(date); toggleDatePicker() }} value={getCurrentDay()} />
                  </>
                )}
                </View>
              )}
              />
              </>
            )}
            <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <TouchableOpacity style={styles.button} onPress={handleSubmit(onSubmit)}>
                <Text style={styles.text}>Apply</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.button} onPress={() => reset(getBusinessDefaults())}>
                <Text style={styles.text}>Reset</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const customStyles = StyleSheet.create({
  subtitle: {fontSize: 18, fontWeight: 'bold', alignSelf: 'left', marginBottom: 12, marginTop: 32}
});