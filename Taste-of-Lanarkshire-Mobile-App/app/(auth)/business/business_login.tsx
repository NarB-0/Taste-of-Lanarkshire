import { View, Text, Button } from "react-native";
import { router } from "expo-router";
import { styles } from '@/constants/styles';

export default function BusinessLogin() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Business Login</Text>
      <Button title="Go to Register" onPress={() => router.replace("/(auth)/business/business_register")} />
      <Button title="Continue to App" onPress={() => router.replace("/business_home")} />

    </View>
  );
}