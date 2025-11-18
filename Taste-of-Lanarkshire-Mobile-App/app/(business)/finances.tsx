import React, {
  useState,
  useEffect
} from 'react'

import {
  Text,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useColorScheme
} from 'react-native';

import {
  collection,
  doc,
  getDoc,
} from 'firebase/firestore';

import { db } from '../../config/firebase.ts';

import { getStyle } from '@/constants/styles';

export default function TabTwoScreen() {
  const styles = getStyle(useColorScheme() ?? 'light');

  const [ businessData, updateBusinessData ] = useState([]);

//   const currentBusiness = auth.currentBusiness; // TODO Finish this when auth is finished
//   if (!currentBusiness) return []; // Maybe this should throw an error instead
//   const businessDoc = await getDoc(doc(db, 'businesses', currentBusiness.businessId));
  const getBusinessData = async () => {
    const businessDoc = await getDoc(doc(db, "businesses", "00yv8QCWkFNGgV77q1Lc")); // FIXME This uses dummy data until auth is finished
    const contractEndDate = businessDoc.data().subscriptionExpiry.seconds || [];
    return { contractEndDate: contractEndDate, };
  }
  
  useEffect(() => {
    getBusinessData()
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
          <Text style={styles.title}>Your Subscription</Text>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Billing</Text>
            <Text style={styles.text}>Cost: £50.00 (annually)</Text>
            <Text style={styles.text}>Next Due: {businessData.contractEndDate}</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
