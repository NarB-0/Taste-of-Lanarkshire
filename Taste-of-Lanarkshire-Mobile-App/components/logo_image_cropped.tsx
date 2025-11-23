import { Image, useColorScheme } from 'react-native';
import { getStyle } from '@/constants/styles';
// placeholder for linting

export const LogoImageCropped = (parameters) => {

  const scheme = useColorScheme() ?? 'dark'
  const styles = getStyle(scheme);

  const logo = scheme === 'dark'
    ? require('@/assets/images/logo_white_cropped.png')
    : require('@/assets/images/logo_black_cropped.png');

  return <Image
      source={logo}
      style={parameters.style}
    />
};