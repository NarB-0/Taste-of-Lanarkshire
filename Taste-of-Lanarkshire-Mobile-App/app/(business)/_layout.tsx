import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, useColorScheme, View } from 'react-native';

import { router } from "expo-router";
import React, { useState, useEffect } from 'react'

import Octicons from '@expo/vector-icons/Octicons';
import Entypo from '@expo/vector-icons/Entypo';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';

import { getStyle, getHeaderTintColor } from '@/constants/styles';
import { useAuth } from '@/contexts/AuthContext';

import {
  collection,
  doc,
  getDoc,
} from 'firebase/firestore';

import { db } from '../../config/firebase.ts';


export default function TabLayout() {
  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyle(colorScheme);
  const { user, role, loading } = useAuth();
  
  const getOwnerData = async () => {
    if (user && role == 'business' && !loading) {
      const ownerDoc = await getDoc(doc(db, 'users', user.uid));
      console.log("!: " + ownerDoc);
      const isSetUp = ownerDoc.data().isSetupComplete;
      if (!isSetUp) {
        router.replace("/(auth)/business/setup/step1");
      }
      return { isSetUp: isSetUp, };
    }
  }
  
  useEffect(() => {
    getOwnerData()
    .catch(error => {
      console.error(error);
    });
  }, [])

  if (loading) {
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
        headerStyle: styles.headerStyle,
        headerTintColor: getHeaderTintColor(colorScheme),
        tabBarStyle: styles.tabBarStyle,
        headerShown: false,
      }}
      backBehavior='order'
    >
      <Tabs.Screen
        name="business_home"
        options={{
          title: 'Home',
          headerShown: false,
          tabBarIcon: ({ color }) => (<Octicons name="home-fill" size={24} color={color} />),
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
          headerShown: false
        }}
      />

      <Tabs.Screen
        name="business_profile"
        options={{
          title: 'Profile',
          headerShown: false,
          tabBarIcon: ({ color }) => (<FontAwesome5 name="user-circle" size={24} color={color} />),
        }}
      />
    </Tabs>
  );
}
