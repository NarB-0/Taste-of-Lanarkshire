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
          style={[profileStyles.highlight]}
          activeOpacity={0.6}
          underlayColor={styles.button.pressed}
          onPress={() => router.push("/profile/profile")}
        >
          <View style={profileStyles.spaceBetween}>
            <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
              <Feather name="user" size={24} style={[styles.contrast]} />
              <Text style={[styles.text, profileStyles.logoutButtonText]}> My Profile</Text>
            </View>
            <Feather name="chevron-right" size={24} style={[styles.contrast]} />
          </View>
        </TouchableHighlight>

        <TouchableHighlight
          style={[profileStyles.highlight]}
          activeOpacity={0.6}
          underlayColor={styles.button.pressed}
          onPress={() => router.push("/profile/favourites")}
        >
          <View style={profileStyles.spaceBetween}>
            <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
              <Feather name="star" size={24} style={[styles.contrast]} />
              <Text style={[styles.text, profileStyles.logoutButtonText]}> Favourites</Text>
            </View>
            <Feather name="chevron-right" size={24} style={[styles.contrast]} />
          </View>
        </TouchableHighlight>

        <TouchableHighlight
          style={[profileStyles.highlight]}
          activeOpacity={0.6}
          underlayColor={styles.button.pressed}
          onPress={handleLogout}
        >
          <View style={profileStyles.spaceBetween}>
            <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
              <Feather name="log-out" size={24} style={[styles.contrast]} />
              <Text style={[styles.text, profileStyles.logoutButtonText]}> Log Out</Text>
            </View>
            <Feather name="chevron-right" size={24} style={[styles.contrast]} />
          </View>
        </TouchableHighlight>

        </View>
        <View style={[profileStyles.bubble, styles.alternate]}>

        <TouchableHighlight
          style={[profileStyles.highlight]}
          activeOpacity={0.6}
          underlayColor={styles.button.pressed}
          onPress={() => router.push("/profile/support")}
        >
          <View style={profileStyles.spaceBetween}>
            <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
              <Feather name="bell" size={24} style={[styles.contrast]} />
              <Text style={[styles.text, profileStyles.logoutButtonText]}> Help & Support</Text>
            </View>
            <Feather name="chevron-right" size={24} style={[styles.contrast]} />
          </View>
        </TouchableHighlight>

        <TouchableHighlight
          style={[profileStyles.highlight]}
          activeOpacity={0.6}
          underlayColor={styles.button.pressed}
          onPress={() => router.push("/profile/about")}
        >
          <View style={profileStyles.spaceBetween}>
            <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
              <Feather name="help-circle" size={24} style={[styles.contrast]} />
              <Text style={[styles.text, profileStyles.logoutButtonText]}> About App</Text>
            </View>
            <Feather name="chevron-right" size={24} style={[styles.contrast]} />
          </View>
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
