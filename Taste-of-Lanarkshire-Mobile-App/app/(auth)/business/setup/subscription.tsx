import { View, Text, Button, useColorScheme } from "react-native";
import { router } from "expo-router";
import { getStyle } from '@/constants/styles';

export default function BusinessSubscription() {
  const styles = getStyle(useColorScheme());
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Business Subscription</Text>
      <Button style={styles.button} title="Subscribe & Continue" onPress={() => router.replace("/(business)/business_home")} />
    </View>
  );
}
