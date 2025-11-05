import { View, Text, Button } from "react-native";
import { router } from "expo-router";
import { styles } from '@/constants/styles';

export default function SetupStep1() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Business Setup - Step 1</Text>
      <Button title="Next" onPress={() => router.push("/business/setup/step2")} />
    </View>
  );
}