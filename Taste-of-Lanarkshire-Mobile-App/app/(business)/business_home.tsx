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

import { getStyle, getColors } from '@/constants/styles';
import { textInputNoSystemAutofill } from '@/constants/textInputAutofill';

/** Dashboard: body text white in dark mode; buttons use light brand (#BAE6FD) + dark label. */
function filterPalette(scheme: string) {
  const dark = scheme === 'dark';
  return {
    primary: dark ? '#BAE6FD' : '#111827',
    primaryText: dark ? '#111827' : '#F9FAFB',
    secondary: dark ? '#E0F2FE' : '#DBEAFE',
    /** Headings, labels, stats — not button chrome */
    text: dark ? '#FFFFFF' : '#111827',
  };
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
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const themeColors = getColors(scheme);
  const filter = filterPalette(scheme);
  const router = useRouter();
  
  const [ businessData, updateBusinessData ] = useState<Record<string, any>>({});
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
  
  function makeDocFromFields(newPromotion: string, newPromotionExists: boolean, newPromotionEndDate: any, business: Record<string, any>) {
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
          <Text style={[styles.title, { color: filter.text }]}>Dashboard</Text>
          <Text style={[styles.text, customStyles.subtitleAfterDashboard, { color: filter.text }]}>Analytics</Text>
          <View style={{ flexDirection: 'row', width: '100%', gap: 12 }}>
            <View
              style={[
                localStyles.statCard,
                { flexGrow: 1, backgroundColor: themeColors.background_alternate, borderColor: themeColors.border_input },
              ]}
            >
              <Text style={[styles.sectionTitle, { fontSize: 14, color: filter.text }]}>Profile Views</Text>
              <Text style={[styles.text, { fontSize: 24, fontWeight: 'bold', color: filter.text }]}>
                {analytics?.views ?? 0}
              </Text>
            </View>
            <View
              style={[
                localStyles.statCard,
                { flexGrow: 1, backgroundColor: themeColors.background_alternate, borderColor: themeColors.border_input },
              ]}
            >
              <Text style={[styles.sectionTitle, { fontSize: 14, color: filter.text }]}>Favourites</Text>
              <Text style={[styles.text, { fontSize: 24, fontWeight: 'bold', color: filter.text }]}>
                {analytics?.favourites ?? 0}
              </Text>
            </View>
          </View>
          <Text style={[styles.text, customStyles.subtitle, { color: filter.text }]}>Business Details</Text>
          <TouchableOpacity
            testID="preview-button"
            style={[styles.button, { width: '100%', backgroundColor: filter.primary, marginTop: 0 }]}
            onPress={() => {
              toggleEditDetails();
            }}
          >
            <Text style={[styles.buttonText, { color: filter.primaryText }]}>Preview & Edit Details</Text>
          </TouchableOpacity>
          <BusinessDetailCardEditable business={businessData} visible={editDetails} toggleVisible={toggleEditDetails}/>
          <Text style={[styles.text, customStyles.subtitle, { color: filter.text }]}>Promotions</Text>
          <View
            style={[
              localStyles.promoCard,
              {
                marginTop: 10,
                width: '100%',
                backgroundColor: themeColors.background_alternate,
                borderColor: themeColors.border_input,
              },
            ]}
          >
            <View style={localStyles.promoHasRow}>
              <Text style={[styles.sectionTitle, localStyles.promoHasLabel, { color: filter.text }]}>
                Has Active Promotion
              </Text>
              <Controller
                control={control}
                name="promotionExists"
                render={({ field: { onChange, onBlur } }) => (
                  <TouchableOpacity
                    testID="promotion-toggle"
                    accessibilityRole="button"
                    style={[
                      styles.button,
                      localStyles.promoToggle,
                      hasPromotion
                        ? { backgroundColor: filter.primary }
                        : {
                            backgroundColor: 'transparent',
                            borderWidth: 1,
                            borderColor: filter.primary,
                          },
                    ]}
                    onPress={() => {
                      onChange(!hasPromotion);
                      toggleHasPromotion();
                    }}
                    onBlur={onBlur}
                  >
                    <Text
                      style={[
                        styles.buttonText,
                        {
                          color: hasPromotion ? filter.primaryText : filter.text,
                          textAlign: 'center',
                          width: '100%',
                        },
                        Platform.OS === 'android' ? { includeFontPadding: false } : null,
                      ]}
                    >
                      {hasPromotion ? 'Yes' : 'No'}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </View>
            {hasPromotion && (
              <>
              <Controller
                control={control}
                name="promotion"
                render={({ field: { value, onChange, onBlur } }) => (
                  <View style={[styles.inputContainer, localStyles.promoTextFieldTop]}>
                  <TextInput
                  {...textInputNoSystemAutofill}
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
              <Text style={[styles.sectionTitle, { color: filter.text }]}>End Date</Text>
              <Controller
              control={control}
              name="promotionEndDate"
              render={({ field: { value, onChange, onBlur } }) => (
                <View style={[styles.inputContainer, localStyles.promoEndDateContainer]}>
                <TouchableOpacity
                style={styles.input}
                onPress={ () => { toggleDatePicker() } }
                onBlur={onBlur}
                >
                <Text style={[styles.text, { color: filter.text }]}>{displayPromotionEndDate.toDateString()}</Text>
                </TouchableOpacity>
                {showDatePicker && (
                  <>
                  <DateTimePicker mode="date" onChange={(event, date) => { if (date) { onChange(date); setDisplayPromotionEndDate(date); } toggleDatePicker(); }} value={getCurrentDay()} />
                  </>
                )}
                </View>
              )}
              />
              </>
            )}
            <View style={localStyles.promoActionsRow}>
              <TouchableOpacity
                style={[styles.button, { flex: 1, marginTop: 0, backgroundColor: filter.primary }]}
                onPress={handleSubmit(onSubmit)}
              >
                <Text style={[styles.buttonText, { color: filter.primaryText }]}>Apply</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.button,
                  {
                    flex: 1,
                    marginTop: 0,
                    backgroundColor: 'transparent',
                    borderWidth: 1,
                    borderColor: filter.primary,
                  },
                ]}
                onPress={() => reset(getBusinessDefaults())}
              >
                <Text style={[styles.buttonText, { color: filter.text }]}>Reset</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const customStyles = StyleSheet.create({
  subtitle: { fontSize: 18, fontWeight: 'bold', alignSelf: 'flex-start', marginBottom: 12, marginTop: 32 },
  subtitleAfterDashboard: {
    fontSize: 18,
    fontWeight: 'bold',
    alignSelf: 'flex-start',
    marginBottom: 12,
    marginTop: 8,
  },
});

const localStyles = StyleSheet.create({
  statCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  promoCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  /** Single-line row: avoid sectionTitle / inputContainer margins throwing off vertical alignment. */
  promoHasRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    gap: 12,
  },
  promoHasLabel: {
    marginTop: 0,
    marginBottom: 0,
    flexShrink: 1,
  },
  promoToggle: {
    marginTop: 0,
    paddingVertical: 10,
    paddingHorizontal: 20,
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoTextFieldTop: {
    marginTop: 16,
  },
  promoEndDateContainer: {
    marginBottom: 8,
  },
  promoActionsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
});