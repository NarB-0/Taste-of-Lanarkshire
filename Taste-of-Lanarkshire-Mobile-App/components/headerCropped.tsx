import { View } from 'react-native';
import { LogoImageCropped } from '@/components/logo_image_cropped';

//This header uses a second ionicon of the same size as the left chevron in order to centre the logo image

export const HeaderCropped = () => {
  
  return <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
            <LogoImageCropped style={{ width: 275, height: 20, resizeMode: 'contain', marginBottom: 7.5, marginHorizontal: 5, alignSelf: 'center'}}/>
          </View>
};