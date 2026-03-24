/**
 * Support Screen
 * 
 * Shows support imformation for users and businesses.
 */

import { StyleSheet, Text, useColorScheme, View, TouchableOpacity, Alert, ScrollView, TextInput } from 'react-native';
import { getColors, getStyle } from '@/constants/styles';
import { textInputNoSystemAutofill } from '@/constants/textInputAutofill';
import { Link, router } from 'expo-router';
import Fontisto from '@expo/vector-icons/Fontisto';
import SimpleLineIcons from '@expo/vector-icons/SimpleLineIcons';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';

export default function ProfileScreen() {
  const scheme = useColorScheme() ?? "light";
  const styles = getStyle(scheme);
  const colors = getColors(scheme);

  const [title, setTitle] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const handleSubmit = () => {
    if (!title || !feedback) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }

    Alert.alert("Feature Unavailable", "Feedback submission isn't available yet. Please use the email option above to contact support.");
    
    setTitle('');
    setFeedback('');
  };

  return (
    <ScrollView style={styles.container} >
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingTop: 16, backgroundColor: colors.background_tab_bar }}>
        <TouchableOpacity onPress={handleBack} style={{ padding: 6, borderRadius: 12 }}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground_default}/>
        </TouchableOpacity>
      </View>
      <View style={[styles.tabBarStyle, styles.content]}>

        <Fontisto name="email" size={100} style={[styles.contrast, {alignSelf: 'center'}]}/>
        <Text style={[styles.text, {textAlign: 'center', fontWeight: 'bold', fontSize: 20}]}>Contact Support</Text>
        <Text style={[styles.text, {textAlign: 'center', fontSize: 16}]}>Reach out to our support team!</Text>
        
        <View style={[styles.container, profileStyles.bubble, { borderRadius: 30, width: '80%', alignItems: 'center'}]}>
          <Text style={[styles.text, {fontSize: 16}]}>Email: <Link href="mailto:support@expo.dev" style={[styles.text, {fontSize: 16, color: colors.link }]}>support@gmail.com</Link></Text>
        </View>

        <View style={[styles.alternate, profileStyles.bubble, styles.button, {alignItems: 'center', width: '40%', padding: 10, margin: 0, marginBottom: 50}]}>
          <Link href="https://www.tasteoflanarkshire.com/" style={[styles.text, {fontSize: 16}]}>Contact Us</Link>
        </View>
      </View>

      <View style={[styles.alternate, styles.content]}>
        <SimpleLineIcons name="speech" size={100} style={[styles.contrast, {alignSelf: 'center', marginTop: 15}]}/>

        <Text style={[styles.text, {fontSize: 20, fontWeight: 'bold'}]}>Feedback & Suggestions</Text>
        <Text style={[styles.text, {fontSize: 16, textAlign: 'center', margin: 10}]}>Share your feedback and suggestions to improve Taste of Lanarkshire</Text>


        <TextInput
          {...textInputNoSystemAutofill}
          placeholder="Feedback Title"
          value={title}
          onChangeText={setTitle}
          style={[styles.input, profileStyles.bubble]}
          placeholderTextColor="#999"
        />

        <TextInput
          {...textInputNoSystemAutofill}
          placeholder="Your Feedback"
          value={feedback}
          onChangeText={setFeedback}
          multiline
          style={[styles.input, profileStyles.bubble, { height: 120, textAlignVertical: 'top' }]}
          placeholderTextColor="#999"
        />

        <TouchableOpacity
          onPress={handleSubmit}
          style={[styles.button, profileStyles.bubble, { alignItems: 'center', backgroundColor: scheme == 'dark' ? '#666' : '#999' }]}
        >
          <Text style={[styles.text, { color: '#fff', fontWeight: 'bold' }]}> Submit Feedback</Text>
        </TouchableOpacity> 
      </View>
    </ScrollView>
  );
}

const profileStyles = StyleSheet.create({
  userInfo: {
    marginTop: 30,
    padding: 20,
    borderRadius: 8,
    width: '90%',
  },
  bubble: {
    margin: 15,
    padding: 20,
    borderRadius: 8,
    width: '90%',
    alignSelf: 'center',
  },
});

