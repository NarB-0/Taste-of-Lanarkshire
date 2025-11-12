import { Stack } from 'expo-router';
import { AuthProvider } from '@/contexts/AuthContext';
import { Image, useColorScheme } from 'react-native';
import { getStyle } from '@/constants/styles';

export default function RootLayout() {
  const scheme = useColorScheme() ?? 'light';
  const styles=getStyle(scheme);
  const logo = scheme === 'dark'
    ? require('../assets/images/logo_white_cropped.png')
    : require('../assets/images/logo_black_cropped.png');
  const logo2 = scheme === 'dark'
    ? require('../assets/images/logo_white.png')
    : require('../assets/images/logo_black.png');

  return (
    <AuthProvider>
      <Stack   screenOptions={{headerStyle: styles.headerStyle}}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)"
          options={{ headerTitle: () => (
            <Image
              source={logo}
              style={{ width: 300, height: 40, resizeMode: 'contain' }}
            />
          ),
          headerTitleAlign: 'center',
        }}/>
        <Stack.Screen name="(business)"
          options={{ headerTitle: () => (
            <Image
              source={logo}
              style={{ width: 300, height: 40, resizeMode: 'contain' }}
            />
          ),
          headerTitleAlign: 'center',
        }}/>
        
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack>
    </AuthProvider>
  );
}
