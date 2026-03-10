import { Redirect, Tabs } from 'expo-router';

import React from 'react';
import Octicons from '@expo/vector-icons/Octicons';
import Entypo from '@expo/vector-icons/Entypo';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';

import { ActivityIndicator, useColorScheme, View, Image, Text } from 'react-native';
import { getStyle, getHeaderTintColor, getColors } from '@/constants/styles';
import { useAuth } from '@/contexts/AuthContext';
import { RestaurantFiltersProvider } from '@/contexts/RestaurantFiltersContext';
import { ActiveTabProvider, useActiveTab } from '@/contexts/ActiveTabContext';

function TabsContent() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const colors = getColors(scheme);
  const { activeTabOverride, setActiveTabOverride } = useActiveTab();
  const logo = scheme === 'dark'
    ? require('@/assets/images/logo_white_cropped.png')
    : require('@/assets/images/logo_black_cropped.png');

  const activeColor = colors.foreground_tab_bar;
  const inactiveColor = scheme === 'dark' ? '#888' : '#666';

  // Helper to get tab color based on focused state and override
  const getTabColor = (tabName: string, focused: boolean) => {
    if (activeTabOverride) {
      // When on business detail page, highlight based on returnTo
      return activeTabOverride === tabName ? activeColor : inactiveColor;
    }
    return focused ? activeColor : inactiveColor;
  };

  return (
    <Tabs
      screenOptions={{
        headerStyle: styles.headerStyle,
        headerTintColor: getHeaderTintColor(scheme),
        tabBarStyle: styles.tabBarStyle,
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inactiveColor,
        headerTitle: () => (
          <Image
            source={logo}
            style={{ width: 300, height: 40, resizeMode: 'contain' }}
          />
        ),
        headerTitleAlign: 'center',
      }}
      screenListeners={{
        tabPress: () => {
          // Clear override when any tab is pressed
          setActiveTabOverride(null);
        },
      }}
      backBehavior='order'
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          headerShown: false,
          tabBarIcon: ({ focused }) => (
            <Octicons name="home-fill" size={24} color={getTabColor('home', focused)} />
          ),
          tabBarLabel: ({ focused }) => (
            <Text style={{ color: getTabColor('home', focused), fontSize: 10 }}>Home</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="list"
        options={{
          title: 'List',
          tabBarIcon: ({ focused }) => (
            <Octicons name="list-unordered" size={24} color={getTabColor('list', focused)} />
          ),
          tabBarLabel: ({ focused }) => (
            <Text style={{ color: getTabColor('list', focused), fontSize: 10 }}>List</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          tabBarIcon: ({ focused }) => (
            <Entypo name="map" size={24} color={getTabColor('map', focused)} />
          ),
          tabBarLabel: ({ focused }) => (
            <Text style={{ color: getTabColor('map', focused), fontSize: 10 }}>Map</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          headerShown: false,
          tabBarIcon: ({ focused }) => (
            <FontAwesome5 name="user-circle" size={24} color={getTabColor('profile', focused)} />
          ),
          tabBarLabel: ({ focused }) => (
            <Text style={{ color: getTabColor('profile', focused), fontSize: 10 }}>Profile</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="business/[businessId]"
        options={{
          href: null,
          tabBarStyle: styles.tabBarStyle,
        }}
      />
    </Tabs>
  );
}

export default function TabLayout() {
  const scheme = useColorScheme() ?? 'light';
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
    <ActiveTabProvider>
      <RestaurantFiltersProvider>
        <TabsContent />
      </RestaurantFiltersProvider>
    </ActiveTabProvider>
  );
}
