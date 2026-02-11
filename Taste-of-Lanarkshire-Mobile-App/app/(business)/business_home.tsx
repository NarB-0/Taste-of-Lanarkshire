import React, {
  useState,
  useEffect
} from 'react'

import { useRouter } from 'expo-router';

import {
  Text,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useColorScheme
} from 'react-native';

import { getStyle } from '@/constants/styles';

import { BusinessRegistrationProvider } from '@/contexts/BusinessRegistrationContext';

import RestaurantCard, { Restaurant } from '@/components/RestaurantCard';
import BusinessDetailCard from '@/components/BusinessDetailCard';
import BusinessDetailCardEditable from '@/components/BusinessDetailCardEditable';

import getCurrentBusiness from '@/helpers/business-home-helper'

export default function TabTwoScreen() {
  const styles = getStyle(useColorScheme() ?? 'light');
  const router = useRouter();
  
  const [ businessData, updateBusinessData ] = useState([]);
  const [ showDetails, updateShowDetails ] = useState(false);
  const [ editDetails, updateEditDetails ] = useState(false);
  const toggleShowDetails = () => updateShowDetails(p => !p);
  const toggleEditDetails = () => updateEditDetails(p => !p);
  
  useEffect(() => {
    getCurrentBusiness()
    .then(data => updateBusinessData(data))
    .catch(error => {
      console.error(error);
    });
  }, [])
  
  return (
    <KeyboardAvoidingView
    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <View style={styles.card} width='100%' marginBottom='5%'>
            <Text style={styles.text} paddingBottom='20%'>placholder for analytics...</Text>
          </View>
          <View style={styles.card} width='100%'>
            <Text style={styles.sectionTitle}>What Customers See</Text>
            <RestaurantCard
            restaurant={{
              id: 'this-shouldnt-be-needed-??',
              name: businessData.name || businessData.businessInfo?.name || 'Unnamed',
              cuisine: businessData.businessInfo?.cuisine || undefined,
              image: businessData.media?.photos?.[0] || businessData.media?.logo || businessData.image || undefined,
              location: businessData.location || undefined,
            }}
              onTagPress={(tag) => {/* Pressing a tag should do nothing in the preview */}}
            />
            <TouchableOpacity style={styles.button} onPress={() => {
              toggleShowDetails();
            }}>
              <Text style={styles.text}>View more info</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={() => {
              toggleEditDetails();
            }}>
            <Text style={styles.text}>Edit details</Text>
            </TouchableOpacity>
            <BusinessDetailCardEditable business={businessData} visible={editDetails} toggleVisible={toggleEditDetails}/>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
