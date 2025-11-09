import { View, Text, Button, useColorScheme } from "react-native";
import { router } from "expo-router";

import { getStyle } from '@/constants/styles';

export default function CustomerRegister() {
  const styles = getStyle(useColorScheme());
  return (
    <View style={styles.container}>
      <Text style={styles.text} >Customer Register</Text>
      <Button style={styles.button} title="Go to Login" onPress={() => router.replace("/(auth)/customer/login")} />
      <Button style={styles.button} title="Continue to App" onPress={() => router.replace("/(tabs)/home")} />
    </View>
  );
}
