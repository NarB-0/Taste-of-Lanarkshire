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
      <View style={[profileStyles.bubble, styles.alternate]}>
        <Text style={styles.text}>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Cras lectus nulla, sodales ultricies eleifend eu, ornare eget arcu. Curabitur rutrum libero ut lobortis tempor. Suspendisse elit mi, suscipit sit amet tellus non, vehicula tincidunt leo. Cras auctor sodales consectetur. Aliquam vel ligula commodo, commodo purus in, vulputate enim. Nam ipsum urna, venenatis vel vulputate ut, tincidunt quis arcu. Etiam eget aliquam dolor. Sed porta, metus at molestie feugiat, purus tellus rutrum nisi, a faucibus sem sapien at leo.</Text>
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
