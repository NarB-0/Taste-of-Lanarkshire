/**
 * Customer Profile Screen
 * 
 * Shows user profile information and allows logout.
 */

import { StyleSheet, Pressable, Text, useColorScheme, View, TouchableOpacity, Alert, Button, TouchableHighlight } from 'react-native';
import { router } from 'expo-router';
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
    <View style={[styles.container]}>
      
      <LogoImage style={{ width: 300, height: 100, resizeMode: 'contain', marginTop: 70, marginBottom: 20, alignSelf: 'center' }}/>
      
      <View style={[profileStyles.bubble, styles.alternate]}>

        <TouchableHighlight
          style={[profileStyles.button]}
          activeOpacity={0.6}
          underlayColor="#444"
          onPress={() => router.push("/profile/profile")}
        >
          <Text style={[styles.text, profileStyles.logoutButtonText]}>My Profile</Text>
        </TouchableHighlight>

        <TouchableHighlight
          style={[profileStyles.button]}
          activeOpacity={0.6}
          underlayColor="#444"
          onPress={() => router.push("/profile/favourites")}
        >
          <Text style={[styles.text, profileStyles.logoutButtonText]}>Favourites</Text>
        </TouchableHighlight>

        <TouchableHighlight
          style={[profileStyles.logoutButton, styles.danger]}
          activeOpacity={0.6}
          underlayColor="#444"
          onPress={handleLogout}
        >
          <Text style={[styles.text, profileStyles.logoutButtonText]}>Log Out</Text>
        </TouchableHighlight>

        </View>
        <View style={[profileStyles.bubble, styles.alternate]}>

        <TouchableHighlight
          style={[profileStyles.button]}
          activeOpacity={0.6}
          underlayColor="#444"
          onPress={() => router.push("/profile/support")}
        >
          <Text style={[styles.text, profileStyles.logoutButtonText]}>Help & Support</Text>
        </TouchableHighlight>

        <TouchableHighlight
          style={[profileStyles.button]}
          activeOpacity={0.6}
          underlayColor="#444"
          onPress={() => router.push("/profile/about")}
        >
          <Text style={[styles.text, profileStyles.logoutButtonText]}>About App</Text>
        </TouchableHighlight>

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
    padding: 16,
    alignSelf: 'center',
    alignItems: 'center',
    width: '100%',
  },
  bubble: {
    marginTop: 30,
    padding: 20,
    borderRadius: 8,
    width: '90%',
    alignSelf: 'center',
  },
});
