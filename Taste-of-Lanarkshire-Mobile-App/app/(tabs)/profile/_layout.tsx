import { Redirect, router, Stack } from 'expo-router';

import React from 'react';
import { ActivityIndicator, Image, useColorScheme, View } from 'react-native';
import { getStyle, getHeaderTintColor } from '@/constants/styles';
import { useAuth } from '@/contexts/AuthContext';
import { LogoImageCropped } from '@/components/logo_image_cropped';
import {HeaderCropped} from '@/components/headerCropped'
import Ionicons from '@expo/vector-icons/Ionicons';

export default function Layout() {
  const scheme = useColorScheme() ?? 'dark'
  const styles = getStyle(scheme);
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

  return (
    <Stack screenOptions={{
        headerStyle: styles.headerStyle,
        headerTintColor: getHeaderTintColor(scheme),
        headerTitle: () => (
            <HeaderCropped/>
          ),
          headerTitleAlign: 'center',
          headerBackVisible: false,
          animation: "none",
          presentation: "transparentModal"
      }}>
      <Stack.Screen name="index"
          options={{
            headerShown: false,
        }}/>
    </Stack>
  )
}
