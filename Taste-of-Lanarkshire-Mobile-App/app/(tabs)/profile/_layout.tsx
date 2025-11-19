import { Redirect, Stack } from 'expo-router';

import React from 'react';
import Octicons from '@expo/vector-icons/Octicons';
import Entypo from '@expo/vector-icons/Entypo';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';

import { ActivityIndicator, useColorScheme, View } from 'react-native';
import { getStyle } from '@/constants/styles';
import { useAuth } from '@/contexts/AuthContext';

export default function Layout() {
  const styles = getStyle(useColorScheme());
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={styles.text.color} />
      </View>
    );
  }

  if (!user || role !== 'customer') {
    return <Redirect href={user && role === 'business' ? '/(business)/business_home' : '/'} />;
  }

  return <Stack />;
}
