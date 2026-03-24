# Publishing Guide — Taste of Lanarkshire
*To be completed before app store submission*

## Overview

The app is built with Expo (managed workflow) and published using **EAS Build** (Expo Application Services). You will need accounts on:
- [Expo](https://expo.dev) — for EAS builds
- [Apple Developer Program](https://developer.apple.com) — £99/year, required for iOS App Store
- [Google Play Console](https://play.google.com/console) — ~$25 one-time fee, required for Android

---

## One-Time Setup

### 1. Install EAS CLI
```bash
npm install -g eas-cli
eas login
```

### 2. Configure EAS in the project
```bash
eas build:configure
```
This creates `eas.json` if it doesn't exist. Check that the `production` profile has the correct settings for both iOS and Android.

### 3. Set Production Secrets
All sensitive credentials must be added as EAS environment secrets, **not** committed to git. See `SECRETS_AND_KEYS.md` for the full list of what needs to be set.

```bash
eas secret:create --scope project --name FIREBASE_API_KEY --value "your-value"
# repeat for all required secrets
```

### 4. Update `app.config.js` / `app.json`
Make sure the following are correct before building:
- `name` — the display name on the home screen
- `slug` — your Expo project slug
- `version` — increment this for every release
- `ios.bundleIdentifier` — e.g. `com.tasteoflanarkshire.app` (must match App Store Connect)
- `android.package` — e.g. `com.tasteoflanarkshire.app` (must match Google Play Console)
- `ios.buildNumber` — increment for every iOS submission
- `android.versionCode` — increment (integer) for every Android submission

---

## Building for Production

### iOS
```bash
eas build --platform ios --profile production
```
This produces an `.ipa` file. You then submit it to App Store Connect:
```bash
eas submit --platform ios
```
Or download the `.ipa` and upload manually via Xcode / Transporter.

### Android
```bash
eas build --platform android --profile production
```
This produces an `.aab` (Android App Bundle). Submit to Google Play:
```bash
eas submit --platform android
```
Or upload manually in the Google Play Console.

### Both Platforms at Once
```bash
eas build --platform all --profile production
```

---

## App Store (iOS) Submission Checklist

Before submitting to Apple:

- [ ] Apple Developer account is active
- [ ] App ID created in Apple Developer Portal with the correct bundle identifier
- [ ] Distribution certificate and provisioning profile configured (EAS handles this automatically if you let it)
- [ ] App record created in App Store Connect
- [ ] App icon provided at all required sizes (configure in `app.json` → `icon`)
- [ ] Splash screen configured (`app.json` → `splash`)
- [ ] Privacy policy URL ready (required — use `https://tasteoflanarkshire.com/privacy`)
- [ ] App description, keywords, screenshots prepared in App Store Connect
- [ ] Age rating filled in (likely 4+)
- [ ] In-app purchase (annual subscription) set up in App Store Connect and linked to RevenueCat — see `REVENUECAT_SETUP.md`
- [ ] `ios.buildNumber` incremented in `app.json`

Apple review typically takes 1–3 days.

---

## Google Play (Android) Submission Checklist

Before submitting to Google Play:

- [ ] Google Play Developer account is active
- [ ] App created in Google Play Console with correct package name
- [ ] App icon and feature graphic prepared
- [ ] Privacy policy URL added
- [ ] Content rating questionnaire completed
- [ ] In-app purchase (annual subscription) set up in Google Play Console and linked to RevenueCat — see `REVENUECAT_SETUP.md`
- [ ] `android.versionCode` incremented in `app.json`
- [ ] Target API level meets Google's current requirements (check Google Play Console for current minimum)

Google Play review typically takes a few hours to a few days for the first submission.

---

## Over-the-Air (OTA) Updates

For JavaScript-only changes (no native code changes), you can push updates without going through app store review using EAS Update:

```bash
eas update --branch production --message "Fix bug in list screen"
```

This will be received by users the next time they open the app.

> ⚠️ OTA updates only work for JS/TS changes. Any change to native modules, `app.json`, or `package.json` native dependencies requires a full new build.

---

## Versioning Convention

- `version` in `app.json` — follows semantic versioning, e.g. `1.0.0`, `1.1.0`, `1.1.1`
- `ios.buildNumber` — increment as a string integer for every TestFlight / App Store upload, e.g. `"1"`, `"2"`, `"3"`
- `android.versionCode` — increment as an integer for every Play Store upload, e.g. `1`, `2`, `3`

---

## Testing Before Release

### TestFlight (iOS)
```bash
eas build --platform ios --profile preview
eas submit --platform ios  # submits to TestFlight
```
Add testers in App Store Connect → TestFlight.

### Google Play Internal Testing
```bash
eas build --platform android --profile preview
eas submit --platform android  # submits to internal testing track
```
Add testers in Google Play Console → Internal Testing.

---

## Useful Links
- [EAS Build Documentation](https://docs.expo.dev/build/introduction/)
- [EAS Submit Documentation](https://docs.expo.dev/submit/introduction/)
- [Apple App Store Connect](https://appstoreconnect.apple.com)
- [Google Play Console](https://play.google.com/console)
- [Expo Application Services Dashboard](https://expo.dev)
