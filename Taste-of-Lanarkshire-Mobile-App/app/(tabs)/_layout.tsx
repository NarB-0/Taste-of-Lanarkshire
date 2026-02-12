import { Redirect, Tabs } from 'expo-router';

import React from 'react';
import Octicons from '@expo/vector-icons/Octicons';
import Entypo from '@expo/vector-icons/Entypo';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';

import { ActivityIndicator, useColorScheme, View, Image } from 'react-native';
import { getStyle, getHeaderTintColor } from '@/constants/styles';
import { useAuth } from '@/contexts/AuthContext';
import { RestaurantFiltersProvider } from '@/contexts/RestaurantFiltersContext';

export default function TabLayout() {
  const scheme = useColorScheme() ?? 'light';
  const styles=getStyle(scheme);
  const logo = scheme === 'dark'
    ? require('@/assets/images/logo_white_cropped.png')
    : require('@/assets/images/logo_black_cropped.png');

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
    <RestaurantFiltersProvider>
      <Tabs
      screenOptions={{
        headerStyle: styles.headerStyle,
        headerTintColor: getHeaderTintColor(scheme),
        tabBarStyle: styles.tabBarStyle,
        headerTitle: () => (
            <Image
              source={logo}
              style={{ width: 300, height: 40, resizeMode: 'contain' }}
            />
          ),
          headerTitleAlign: 'center',
      }}
      
      backBehavior='order'
      >
        <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          headerShown: false,
          tabBarIcon: ({ color }) => (<Octicons name="home-fill" size={24} color={color} />),
        }}
      />
        <Tabs.Screen
        name="list"
        options={{
          title: 'List',
          tabBarIcon: ({ color }) => (<Octicons name="list-unordered" size={24} color={color} />),
        }}
      />
        <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          tabBarIcon: ({ color }) => (<Entypo name="map" size={24} color={color} />),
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
        <Tabs.Screen
        name="business/[businessId]"
        options={{
          href: null,
        }}
        />
      </Tabs>
    </RestaurantFiltersProvider>
  );
}
