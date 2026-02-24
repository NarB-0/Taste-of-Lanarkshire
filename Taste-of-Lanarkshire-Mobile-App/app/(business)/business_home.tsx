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
import BusinessDetailCardEditable from '@/components/BusinessDetailCardEditable';

import getCurrentBusiness from '@/helpers/business-home-helper'

export default function TabTwoScreen() {
  const styles = getStyle(useColorScheme() ?? 'light');
  const router = useRouter();
  
  const [ businessData, updateBusinessData ] = useState([]);
  const [ editDetails, updateEditDetails ] = useState(false);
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
          <View flexDirection='row' justifyContent='space-between' height='15%' width='100%'>
            <View style={styles.card} width='47%' height='100%'>
              <Text style={styles.sectionTitle}>Analytic 1</Text>
              <Text style={[styles.text, {fontSize: 30}]}>600</Text>
            </View>
            <View style={styles.card} width='47%' height='100%'>
              <Text style={styles.sectionTitle}>Analytic 2</Text>
              <Text style={[styles.text, {fontSize: 30}]}>150</Text>
            </View>
          </View>
          <TouchableOpacity style={[styles.button, { width: '100%' }]} onPress={() => { toggleEditDetails() }}>
            <Text style={styles.buttonText}>Preview & Edit Details</Text>
          </TouchableOpacity>
          <BusinessDetailCardEditable business={businessData} visible={editDetails} toggleVisible={toggleEditDetails}/>
          <View style={styles.card} marginTop='10' width='100%'>
            <Text style={styles.sectionTitle}>Reviews</Text>
            <Text style={styles.text}>...</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
