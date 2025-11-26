/**
 * Customer Profile Screen
 * 
 * Shows user profile information and allows logout.
 */

import { StyleSheet, Text, useColorScheme, View, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { getStyle } from '@/constants/styles';
import { Link, router } from 'expo-router';
import Fontisto from '@expo/vector-icons/Fontisto';
import SimpleLineIcons from '@expo/vector-icons/SimpleLineIcons';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function ProfileScreen() {
  const styles = getStyle(useColorScheme());

  return (
    <ScrollView style={styles.container} >
      <Ionicons name="chevron-back" size={35} style={[styles.tabBarStyle, styles.contrast]} onPress={() => {router.back();}} />
      <View style={[styles.tabBarStyle, styles.content]}>

        <Fontisto name="email" size={100} style={[styles.contrast, {alignSelf: 'center'}]}/>
        <Text style={[styles.text, {textAlign: 'center', fontWeight: 'bold', fontSize: 20}]}>Contact Support</Text>
        <Text style={[styles.text, {textAlign: 'center', fontSize: 16}]}>Reach out to our support team!</Text>
        
        <View style={[styles.container, profileStyles.bubble, { borderRadius: 30, width: '80%', alignItems: 'center'}]}>
          <Text style={[styles.text, {fontSize: 16}]}>Email: <Link href="mailto:support@expo.dev" style={[styles.text, {fontSize: 16}]}>support@gmail.com</Link></Text>
        </View>

        <View style={[styles.alternate, profileStyles.bubble, styles.button, {alignItems: 'center', width: '40%', padding: 10, margin: 0, marginBottom: 50}]}>
          <Link href="https://www.tasteoflanarkshire.com/" style={[styles.text, {fontSize: 16}]}>Contact Us</Link>
        </View>
      </View>

      <View style={[styles.alternate, styles.content]}>
        <SimpleLineIcons name="speech" size={100} style={[styles.contrast, {alignSelf: 'center', marginTop: 15}]}/>

        <Text style={[styles.text, {fontSize: 20, fontWeight: 'bold'}]}>Feedback & Suggestions</Text>
        <Text style={[styles.text, {fontSize: 16, textAlign: 'center', margin: 10}]}>Share your feedback and suggestions to improve Taste of Lanarkshire</Text>
        
        <View style={[profileStyles.bubble, styles.input]}>
          <Text style={styles.text}>Feedback Title</Text>
        </View>

        <View style={[profileStyles.bubble, styles.input, {paddingBottom: 100}]}>
          <Text style={styles.text}>Your Feedback</Text>
        </View>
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
