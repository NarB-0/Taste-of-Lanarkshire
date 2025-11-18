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

  const getBusinessData = async () => {
    //   const currentBusiness = auth.currentBusiness; // TODO Finish this when auth is finished
    //   if (!currentBusiness) return []; // Maybe this should throw an error instead
    //   const businessDoc = await getDoc(doc(db, 'businesses', currentBusiness.businessId));
    const businessDoc = await getDoc(doc(db, "businesses", "00yv8QCWkFNGgV77q1Lc")); // FIXME This uses dummy data until auth is finished
    const contractEndDate = businessDoc.data().subscriptionExpiry.seconds || [];
    return { contractEndDate: contractEndDate, };
  }
  
  function prettifyDueDate(timeStamp) { // Format the due date nicely
    const date = new Date(timeStamp * 1000);
    const now = Date.now();
    const difference = date.getTime() - now;
    const daysUntil = Math.round(difference / (60 * 60 * 24 * 1000)); // convert millis into days
    if (date.getTime() < now) {
      return "OVERDUE - Please renew your subscription ASAP"
    }
    return "" + date.toDateString() + " (in " + daysUntil + " days)";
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
            <Text style={styles.boldText}>Cost:</Text>
            <Text style={styles.text}>        £50.00 (annually)</Text>
            <Text style={styles.boldText}>Next Due:</Text>
            <Text style={styles.text}>        {prettifyDueDate(businessData.contractEndDate)}</Text>
            <Text style={styles.text}></Text>
            <Text style={styles.sectionTitle}>What You Get</Text>
            <Text style={styles.text}> - Featured on our maps</Text>
            <Text style={styles.text}> - Analytics insights</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
