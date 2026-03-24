# RevenueCat Setup Guide — Taste of Lanarkshire

## Overview

Business subscriptions are managed through **RevenueCat**, which sits on top of Apple's in-app purchase system (StoreKit) and Google's billing library. RevenueCat handles purchase verification, renewal tracking, and entitlement checks so the app doesn't need to talk to Apple/Google directly.

The app sells one product: an **annual subscription at £50/year**.

---

## Key Concepts

| Term | What it means in this app |
|---|---|
| **Product** | The £50/year subscription created in App Store Connect / Google Play |
| **Offering** | The set of products shown on the subscription screen — currently one offering with one annual package |
| **Package type** | `ANNUAL` — the app specifically looks for `packageType === 'ANNUAL'` |
| **Entitlement** | `"Taste of Lanarkshire Pro"` — this string is checked throughout the app to determine if a business has access |

> ⚠️ The entitlement name `"Taste of Lanarkshire Pro"` is hardcoded in multiple files. If you rename it in the RevenueCat dashboard, you must update every reference in the codebase. Search for `"Taste of Lanarkshire Pro"` to find all occurrences.

---

## Step 1: Create the Subscription Product

### iOS (App Store Connect)
1. Go to [App Store Connect](https://appstoreconnect.apple.com) → your app → Monetisation → Subscriptions
2. Create a **Subscription Group** (e.g. "Business Subscription")
3. Create a new **Auto-Renewable Subscription**:
   - Reference Name: `Business Annual`
   - Product ID: e.g. `com.tasteoflanarkshire.app.business.annual`
   - Duration: 1 year
   - Price: £50.00 (GBP tier)
4. Add a localisation (English UK): display name and description

### Android (Google Play Console)
1. Go to [Google Play Console](https://play.google.com/console) → your app → Monetise → Subscriptions
2. Create a new subscription:
   - Product ID: e.g. `com.tasteoflanarkshire.app.business.annual` (must match iOS if you want RevenueCat to link them)
   - Billing period: Yearly
   - Price: £50.00

---

## Step 2: Configure RevenueCat Dashboard

1. Sign in at [app.revenuecat.com](https://app.revenuecat.com)
2. Create a new project (or use the existing one)

### Link the app stores
- Under **Apps**, add your iOS app (App Store, using your bundle identifier) and your Android app (Google Play, using your package name)
- Add the App Store shared secret (found in App Store Connect → Monetisation → App-Specific Shared Secret)
- Add the Google Play service credentials (a JSON file from Google Play Console → Setup → API access)

### Create the entitlement
1. Go to **Entitlements** → Create new
2. Name it exactly: `Taste of Lanarkshire Pro`
3. Attach the iOS and Android products you created in Step 1

### Create the offering
1. Go to **Offerings** → Create new offering
2. Make it the **current** offering
3. Add a package:
   - Package type: **Annual**
   - Attach the iOS product and Android product

---

## Step 3: Add SDK Keys to the App

In the RevenueCat dashboard, go to your project → **API Keys**.

You need:
- **iOS public SDK key** (starts with `appl_...`)
- **Android public SDK key** (starts with `goog_...`)

These go into the app initialisation. Find where `Purchases.configure()` is called (check `AuthContext.tsx` or the root layout) and make sure the correct key is passed for each platform:

```typescript
import Purchases from 'react-native-purchases';
import { Platform } from 'react-native';

const revenueCatKey = Platform.OS === 'ios'
  ? 'appl_YOUR_IOS_KEY'
  : 'goog_YOUR_ANDROID_KEY';

Purchases.configure({ apiKey: revenueCatKey });
```

Store these keys as EAS secrets — see `SECRETS_AND_KEYS.md`.

---

## How the App Uses RevenueCat

### Subscription screen (`subscription.tsx`)
1. Calls `Purchases.getOfferings()` to fetch the current offering
2. Finds the package with `packageType === 'ANNUAL'`
3. Calls `Purchases.purchasePackage(yearlyPackage)` when user taps "Continue"
4. On success, checks `customerInfo.entitlements.active['Taste of Lanarkshire Pro']`
5. Writes to Firestore: creates/updates the business document with `subscriptionActive: true`, creates a record in `/subscriptions`, sets `subscriptionExpiry`
6. Redirects to `/` (which then routes to the setup flow)

### Business tab layout (`/(business)/_layout.tsx`)
On every mount, calls `Purchases.getCustomerInfo()` and checks the entitlement. If inactive, redirects to the subscription screen. This means if a subscription lapses, the business owner is redirected on their next app open.

### Finances screen (`finances.tsx`)
Displays the subscription status, renewal date, and a "Manage or Cancel Subscription" button. Cancellation redirects the user to the App Store / Google Play subscription management page (RevenueCat cannot cancel subscriptions directly).

### Restore Purchases (`subscription.tsx`)
Calls `Purchases.restorePurchases()` for users who have reinstalled the app or switched devices.

---

## Testing Subscriptions

### iOS (Sandbox)
- Use a **Sandbox Apple ID** (created in App Store Connect → Users and Access → Sandbox Testers)
- Sandbox subscriptions renew every few minutes instead of annually
- Test on a **real device** — RevenueCat does not work properly in the iOS simulator

### Android (Test Purchases)
- Use a **test account** added as a tester in Google Play Console → Internal Testing
- License testing can be configured in Google Play Console → Monetise → Monetisation setup

### RevenueCat debug mode
Add this before `Purchases.configure()` during development:
```typescript
Purchases.setLogLevel(LOG_LEVEL.DEBUG);
```
This logs all RevenueCat activity to the console, which is very useful for diagnosing purchase flow issues.

---

## Troubleshooting

### "Product unavailable" on the subscription screen
- The product has not been approved in App Store Connect / Google Play yet
- The offering is not set as "current" in the RevenueCat dashboard
- The SDK key in the app does not match the project in RevenueCat

### Entitlement not active after purchase
- Check the product is correctly attached to the `Taste of Lanarkshire Pro` entitlement in RevenueCat
- Check the App Store shared secret / Google Play credentials are correctly added to RevenueCat

### "Restore Purchases" not finding subscription
- The user must be signed in with the same Apple ID / Google account that made the original purchase
- The purchase must be on the same RevenueCat project

---

## Useful Links
- [RevenueCat Documentation](https://docs.revenuecat.com)
- [RevenueCat React Native SDK](https://docs.revenuecat.com/docs/reactnative)
- [App Store Connect](https://appstoreconnect.apple.com)
- [Google Play Console](https://play.google.com/console)
