/**
 * Customer Profile Screen
 * 
 * Shows user profile information and allows logout.
 */

import { StyleSheet, Text, TextInput, useColorScheme, View, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { getStyle } from '@/constants/styles';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function MyProfileScreen() {
  const { user, logOut } = useAuth();
  const styles = getStyle(useColorScheme());

  return (
    <View style={styles.container}>
      <Ionicons name="chevron-back" size={35} color="white" onPress={() => {router.back();}} />
      <Text style={styles.text}>My Profile</Text>

      {user && (
        <View style={[profileStyles.userInfo, styles.alternate]}>
          <Text style={[styles.text, { marginTop: 20, fontSize: 18, fontWeight: 'bold' }]}>
            User Information
          </Text>
          <Text style={[styles.text, { marginTop: 10 }]}>
            Email: {user.email}
          </Text>
          <Text style={[styles.text, { marginTop: 10 }]}>
            Name: {user.displayName ?? "Your Name"}
          </Text>
          <Text style={[styles.text, { marginTop: 5 }]}>
            User ID: {user.uid.substring(0, 20)}...
          </Text>
        </View>
      )}
    </View>
  );
}

const profileStyles = StyleSheet.create({
  userInfo: {
    marginTop: 30,
    padding: 20,
    borderRadius: 8,
    width: '90%',
    alignSelf: 'center',
  },
});
