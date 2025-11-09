import { StyleSheet, Text, View, useColorScheme } from 'react-native';

import { getStyle } from '@/constants/styles';

export default function TabTwoScreen() {
  const styles = getStyle(useColorScheme());
  return (
    <View style={styles.container}>
    <Text style={styles.text}>Analytics</Text>
    </View>
  );
}
