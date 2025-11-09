import { View, Text, Button, useColorScheme } from "react-native";
import { router } from "expo-router";

import { getStyle } from '@/constants/styles';

export default function BusinessRegister() {
  const styles = getStyle(useColorScheme());
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Business Register</Text>
      <Button style={styles.button} title="Go to Login" onPress={() => router.replace("/business/business_login")} />
      <Button style={styles.button} title="Continue to Setup" onPress={() => router.replace("/business/setup/step1")} />
    </View>
  );
}
