import { View, Text, Button, useColorScheme } from "react-native";
import { router } from "expo-router";
import { getStyle } from '@/constants/styles';

export default function SetupStep3() {
  const styles = getStyle(useColorScheme());
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Business Setup - Step 3</Text>
      <Button style={styles.button} title="Go to Subscription" onPress={() => router.push("/business/setup/subscription")} />
    </View>
  );
}
