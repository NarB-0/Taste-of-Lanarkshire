/**
 * Support Screen
 * 
 * Shows support imformation for users and businesses.
 */

import { StyleSheet, Text, useColorScheme, View, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { getColors, getStyle } from '@/constants/styles';
import { Link, router } from 'expo-router';
import Fontisto from '@expo/vector-icons/Fontisto';
import SimpleLineIcons from '@expo/vector-icons/SimpleLineIcons';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function ProfileScreen() {
  const scheme = useColorScheme() ?? "light"
  const styles = getStyle(scheme);
  const colors = getColors(scheme);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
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
