import { StyleSheet, useColorScheme, TouchableHighlight, View, Text } from 'react-native';
import { getStyle } from '@/constants/styles';
import Feather from '@expo/vector-icons/Feather';

//parameters = press (to be executed upon button press), icon (any expo icon, given size 24 and styles.contrast), text (text to go in button)
export const HighlightButtonIcon = (parameters) => {

  const scheme = useColorScheme() ?? 'dark'
  const styles = getStyle(scheme);

  return <TouchableHighlight
            style={[buttonStyles.highlight]}
            activeOpacity={0.6}
            underlayColor={styles.button.pressed}
            onPress={parameters.press}
          >
            <View style={buttonStyles.spaceBetween}>
              <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
                {parameters.icon}
                <Text style={[styles.text, buttonStyles.buttonText]}> {parameters.text}</Text>
              </View>
              <Feather name="chevron-right" size={24} style={[styles.contrast]} />
            </View>
          </TouchableHighlight>
};

const buttonStyles = StyleSheet.create({
  highlight: {
    padding: 16,
    borderRadius: 8,
    alignSelf: 'center',
    alignItems: 'center',
    width: '100%',
  },
  spaceBetween: {flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      width: '100%'
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});