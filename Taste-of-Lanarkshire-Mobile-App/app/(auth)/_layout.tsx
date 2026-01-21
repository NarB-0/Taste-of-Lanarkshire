import { Stack } from "expo-router";
import { BusinessRegistrationProvider } from '@/contexts/BusinessRegistrationContext';


export default function AuthLayout() {
  return (
    <BusinessRegistrationProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </BusinessRegistrationProvider>
  );
}