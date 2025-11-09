import { View, Text, Button, useColorScheme } from "react-native";
import { router } from "expo-router";

import { getStyle } from '@/constants/styles';

export default function BusinessLogin() {
  const styles = getStyle(useColorScheme());
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Business Login</Text>
      <Button style={styles.button} title="Go to Register" onPress={() => router.replace("/(auth)/business/business_register")} />
      <Button style={styles.button} title="Continue to App" onPress={() => router.replace("/business_home")} />

    </View>
  );
}
