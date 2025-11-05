import { View, Text, Button } from "react-native";
import { router } from "expo-router";
import { styles } from '@/constants/styles';

export default function BusinessSubscription() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Business Subscription</Text>
      <Button title="Subscribe & Continue" onPress={() => router.replace("/(business)/business_home")} />
    </View>
  );
}