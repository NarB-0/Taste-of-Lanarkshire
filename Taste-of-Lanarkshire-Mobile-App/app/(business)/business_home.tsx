import { StyleSheet, Text, View, useColorScheme } from 'react-native';

import { getStyle } from '@/constants/styles';

export default function TabTwoScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyle(colorScheme);
  return (
    <View style={styles.container}>
    <Text style={styles.text}>Home</Text>
    </View>
  );
}
