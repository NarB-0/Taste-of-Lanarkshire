/**
 * Customer Profile Screen
 * 
 * Shows user profile information and allows logout.
 */

import { StyleSheet, Pressable, Text, useColorScheme, View, TouchableOpacity, Alert, Button } from 'react-native';
import { router, Link } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { getStyle } from '@/constants/styles';
import { LogoImage } from '@/components/logo_image';

export default function ProfileScreen() {
  const { user, logOut } = useAuth();
  const scheme = useColorScheme() ?? 'dark'
  const styles = getStyle(scheme);

  const logo = scheme === 'dark'
      ? require('@/assets/images/logo_white.png')
      : require('@/assets/images/logo_black.png');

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
      
      <LogoImage style={{ width: 300, height: 100, resizeMode: 'contain', marginTop: 70, marginBottom: 20, alignSelf: 'center' }}/>
      <Text style={styles.text}>Index</Text>
      
      <View style={[profileStyles.bubble, styles.alternate]}>
        <Link href="/profile/profile" push asChild>
          <Button title="My Profile" />
        </Link>

        <Link href="/profile/profile" asChild>
          <Pressable>
            <Text>Home</Text>
          </Pressable>
        </Link>

        <Link href="/profile/favourites" push asChild>
          <Button title="Favourites"/>
        </Link>

        <TouchableOpacity
          style={[profileStyles.logoutButton, styles.danger]}
          onPress={handleLogout}
        >
          <Text style={[styles.text, profileStyles.logoutButtonText]}>Log Out</Text>
        </TouchableOpacity>
        </View>
        <View style={[profileStyles.bubble, styles.alternate]}>

        <Link href="/profile/support" push asChild>
          <Button title="Help & Support" />
        </Link>

        <Link href="/profile/about" push asChild>
          <Button title="About App" />
        </Link>

      </View>
    </View>
  );
}

const profileStyles = StyleSheet.create({
  logoutButton: {
    borderRadius: 8,
    padding: 16,
    alignSelf: 'center',
    alignItems: 'center',
    margin: 15,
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
  bubble: {
    marginTop: 30,
    padding: 20,
    borderRadius: 8,
    width: '90%',
    alignSelf: 'center',
  },
});
