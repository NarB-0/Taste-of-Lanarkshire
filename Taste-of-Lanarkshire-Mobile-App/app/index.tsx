/**
 * Index/Entry Screen
 * 
 * This screen acts as the entry point and handles routing based on authentication state.
 * - If not authenticated: shows login/signup options
 * - If authenticated: redirects to appropriate screen
 */

import { useEffect, useRef } from 'react';
import { View, Text, ActivityIndicator, useColorScheme, Image, Dimensions } from 'react-native';
import { Link, router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { getStyle, getColors } from '@/constants/styles';
import { LoadingScreen } from '@/components/loading_screen';
import { Ionicons } from '@expo/vector-icons';
import { LogoImage } from '@/components/logo_image';

export default function IndexScreen() {
  const { user, role, loading,isSetupComplete } = useAuth();
  const hasRedirected = useRef(false);
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);  
  const styles_colors = getColors(scheme)
  const screenWidth = Dimensions.get('window').width;


  useEffect(() => {
    if (!loading && user && role && !hasRedirected.current) {
      hasRedirected.current = true;
      if (role === 'customer') {
        router.replace('/(tabs)/home');
      } else if (role === 'business') {
      if (isSetupComplete) {
        router.replace('/(business)/business_home');
      } else {
        router.replace('/business/setup/step1');
      }
    }
    if (!user) {
      hasRedirected.current = false;
    }
  }}, [user, role, loading, isSetupComplete]);

  // Show loading spinner while checking auth state
  if (loading || (user && !role)) {
    return (
      <LoadingScreen text="Loading..."/>
    );
  }

  // If user is authenticated, show app selection
  if (user && role) {
    return (
      <LoadingScreen text="Redirecting..."/>
    );
  }

  // If not authenticated, show login/signup options
  return (
    <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>

      <LogoImage style={{ width: screenWidth * 0.8, height :(screenWidth * 0.9)/2.9 ,marginBottom : 30 , alignSelf: 'center' }}/>

      <Link href="/(auth)/customer/login" style={[styles.button, { width: '60%',  borderRadius: 18 }]}>
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'center'}}>
          <Ionicons name="person-outline" size={20} color = {styles_colors.foreground_button} style={{ marginRight: 8 }} />
          <Text style={styles.buttonText}>Continue as User</Text>
        </View>
      </Link>
      <Link href="/(auth)/business/business_register" style={[styles.button, { width: '60%',  borderRadius: 18 }]}>
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'center'}}>
          <Ionicons name="briefcase-outline" size={20} color = {styles_colors.foreground_button} style={{ marginRight: 8 }} />
          <Text style={styles.buttonText}>Continue as Business</Text>
        </View>
      </Link>    
    </View>
  );
}