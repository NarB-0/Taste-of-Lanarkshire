import { Stack } from 'expo-router';
import { AuthProvider } from '@/contexts/AuthContext';
import { Image, useColorScheme } from 'react-native';
import { getStyle, getHeaderTintColor } from '@/constants/styles';
import { HeaderCropped } from '@/components/headerCropped';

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
      <Stack screenOptions={{
          headerStyle: styles.headerStyle,
          headerTintColor: getHeaderTintColor(scheme),
          headerTitle: () => (
              <HeaderCropped/>
            ),
            headerTitleAlign: 'center',
            headerBackVisible: false,
            animation: "none",
            presentation: "transparentModal"
        }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)"
          options={{
            headerShown: false,
        }}/>
        <Stack.Screen name="(business)"
          options={{headerShown: false}}/>
        
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        
        <Stack.Screen name="support" />
      </Stack>
      
    </AuthProvider>
  );
}
