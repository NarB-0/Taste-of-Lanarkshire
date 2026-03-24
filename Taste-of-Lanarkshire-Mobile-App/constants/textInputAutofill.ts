import { Platform, TextInputProps } from 'react-native';

/**
 * iOS often tints TextInputs yellow when it classifies them for Password / Contacts
 * autofill. Spread these props on fields that are not system credential or contact fields.
 */
export const textInputNoSystemAutofill: Partial<TextInputProps> =
  Platform.OS === 'ios'
    ? { textContentType: 'none', autoComplete: 'off' }
    : Platform.OS === 'android'
      ? { autoComplete: 'off', importantForAutofill: 'no' }
      : { autoComplete: 'off' };

/** Sign-in email — keeps reasonable Keychain behaviour without wrong-field hints. */
export const textInputEmailFieldProps: Partial<TextInputProps> =
  Platform.OS === 'ios'
    ? { textContentType: 'emailAddress', autoComplete: 'email' }
    : { autoComplete: 'email' };

export const textInputLoginPasswordProps: Partial<TextInputProps> =
  Platform.OS === 'ios'
    ? { textContentType: 'password', autoComplete: 'password' }
    : { autoComplete: 'password' };

/** New account password + confirm (iOS strong-password flow). */
export const textInputNewPasswordProps: Partial<TextInputProps> =
  Platform.OS === 'ios'
    ? { textContentType: 'newPassword', autoComplete: 'password-new' }
    : { autoComplete: 'password-new' };
