import { Stack, useSegments } from "expo-router";
import ProgressDots from "@/components/ProgressDots";
import { useColorScheme } from 'react-native';
import { getStyle, getHeaderTintColor } from '@/constants/styles';

export default function SetupLayout() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);

  return (
    <Stack screenOptions={{
      headerStyle: styles.headerStyle,
      headerTintColor: getHeaderTintColor(scheme),
    }}>

      <Stack.Screen name="step1"
        options={{
          headerTitle: () => <ProgressDots currentStep={1} />,
          headerTitleAlign: 'center',
        }} />

      <Stack.Screen name="step2"
        options={{
          headerTitle: () => <ProgressDots currentStep={2} />,
          headerTitleAlign: 'center',
        }} />

      <Stack.Screen name="step3"
        options={{
          headerTitle: () => <ProgressDots currentStep={3} />,
          headerTitleAlign: 'center',
        }} />

      <Stack.Screen name="subscription"
        options={{
          headerTitle: () => "",
          headerTitleAlign: 'center',
        }} />

    </Stack>
  );
}