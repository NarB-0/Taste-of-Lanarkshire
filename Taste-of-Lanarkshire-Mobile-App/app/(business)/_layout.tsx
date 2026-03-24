import { Redirect, Tabs , router } from 'expo-router';
import { ActivityIndicator, useColorScheme, View } from 'react-native';


import React, { useState, useEffect } from 'react'

import Octicons from '@expo/vector-icons/Octicons';
import Entypo from '@expo/vector-icons/Entypo';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';

import { getStyle, getHeaderTintColor, getColors } from '@/constants/styles';
import { useAuth } from '@/contexts/AuthContext';

import Purchases from 'react-native-purchases';


export default function TabLayout() {
  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyle(colorScheme);
  const colors = getColors(colorScheme);
  const activeColor = colors.foreground_tab_bar;
  const inactiveColor = colorScheme === 'dark' ? '#888' : '#666';

  const { user, role, loading, isSetupComplete } = useAuth();
  const [checkingAccess, setCheckingAccess] = useState(true);

  useEffect(() => {
    const checkAccess = async () => {
      if (!user || role !== 'business') {
        setCheckingAccess(false);
        return;
      }

      try {
        const customerInfo = await Purchases.getCustomerInfo();
        const entitlement = customerInfo.entitlements.all['Taste of Lanarkshire Pro'];
        const isActive = entitlement?.isActive;

        if (!isActive) {
          router.replace('/(auth)/business/setup/subscription');
          return;
        }

        if (isSetupComplete === false) {
          router.replace('/(auth)/business/setup/step1');
          return;
        }

      } catch (error) {
        console.error('Subscription check failed:', error);
        router.replace('/(auth)/business/setup/subscription');
      } finally {
        setCheckingAccess(false);
      }
    };

    if (!loading) {
      checkAccess();
    }
  }, [user, role, loading, isSetupComplete]);

  // Show loading icon while verifying access
  if (loading || checkingAccess) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={styles.text.color} />
      </View>
    );
  }

  if (!user || role !== 'business') {
    return <Redirect href={user && role === 'customer' ? '/(tabs)/home' : '/'} />;
  }
  

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: [styles.headerStyle,{ backgroundColor: colors.background_tab_bar }],
        headerTintColor: getHeaderTintColor(colorScheme),
        tabBarStyle: styles.tabBarStyle,
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inactiveColor,
        headerTitle: '',
      }}
      backBehavior='order'
    >
      <Tabs.Screen
        name="business_home"
        options={{
          title: 'Home',
          headerShown: true,
          tabBarIcon: ({ color }) => (<Octicons name="home-fill" size={24} color={color} />),
        }}
      />

      <Tabs.Screen
        name="analytics"
        options={{
          title: 'Analytics',
          headerShown: true,
          tabBarIcon: ({ color }) => (<Octicons name="graph" size={24} color={color} />),

        }}
      />

      <Tabs.Screen
        name="finances"
        options={{
          title: 'Finances',
          headerShown: true,
          tabBarIcon: ({ color }) => (<Octicons name="credit-card" size={24} color={color} />),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          headerShown: false,
          tabBarIcon: ({ color }) => (<FontAwesome5 name="user-circle" size={24} color={color} />),
        }}
      />
    </Tabs>
  );
}
