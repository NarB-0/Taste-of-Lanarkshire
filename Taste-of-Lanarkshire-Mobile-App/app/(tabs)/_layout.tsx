import { Tabs } from 'expo-router';

import React from 'react';
import Octicons from '@expo/vector-icons/Octicons';
import Entypo from '@expo/vector-icons/Entypo';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';

import { useColorScheme } from 'react-native';
import { getStyle } from '@/constants/styles';

export default function TabLayout() {
  const styles = getStyle(useColorScheme());
  return (
    <Tabs screenOptions={[styles.headerStyle, styles.tabBarStyle]}
      backBehavior='order'
      >
        
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          headerShown: false,
          tabBarIcon: ( {color} ) => (<Octicons name="home-fill" size={24} color={color} />),
        }}
      />
      <Tabs.Screen
        name="list"
        options={{
          title: 'List',
          tabBarIcon: ( {color} ) => (<Octicons name="list-unordered" size={24} color={color} />),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          tabBarIcon: ( {color} ) => (<Entypo name="map" size={24} color={color} />),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ( {color} ) => (<FontAwesome5 name="user-circle" size={24} color={color} />),
        }}
      />
    </Tabs>
  );
}
