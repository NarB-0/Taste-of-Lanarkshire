/**
 * Customer Profile Screen
 * 
 * Shows user profile information and allows logout.
 */

import { StyleSheet, Text, useColorScheme, View, TouchableOpacity, Alert, Button } from 'react-native';
import { router, Link } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { getStyle } from '@/constants/styles';

export default function ProfileScreen() {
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
      <Text style={styles.text}>Index</Text>
      
      

      <Link href="/profile/profile" push asChild>
        <Button title="My Profile" />
      </Link>

      <Link href="/profile/favourites" push asChild>
        <Button title="Favourites" />
      </Link>

      <TouchableOpacity
        style={[profileStyles.logoutButton, styles.danger]}
        onPress={handleLogout}
      >
        <Text style={[styles.text, profileStyles.logoutButtonText]}>Sign Out</Text>
      </TouchableOpacity>

      <Link href="/profile/support" push asChild>
        <Button title="Help & Support" />
      </Link>

      <Link href="/profile/about" push asChild>
        <Button title="About App" />
      </Link>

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
  button: {
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 30,
    width: '90%',
  },
});
