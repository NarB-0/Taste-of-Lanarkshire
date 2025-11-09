/**
 * Business Profile Screen
 * 
 * Shows Business profile information and allows logout.
 */

import { StyleSheet, Text, useColorScheme, View, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { getStyle } from '@/constants/styles';

export default function BusinessProfileScreen() {
  const { user, logOut } = useAuth();
  const styles = getStyle(useColorScheme());

  const handleLogout = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await logOut();
              router.replace('/');
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Profile</Text>
      
      {user && (
        <View style={[profileStyles.userInfo, styles.alternate]}>
          <Text style={[styles.text, { marginTop: 20, fontSize: 18, fontWeight: 'bold' }]}>
            User Information
          </Text>
          <Text style={[styles.text, { marginTop: 10 }]}>
            Email: {user.email}
          </Text>
          <Text style={[styles.text, { marginTop: 5 }]}>
            User ID: {user.uid.substring(0, 20)}...
          </Text>
        </View>
      )}

      <TouchableOpacity
        style={[profileStyles.logoutButton, styles.danger]}
        onPress={handleLogout}
      >
        <Text style={[styles.text, profileStyles.logoutButtonText]}>Sign Out</Text>
      </TouchableOpacity>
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
