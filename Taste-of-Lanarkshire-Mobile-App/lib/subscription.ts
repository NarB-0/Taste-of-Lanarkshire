import Purchases from 'react-native-purchases';

export async function getCustomerInfo() {
  return await Purchases.getCustomerInfo();
}

export async function hasProAccess(): Promise<boolean> {
  const info = await getCustomerInfo();
  // NOTE: Make sure same id for google and apple
  // taste_of_lanarkshire_pro is the entitlement id in RevenueCat
  return Boolean(info.entitlements.active?.['Taste of Lanarkshire Pro']);
}