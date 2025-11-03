import { View, Text, Button } from "react-native";
import { router } from "expo-router";
import { styles } from '@/constants/styles';

export default function CustomerRegister() {
  return (
    <View style={styles.container}>
      <Text style={styles.text} >Customer Register</Text>
      <Button title="Go to Login" onPress={() => router.replace("/(auth)/customer/login")} />
      <Button title="Continue to App" onPress={() => router.replace("/(tabs)/home")} />
    </View>
  );
}