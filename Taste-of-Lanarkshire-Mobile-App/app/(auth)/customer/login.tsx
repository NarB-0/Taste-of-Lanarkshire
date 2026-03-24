/**
 * Login Screen
 * 
 * This screen allows users to login with email and password.
 * It uses Firebase Authentication for the sign-in process.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  useColorScheme,
  ScrollView,
} from 'react-native';
import { Link, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';

import { useAuth } from '@/contexts/AuthContext';
import { getColors, getStyle } from '@/constants/styles';
import { textInputEmailFieldProps, textInputLoginPasswordProps } from '@/constants/textInputAutofill';
import { LogoImage } from '@/components/logo_image';
import Ionicons from '@expo/vector-icons/Ionicons';

interface CustomerLoginFormData {
  email: string;
  password: string;
}

const schema = yup.object({
  email: yup.string().email('Enter a valid email').required('Email is required'),
  password: yup.string().required('Password is required').min(8, 'Password must be at least 8 characters'),
});

export default function LoginScreen() {
  const { signIn } = useAuth();
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const styles_colors = getColors(scheme)

  const {control,handleSubmit,formState: { errors, isSubmitting },} = useForm<CustomerLoginFormData>({
    resolver: yupResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const handleLogin = async (data: any) => {
    try {
      await signIn(data.email.trim(), data.password);
      // Navigate to home after successful login
      router.dismissAll();
      router.replace('/(tabs)/home');
    } catch (error: any) {
      // Handle Firebase auth errors
      let errorMessage = 'Failed to login. Please try again.';

      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email.';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many failed attempts. Please try again later.';
      } else if (error.code === 'auth/invalid-credential') {
        errorMessage = 'Invalid email or password.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert('Login Error', errorMessage);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: styles_colors.logo_background }]}
    >
      <ScrollView contentContainerStyle={[styles.scrollContent]} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 40, paddingHorizontal: 16, justifyContent: 'space-between', }}>
          <TouchableOpacity testID="back-button" onPress={handleBack} style={{ padding: 6, borderRadius: 12 }}>
            <Ionicons name="arrow-back" size={24} color={styles_colors.foreground_default} />
          </TouchableOpacity>
          <LogoImage style={{ width: 300, height: 100, resizeMode: 'contain', marginTop: 30, marginBottom: 20, alignSelf: 'center' }} />
          <View style={{ width: 32 }} />
        </View>
        <View style={[styles.content, {
          backgroundColor: styles_colors.background_default, borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          overflow: 'hidden',
        }]}>
        <Text style={[styles.title, { marginTop: 20 }]}>Welcome Back</Text>
        <Text style={styles.subtitle}>Login to continue</Text>

        <View style={styles.form}>
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, value } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  {...textInputEmailFieldProps}
                  style={styles.input}
                  placeholder="Enter your email"
                  placeholderTextColor="#666"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                />
                {errors.email && <Text style={styles.error}>{errors.email.message}</Text>}
              </View>
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, value } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  {...textInputLoginPasswordProps}
                  style={styles.input}
                  placeholder="Enter your password"
                  placeholderTextColor="#666"
                  secureTextEntry
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                />
                {errors.password && (
                  <Text style={styles.error}>{errors.password.message}</Text>
                )}
              </View>
            )}
          />

          <TouchableOpacity
            style={[styles.button, isSubmitting && styles.buttonDisabled]}
            onPress={handleSubmit(handleLogin)}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Login</Text>
            )}
          </TouchableOpacity>

          <View style={styles.linkContainer}>
            <Text style={styles.text}>Don't have an account? </Text>
            <Link href="/customer/signup" asChild>
              <TouchableOpacity disabled={isSubmitting}>
                <Text style={styles.link}>Sign Up</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
