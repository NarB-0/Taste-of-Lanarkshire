/**
 * Index/Entry Screen
 * 
 * This screen acts as the entry point and handles routing based on authentication state.
 * - If not authenticated: shows login/signup options
 * - If authenticated: redirects to appropriate screen
 */

import { useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, useColorScheme } from 'react-native';
import { Link, router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';

import { getStyle } from '@/constants/styles';

export default function IndexScreen() {
  const { user, loading } = useAuth();
  const styles = getStyle(useColorScheme());

  useEffect(() => {
    // If user is authenticated, redirect to home
    // For now, we'll let user choose Customer/Business
    // Later this can be based on user role
    if (!loading && user) {
      // User is logged in - they can choose their flow
      // In future: auto-redirect based on user type
    }
  }, [user, loading]);

  // Show loading spinner while checking auth state
  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text style={[styles.text, { marginTop: 20 }]}>Loading...</Text>
      </View>
    );
  }

  // If user is authenticated, show app selection
  if (user) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>Welcome to Taste of Lanarkshire!</Text>
        <Text style={[styles.text, { marginTop: 10, marginBottom: 30, fontSize: 16 }]}>
          Choose your app:
        </Text>
        <Link href="/(tabs)/home" style={styles.button}>Customer App</Link>
        <Link href="/(business)/analytics" style={styles.button}>Business App</Link>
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
