import {
  Modal,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';

import { useState, useEffect } from 'react';
import { useForm, Controller, reset } from 'react-hook-form';

import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';

import { auth, db } from "@/config/firebase";
import {
  collection,
  doc,
  getDocs,
  updateDoc,
  query,
  where,
} from 'firebase/firestore';

import { useAuth } from '@/contexts/AuthContext';

import { getStyle } from '@/constants/styles';

interface BusinessDetailCardForm {
  businessName: string;
//   category: string;
//   cuisine: string[];
//   description: string;
}
const businessDetailCardSchema = yup.object({
  businessName: yup.string().required('Business name is required'),
//   category: yup.string().required('Please select a category'),
//   cuisine: yup.array().of(yup.string().required()).min(1, 'Select at least one cuisine type').required('Cuisine is required'),
//   description: yup.string().required('Please enter a short description').max(300, 'Max 300 characters'),
});
const categoryOptions = [
  { label: 'Restaurant', value: 'restaurant' },
  { label: 'Cafe', value: 'cafe' },
  { label: 'Pub', value: 'pub' },
  { label: 'Bar', value: 'bar' },
  { label: 'Takeaway', value: 'takeaway' },
];

const cuisineOptions = [
  { label: 'Italian', value: 'Italian' },
  { label: 'Pizza', value: 'Pizza' },
  { label: 'Chinese', value: 'Chinese' },
  { label: 'Indian', value: 'Indian' },
  { label: 'American', value: 'American' },
  { label: 'Mexican', value: 'Mexican' },
];

/*
 * Parameters
 * ... TODO do this later
*/

export default function BusinessDetailCardEditable({business, visible, toggleVisible}) {
  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyle(colorScheme);
  const { logOut } = useAuth();
  
  const [newCuisine, setNewCuisine] = useState('');
  
  const businessDefaults = {
    businessName: business.name,
    //       category: business.type,
    //       cuisine: business.businessInfo.cuisine,
    //       description: business.businessInfo.description,
  };
  
  const { control, handleSubmit, reset, formState: { errors, isSubmitting }, watch, setValue } = useForm<BusinessDetailCardForm>({
    resolver: yupResolver(businessDetailCardSchema),
      mode: 'onChange',
      reValidateMode: 'onChange',
    defaultValues: businessDefaults,
  });
  
  useEffect(() => {
    reset(business);
  }, [reset, business]);
  
  const handleLogout = async () => {
    Alert.alert(
      'Cancel setup?',
      'Your setup progress will be lost and you will be signed out.',
      [
        {
          text: 'Continue setup',
          style: 'cancel',
        },
        {
          text: 'Exit setup',
          style: 'destructive',
          onPress: async () => {
            try {
              await logOut();
              router.replace('/');
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            }
          },
        },
      ]
    );
  };
  
  const onSubmit = async (formData: BusinessDetailCardForm) => {
    try {
      console.log("Name = " + formData.businessName);
      const currentUser = auth.currentUser;
      if (!currentUser) return [];
      const q = query(collection(db, 'businesses'), where('ownerId', '==', currentUser.uid));
      const snapshot = await getDocs(q);
      let docs = snapshot.docs.map(doc => {
        return doc;
      });
      
      await updateDoc(doc(db, 'businesses', docs[0].id), {name: formData.businessName,});
      
      // console.log('Business submitted with ID:', businessId);
      toggleVisible();
    } catch (error) {
      console.error('Error submitting business:', error);
      Alert.alert('Error', 'There was a problem submitting your business. Please try again.');
    }
  };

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
              <Controller
                control={control}
                name="businessName"
                render={({ field: { value, onChange, onBlur } }) => (
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Business Name</Text>
                    <TextInput
                      style={styles.input}
//                       placeholder={business.name}
//                       placeholderTextColor="#666"
                      autoCapitalize="none"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                    />
                    {errors.businessName && <Text style={styles.error}>{errors.businessName.message}</Text>}
                  </View>
                )}
              />
              <TouchableOpacity onPress={handleSubmit(onSubmit)}>
                <Text style={styles.text}>Apply</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => reset(businessDefaults)}>
                <Text style={styles.text}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={toggleVisible}>
                <Text style={styles.text}>X</Text>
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


