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
import Ionicons from '@expo/vector-icons/Ionicons';
import Feather from "@expo/vector-icons/Feather";
import { HighlightButtonIcon } from '@/components/highlight_button_icon';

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

        <HighlightButtonIcon press={() => router.push("/profile/my-profile")} icon={<Feather name="user" size={24} style={[styles.contrast]} />} text="My Profile"/>
        <HighlightButtonIcon press={() => router.push("/profile/favourites")} icon={<Feather name="star" size={24} style={[styles.contrast]} />} text="Favourites"/>
        <HighlightButtonIcon press={handleLogout} icon={<Feather name="log-out" size={24} style={[styles.contrast]} />} text="Log Out"/>

      </View>

      <View style={[profileStyles.bubble, styles.alternate]}>

        <HighlightButtonIcon press={() => router.push("/profile/support")} icon={<Feather name="bell" size={24} style={[styles.contrast]} />} text="Help & Support"/>
        <HighlightButtonIcon press={() => router.push("/profile/about")} icon={<Feather name="help-circle" size={24} style={[styles.contrast]} />} text="About App"/>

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
  highlight: {
    padding: 16,
    borderRadius: 8,
    alignSelf: 'center',
    alignItems: 'center',
    width: '100%',
  },
  bubble: {
    marginTop: 30,
    borderRadius: 8,
    width: '90%',
    alignSelf: 'center',
  },
  spaceBetween: {flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      width: '100%'
  },
});
