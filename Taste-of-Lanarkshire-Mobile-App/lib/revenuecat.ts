import Purchases, { LOG_LEVEL } from 'react-native-purchases';
import { Platform } from 'react-native';

export function configureRevenueCat(userId?: string) {
  // use error logs for production
  if (__DEV__) {
    Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  } else {
    Purchases.setLogLevel(LOG_LEVEL.ERROR);
  }
  // TODO:)
  // fill the apple and google keys from google play console and app store connect
  const REVENUECAT_API_KEY = __DEV__
    ? 'test_HelyJveJOaXGoLpjDNHLePcYLSr'
    : Platform.OS === 'ios'
      ? 'appl_XXXXXXXXXXXX'
      : 'goog_XXXXXXXXXXXX';

  Purchases.configure({
    apiKey: REVENUECAT_API_KEY,
    appUserID: userId ?? null,
  });
}