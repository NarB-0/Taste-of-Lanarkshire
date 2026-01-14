import { Stack } from 'expo-router';
import { useColorScheme } from 'react-native';

import { getStyle } from '@/constants/styles';

export default function CustomerLayout() {
  const styles = getStyle(useColorScheme());
  return (
    <Stack
      screenOptions={[styles.headerStyle]}
    >
      <Stack.Screen
        name="login"
        options={{
          title: 'Login',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="signup"
        options={{
          title: 'Sign Up',
          headerShown: false,
        }}
      />
    </Stack>
  );
}

