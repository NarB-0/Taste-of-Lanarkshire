/**
 * Customer Profile Screen
 * 
 * Shows user profile information and allows logout.
 */

import { StyleSheet, Text, useColorScheme, View, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { getStyle } from '@/constants/styles';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function ProfileScreen() {
  const { user, logOut } = useAuth();
  const styles = getStyle(useColorScheme());

  return (
    <View style={styles.container}>
      <Ionicons name="chevron-back" size={35} color="white" onPress={() => {router.back();}} />
      <Text style={styles.text}>Favourites</Text>
    </View>
  );
}

const profileStyles = StyleSheet.create({
  userInfo: {
    marginTop: 30,
    padding: 20,
    borderRadius: 8,
    width: '90%',
  },
  logoutButton: {
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 30,
    width: '90%',
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
