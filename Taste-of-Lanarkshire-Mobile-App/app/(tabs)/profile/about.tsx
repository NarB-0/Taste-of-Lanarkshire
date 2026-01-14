/**
 * Customer Profile Screen
 * 
 * Shows user profile information and allows logout.
 */

import { StyleSheet, Text, useColorScheme, View, TouchableOpacity, Alert } from 'react-native';
import { getStyle } from '@/constants/styles';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function ProfileScreen() {
  const styles = getStyle(useColorScheme());

  return (
    <View style={styles.container}>
      <Ionicons name="chevron-back" size={35} color="white" onPress={() => {router.back();}} />
      <View style={[profileStyles.bubble, styles.alternate]}>
        <Text style={styles.text}>About App</Text>
      </View>
    </View>
  );
}

const profileStyles = StyleSheet.create({
  userInfo: {
    marginTop: 30,
    padding: 20,
    borderRadius: 8,
    width: '90%',
  },
  bubble: {
    marginTop: 30,
    padding: 20,
    borderRadius: 8,
    width: '90%',
    alignSelf: 'center',
  },
});
