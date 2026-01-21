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
  getDocs,
  query,
  where,
} from 'firebase/firestore';

import { db, auth } from '../../config/firebase.ts';

import { getStyle } from '@/constants/styles';

export default function TabTwoScreen() {
  const styles = getStyle(useColorScheme() ?? 'light');
  
  const [ businessData, updateBusinessData ] = useState([]);
  
  const getBusinessData = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return [];
    const q = query(collection(db, 'businesses'), where('ownerId', '==', currentUser.uid));
    const snapshot = await getDocs(q);
    let docs = snapshot.docs.map(doc => {
      return doc.data();
    });
    const contractEndDate = docs[0].subscriptionExpiry.seconds || [];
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
    <View style={styles.card} width='100%'>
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
