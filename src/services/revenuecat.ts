import { devError, devWarn } from '../lib/log';
import Purchases, { PurchasesPackage, CustomerInfo, LOG_LEVEL } from 'react-native-purchases';
import { Platform } from 'react-native';
import { BETA_PAYMENTS_ENABLED } from '../constants/features';

// Keys should be in .env: EXPO_PUBLIC_RC_IOS, EXPO_PUBLIC_RC_ANDROID
const API_KEY_IOS = process.env.EXPO_PUBLIC_RC_IOS || '';
const API_KEY_ANDROID = process.env.EXPO_PUBLIC_RC_ANDROID || '';

// The entitlement ID from RevenueCat dashboard
export const ENTITLEMENT_ID = 'Soul Kindred Premium';

type EntitlementStatus = 'active' | 'inactive';

// Initialize the SDK
export const initRevenueCat = async () => {
  if (!BETA_PAYMENTS_ENABLED) return;
  try {
    if (Platform.OS === 'ios' && API_KEY_IOS) {
      await Purchases.configure({ apiKey: API_KEY_IOS });
    } else if (Platform.OS === 'android' && API_KEY_ANDROID) {
      await Purchases.configure({ apiKey: API_KEY_ANDROID });
    } else {
      devWarn('RevenueCat API keys not found via initRevenueCat.');
      return;
    }

    // Set log level for debugging
    await Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  } catch (error: any) {
    if (error.message?.includes("Invalid API key") || error.message?.includes("native store is not available")) {
      devWarn("RevenueCat Initialization Skipped: Running in Expo Go without Test Store key.");
      // App continues in "Free" mode gracefully
    } else {
      devError("RevenueCat init error");
    }
  }
};

export type Offering = {
  id: string;
  title: string;
  description: string;
};

export const fetchOfferings = async (): Promise<Offering[]> => {
  if (!BETA_PAYMENTS_ENABLED) return [];
  try {
    const offerings = await Purchases.getOfferings();
    const packages = offerings.current?.availablePackages ?? [];
    return packages.map((pack) => ({
      id: pack.identifier,
      title: pack.product.title,
      description: pack.product.description,
    }));
  } catch (e) {
    devError('Error fetching offerings');
  }
  return [];
};

export const fetchEntitlement = async (): Promise<EntitlementStatus> => {
  const info = await getCustomerInfo();
  return isPremium(info) ? 'active' : 'inactive';
};

export const getCustomerInfo = async (): Promise<CustomerInfo | null> => {
  if (!BETA_PAYMENTS_ENABLED) return null;
  try {
    return await Purchases.getCustomerInfo();
  } catch (e) {
    devError('Error getting customer info');
    return null;
  }
};

export const purchasePackage = async (pack: PurchasesPackage): Promise<boolean> => {
  if (!BETA_PAYMENTS_ENABLED) return false;
  try {
    const { customerInfo } = await Purchases.purchasePackage(pack);
    return isPremium(customerInfo);
  } catch (e: any) {
    if (!e.userCancelled) {
      devError('Error purchasing package');
    }
    return false;
  }
};

export const restorePurchases = async (): Promise<boolean> => {
  if (!BETA_PAYMENTS_ENABLED) return false;
  try {
    const customerInfo = await Purchases.restorePurchases();
    return isPremium(customerInfo);
  } catch (e) {
    devError('Error restoring purchases');
    return false;
  }
};

// Helper status check
export const isPremium = (info: CustomerInfo | null): boolean => {
  if (!info) return false;
  const entitlement = info.entitlements.active[ENTITLEMENT_ID];
  return !!entitlement; // true if active
};

export type { PurchasesPackage, CustomerInfo, EntitlementStatus };
