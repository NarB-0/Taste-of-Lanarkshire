import { View, Text, Button } from "react-native";
import { router } from "expo-router";
import { styles } from '@/constants/styles';

export default function BusinessRegister() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Business Register</Text>
      <Button title="Go to Login" onPress={() => router.replace("/business/business_login")} />
      <Button title="Continue to Setup" onPress={() => router.replace("/business/setup/step1")} />
    </View>
  );
}