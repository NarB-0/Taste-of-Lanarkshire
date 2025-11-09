import { Tabs } from 'expo-router';
import { useColorScheme } from 'react-native';

import React from 'react';
import Octicons from '@expo/vector-icons/Octicons';
import Entypo from '@expo/vector-icons/Entypo';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';

import { getStyle } from '@/constants/styles';

export default function TabLayout() {
  const styles = getStyle(useColorScheme());
  return (
    <Tabs screenOptions={[styles.headerStyle, styles.tabBarStyle]}
      backBehavior='order'
      >
      
      <Tabs.Screen
        name="business_home"
        options={{
          title: 'Home',
          headerShown: false,
          tabBarIcon: ( {color} ) => (<Octicons name="home-fill" size={24} color={color} />),

        }}
      />

      <Tabs.Screen
        name="analytics"
        options={{
          title: 'Analytics',
          headerShown: false,

        }}
      />

      <Tabs.Screen
        name="finances"
        options={{
          title: 'Finances',
        }}
      />

      <Tabs.Screen
        name="business_profile"
        options={{
          title: 'Profile',
          tabBarIcon: ( {color} ) => (<FontAwesome5 name="user-circle" size={24} color={color} />),

        }}
      />
    </Tabs>
  );
}
