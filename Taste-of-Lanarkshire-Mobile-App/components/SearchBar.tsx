import React, { useEffect, useRef } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, useColorScheme, Animated, ViewStyle, TextStyle } from 'react-native';
import { getStyle } from '@/constants/styles';
import { textInputNoSystemAutofill } from '@/constants/textInputAutofill';

type Props = {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  // tags managed by the parent (added by tapping a cuisine tag)
  // whether any tags exist (affects the main icon state)
  hasTags?: boolean;
  onClearAll?: () => void;
  containerStyle?: ViewStyle;
  inputWrapStyle?: ViewStyle;
  inputStyle?: TextStyle;
};

// use PNG asset for the icon instead of inline SVG

export default function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search...',
  hasTags = false,
  onClearAll,
  containerStyle,
  inputWrapStyle,
  inputStyle,
}: Props) {
  const scheme = useColorScheme() ?? 'light';
  const s = getStyle(scheme);
  const dark = scheme === 'dark';
  // extract concrete color values from the style objects created by getStyle
  const inputBg = (s.input as any)?.backgroundColor ?? '#eee';
  const inputBorder = (s.input as any)?.borderColor ?? '#ccc';
  const placeholderColor = (s.subtitle as any)?.color ?? '#6b6b6b';
  const buttonBg = (s.alternate as any)?.backgroundColor
    ?? (s.container as any)?.backgroundColor
    ?? '#e1e1e1';
  const tintColor = dark ? '#ffffff' : ((s.buttonText as any)?.color ?? '#000000');
  const inputColor = dark ? '#ffffff' : (placeholderColor ?? '#6b6b6b');
  const styles = StyleSheet.create({
    container: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 6,
    },
    inputWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: inputBg,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: inputBorder,
      overflow: 'hidden',
      height: 52,
    },
    input: {
      flex: 1,
      paddingHorizontal: 14,
      color: inputColor,
      fontSize: 16,
    },
    button: {
      backgroundColor: buttonBg,
      width: 56,
      height: 52,
      alignItems: 'center',
      justifyContent: 'center',
      borderTopRightRadius: 8,
      borderBottomRightRadius: 8,
      borderTopLeftRadius: 0,
      borderBottomLeftRadius: 0,
    },
    chipsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: 8,
      paddingRight: 6,
    },
    chip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 16,
      marginRight: 8,
      flexDirection: 'row',
      alignItems: 'center',
    },
    chipText: {
      fontSize: 14,
      marginRight: 6,
    },
    chipRemove: {
      fontSize: 12,
      fontWeight: '700',
    },
    removeButton: {
      padding: 6,
      borderRadius: 12,
      marginLeft: 4,
    },
  });
  const hasText = Boolean(value && value.length > 0);
  const hasContent = hasText || hasTags;
  // Animated opacities for a smooth cross-fade between icons
  const magOpacity = useRef(new Animated.Value(hasContent ? 0 : 1)).current;
  const closeOpacity = useRef(new Animated.Value(hasContent ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(magOpacity, {
        toValue: hasText ? 0 : 1,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(closeOpacity, {
        toValue: hasText ? 1 : 0,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start();
  }, [hasText, magOpacity, closeOpacity]);
  // tag/chip text color (parent renders chips below the bar)

  return (
    <View style={[styles.container, containerStyle]}>
      <View style={[styles.inputWrap, inputWrapStyle]}>
        <TextInput
          {...textInputNoSystemAutofill}
          value={value}
          onChangeText={onChange}
          onSubmitEditing={onSubmit}
          placeholder={placeholder}
          placeholderTextColor={placeholderColor}
          style={[styles.input, inputStyle]}
          editable={true}
          returnKeyType="search"
          underlineColorAndroid="transparent"
        />
        <TouchableOpacity
          onPress={() => {
            if (hasTags) {
              if (onClearAll) onClearAll();
              return;
            }
            if (hasText) { onChange(''); return; }
            if (onSubmit) onSubmit();
          }}
          activeOpacity={0.8}
          style={styles.button}
          accessibilityLabel={hasContent ? 'Clear search' : 'Search'}
        >
          {/* Render both icons with fixed sizes and cross-fade them using Animated */}
          <Animated.Image
            source={require('../assets/images/magnifying-glass.png')}
            style={{ width: 20, height: 20, tintColor, position: 'absolute', opacity: magOpacity }}
          />
          <Animated.Image
            source={require('../assets/images/close.png')}
            style={{ width: 16, height: 16, tintColor, opacity: closeOpacity }}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}