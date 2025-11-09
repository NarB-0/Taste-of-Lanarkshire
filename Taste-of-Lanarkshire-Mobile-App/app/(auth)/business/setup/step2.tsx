import { View, Text, Button, useColorScheme } from "react-native";
import { router } from "expo-router";
import { getStyle } from '@/constants/styles';

export default function SetupStep2() {
  const styles = getStyle(useColorScheme());
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Business Setup - Step 2</Text>
      <Button style={styles.button} title="Next" onPress={() => router.push("/business/setup/step3")} />
    </View>
  );
}
