import { View, Text, Button, useColorScheme } from "react-native";
import { router } from "expo-router";
import { getStyle } from '@/constants/styles';

import { useForm, Controller } from 'react-hook-form';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';


const step1Schema = yup.object().shape({
  name: yup.string()
    .required('Business name is required'),
  category: yup.string()
    .required('Business Category is required'),
  foodType: yup.string()
    .required('Food Type is required'),
  description: yup.string()
  .required('Short description required')
});

export default function SetupStep1() {
  const styles = getStyle(useColorScheme());
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Business Setup - Step 1</Text>
      <Button style={styles.button} title="Next" onPress={() => router.push("/business/setup/step2")} />
    </View>
  );
}
