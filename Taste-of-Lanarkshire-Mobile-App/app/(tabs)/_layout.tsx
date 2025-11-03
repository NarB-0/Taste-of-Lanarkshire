import { Tabs } from 'expo-router';

import React from 'react';
import Octicons from '@expo/vector-icons/Octicons';
import Entypo from '@expo/vector-icons/Entypo';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';


export default function TabLayout() {
  return (
    <Tabs screenOptions={{
        tabBarActiveTintColor: '#FFFFFF',
        headerTintColor: '#FFFFFF',
        
        tabBarStyle: {
          backgroundColor: '#111111',
          borderTopWidth: 0,
        },

        headerStyle: {
          backgroundColor: '#111111',
        },
      }}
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
