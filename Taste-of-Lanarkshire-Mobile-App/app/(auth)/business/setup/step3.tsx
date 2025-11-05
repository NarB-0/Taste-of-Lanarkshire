import { View, Text, Button } from "react-native";
import { router } from "expo-router";
import { styles } from '@/constants/styles';

export default function SetupStep3() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Business Setup - Step 3</Text>
      <Button title="Go to Subscription" onPress={() => router.push("/business/setup/subscription")} />
    </View>
  );
}