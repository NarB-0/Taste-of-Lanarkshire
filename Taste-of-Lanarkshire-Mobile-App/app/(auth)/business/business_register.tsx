/**
 * Sign Up Screen - Business Side
 * 
 * This screen allows users to create a new account with email and password.
 * It uses Firebase Authentication for the sign-up process.
 * The form uses React hook form and Yup for easier form error handling 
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
  ScrollView,
  useColorScheme,
} from 'react-native';
import { Link, router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { getColors, getStyle } from '@/constants/styles';
import { textInputEmailFieldProps, textInputNewPasswordProps } from '@/constants/textInputAutofill';
import { useForm, Controller } from 'react-hook-form';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { LogoImage } from '@/components/logo_image';
import Ionicons from '@expo/vector-icons/Ionicons';

interface BusinessSignUpFormData {
  email: string;
  password: string;
  confirmPassword: string;
}

const schema = yup.object({
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().required("Password is required").min(8, "Password must be at least 8 characters")
    .matches(/[a-z]/, "Password must contain at least one lowercase letter")
    .matches(/[A-Z]/, "Password must contain at least one uppercase letter")
    .matches(/[0-9]/, "Password must contain at least one number"),
  confirmPassword: yup.string().oneOf([yup.ref('password')], 'Passwords do not match').required('Confirm password is required'),
});

export default function BusinessRegister() {
  const { signUp } = useAuth();
  const scheme = useColorScheme() ?? 'light'
  const styles = getStyle(scheme);
  const styles_colors = getColors(scheme);
  
  const [loading, setLoading] = useState(false);

  const { control, handleSubmit, formState: { errors, isValid } } = useForm<BusinessSignUpFormData>({
    resolver: yupResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const onSubmit = async (data: BusinessSignUpFormData) => {
    setLoading(true);
    try {
      await signUp(data.email.trim(), data.password, 'business');
      router.dismissAll();
      router.replace('/');
    } catch (error: any) {
      let errorMessage = 'Failed to create account. Please try again.';
      if (error.code === 'auth/email-already-in-use') errorMessage = 'Email already in use.';
      else if (error.code === 'auth/invalid-email') errorMessage = 'Invalid email.';
      else if (error.code === 'auth/weak-password') errorMessage = 'Weak password.';
      else if (error.message) errorMessage = error.message;

      Alert.alert('Sign Up Error', errorMessage);
    } finally {
      setLoading(false);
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
          <Text style={[styles.title, {marginTop: 20}]}>Create Account</Text>
          <Text style={styles.subtitle}>Sign up to get started</Text>

          <View style={styles.form}>
            <Controller
              control={control}
              name="email"
              render={({ field: { value, onChange, onBlur } }) => (
                <View style={styles.inputContainer}>
                  <Text style={styles.label}>Email</Text>
                  <TextInput
                    {...textInputEmailFieldProps}
                    style={styles.input}
                    placeholder="Enter your email"
                    placeholderTextColor="#666"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    editable={!loading}
                  />
                  {errors.email && <Text style={styles.error}>{errors.email.message}</Text>}
                </View>
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { value, onChange, onBlur } }) => (
                <View style={styles.inputContainer}>
                  <Text style={styles.label}>Password</Text>
                  <TextInput
                    {...textInputNewPasswordProps}
                    style={styles.input}
                    placeholder="Enter your password"
                    placeholderTextColor="#666"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    secureTextEntry
                    autoCapitalize="none"
                    editable={!loading}
                  />
                  {errors.password && <Text style={styles.error}>{errors.password.message}</Text>}
                </View>
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { value, onChange, onBlur } }) => (
                <View style={styles.inputContainer}>
                  <Text style={styles.label}>Confirm Password</Text>
                  <TextInput
                    {...textInputNewPasswordProps}
                    style={styles.input}
                    placeholder="Confirm your password"
                    placeholderTextColor="#666"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    secureTextEntry
                    autoCapitalize="none"
                    editable={!loading}
                  />
                  {errors.confirmPassword && <Text style={styles.error}>{errors.confirmPassword.message}</Text>}
                </View>
              )}
            />

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleSubmit(onSubmit)}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Sign Up</Text>}
            </TouchableOpacity>

            <View style={styles.linkContainer}>
              <Text style={styles.text}>Already have an account? </Text>
              <Link href="/(auth)/business/business_login" asChild>
                <TouchableOpacity disabled={loading}>
                  <Text style={styles.link}>Login</Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        </View>

      </ScrollView>

    </KeyboardAvoidingView>

  );
}
