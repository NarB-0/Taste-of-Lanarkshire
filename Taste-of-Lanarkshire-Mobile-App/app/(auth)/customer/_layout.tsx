import { Stack } from 'expo-router';
import { useColorScheme } from 'react-native';

import { getStyle, getHeaderTintColor } from '@/constants/styles';

export default function CustomerLayout() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  return (
    <Stack
      screenOptions={{
        headerStyle: styles.headerStyle,
        headerTintColor: getHeaderTintColor(scheme),
      }}>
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

