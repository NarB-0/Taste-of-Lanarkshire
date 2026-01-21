/**
 * Index/Entry Screen
 * 
 * This screen acts as the entry point and handles routing based on authentication state.
 * - If not authenticated: shows login/signup options
 * - If authenticated: redirects to appropriate screen
 */

import { useEffect, useRef } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, useColorScheme, Image, Dimensions } from 'react-native';
import { Link, router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';

import { getStyle } from '@/constants/styles';


export default function IndexScreen() {
  const { user, role, loading,isSetupComplete } = useAuth();
  const hasRedirected = useRef(false);
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);  
  const logoImage = scheme === 'dark'? require('../assets/images/logo_white.png'): require('../assets/images/logo_black.png');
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
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text style={[styles.text, { marginTop: 20 }]}>Loading...</Text>
      </View>
    );
  }

  // If user is authenticated, show app selection
  if (user && role) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text style={[styles.text, { marginTop: 20 }]}>Redirecting...</Text>
      </View>
    );
  }

  // If not authenticated, show login/signup options
  return (
    <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
      <Image style={{ width: screenWidth * 0.8, height :(screenWidth * 0.9)/2.9 ,marginBottom : 30 }} source={logoImage}/>
      <Link href="/(auth)/customer/login" style={styles.button}><Text style={styles.buttonText}>Continue as User</Text></Link>
      <Link href="/(auth)/business/business_login" style={styles.button}><Text style={styles.buttonText}>Continue as Business</Text></Link>
    </View>
  );
}