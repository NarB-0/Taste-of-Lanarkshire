import { View } from 'react-native';
import { LogoImageCropped } from '@/components/logo_image_cropped';

export const HeaderCropped = () => {
  
  return <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
            <LogoImageCropped style={{ width: 275, height: 20, resizeMode: 'contain', marginBottom: 7.5, marginHorizontal: 5, alignSelf: 'center'}}/>
          </View>
};