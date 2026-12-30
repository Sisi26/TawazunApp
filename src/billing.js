// The only file that talks to the stores (App Store IAP / Google Play Billing, via RevenueCat).
// It never grants access by itself: after a purchase the server re-checks with RevenueCat.
import { Capacitor } from '@capacitor/core';
import { Purchases } from '@revenuecat/purchases-capacitor';
import { CONFIG } from './config.js';

const key = () => (Capacitor.getPlatform() === 'ios' ? CONFIG.REVENUECAT_IOS_KEY : CONFIG.REVENUECAT_ANDROID_KEY);
export const billingAvailable = () => Capacitor.isNativePlatform() && !!key();

let configured = false;
let currentUser = null;

export async function setBillingUser(userId) {
  if (!billingAvailable() || userId === currentUser) return;
  if (userId) {
    if (!configured) { await Purchases.configure({ apiKey: key(), appUserID: userId }); configured = true; }
    else await Purchases.logIn({ appUserID: userId });
  } else if (configured) {
    await Purchases.logOut();
  }
  currentUser = userId;
}

export async function getPackages() {
  if (!billingAvailable() || !configured) return {};
  const { current } = await Purchases.getOfferings();
  return { monthly: current?.monthly ?? null, annual: current?.annual ?? null };
}

export async function buy(pkg) {
  try {
    await Purchases.purchasePackage({ aPackage: pkg });
    return true;
  } catch (e) {
    if (e?.userCancelled || e?.code === '1') return false;
    throw e;
  }
}

export async function restore() {
  const { customerInfo } = await Purchases.restorePurchases();
  return !!customerInfo.entitlements.active[CONFIG.ENTITLEMENT_ID];
}

export async function managementUrl() {
  const fallback = Capacitor.getPlatform() === 'ios'
    ? 'https://apps.apple.com/account/subscriptions'
    : 'https://play.google.com/store/account/subscriptions';
  if (!configured) return fallback;
  const { customerInfo } = await Purchases.getCustomerInfo();
  return customerInfo.managementURL || fallback;
}
