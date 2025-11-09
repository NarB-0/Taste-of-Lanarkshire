/**
 * Index/Entry Screen
 * 
 * This screen acts as the entry point and handles routing based on authentication state.
 * - If not authenticated: shows login/signup options
 * - If authenticated: redirects to appropriate screen
 */

import { useEffect, useRef } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, useColorScheme } from 'react-native';
import { Link, router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';

import { getStyle } from '@/constants/styles';

export default function IndexScreen() {
  const { user, role, loading } = useAuth();
  const styles = getStyle(useColorScheme());
  const hasRedirected = useRef(false);

  useEffect(() => {
    if (!loading && user && role && !hasRedirected.current) {
      hasRedirected.current = true;
      if (role === 'customer') {
        router.replace('/(tabs)/home');
      } else if (role === 'business') {
        router.replace('/(business)/business_home');
      }
    }
    if (!user) {
      hasRedirected.current = false;
    }
  }, [user, role, loading]);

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
    <View style={styles.container}>
      <Text style={styles.text}>Taste of Lanarkshire</Text>
      <Text style={[styles.text, { marginTop: 10, marginBottom: 30, fontSize: 16 }]}>
        Please sign in to continue
      </Text>
      <Link href="/(auth)/customer/login" style={styles.button}>Customer Login</Link>
      <Link href="/(auth)/business/business_login" style={styles.button}>Business Login</Link>
    </View>
  );
}
