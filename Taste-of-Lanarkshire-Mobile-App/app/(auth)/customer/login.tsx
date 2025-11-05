import { Link, router } from 'expo-router';
import { Button, StyleSheet, Text, View } from 'react-native';

import { styles } from '@/constants/styles';

export default function CustomerLogin() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Customer Login</Text>
      <Button title="Go to Register" onPress={() => router.replace("/(auth)/customer/register")} />
      <Button title="Continue to App" onPress={() => router.replace("/(tabs)/home")} />
    </View>
  );
}
