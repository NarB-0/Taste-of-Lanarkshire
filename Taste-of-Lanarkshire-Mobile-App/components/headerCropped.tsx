import { useColorScheme, View } from 'react-native';
import { getStyle } from '@/constants/styles';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LogoImageCropped } from '@/components/logo_image_cropped';
import { router } from 'expo-router';

//This header uses a second ionicon of the same size as the left chevron in order to centre the logo image

export const HeaderCropped = (parameters) => {

  const scheme = useColorScheme() ?? 'dark'
  const styles = getStyle(scheme);

  const iconSize = 30

  return <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
            <Ionicons name="chevron-back" size={iconSize} style={{alignSelf: 'center'}} color="white" onPress={() => {router.back();}} />
            <LogoImageCropped style={{ width: 275, height: 20, resizeMode: 'contain', marginBottom: 7.5, marginHorizontal: 5, alignSelf: 'center'}}/>
            <Ionicons name="chevron-forward" size={iconSize} style={{opacity: 0}}/>
          </View>
};