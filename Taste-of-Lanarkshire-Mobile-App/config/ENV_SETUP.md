# Firebase Setup Guide

## 1. Provide Firebase Credentials Locally

1. Copy the example config:  
   `cp config/firebase.config.example.ts config/firebase.config.ts`
2. Fill in the values in `firebase.config.ts` with your project credentials (see “Getting Your Firebase Config” below).
3. **Never commit** `firebase.config.ts`. The file is ignored by git so everyone keeps their own version.

> Tip: if you need different environments (dev/staging/prod), keep separate copies locally or load them with Expo Secrets.

## 2. Firestore Emulator (optional)

- In your local `firebase.config.ts`, toggle `firebaseEmulatorConfig.useEmulator` to `true` and adjust the host/port values if you use the Firebase Emulator Suite.

## 3. Getting Your Firebase Config

1. Go to [Firebase Console](https://console.firebase.google.com/).
2. Select your project (or create a new one).
3. Click the gear icon ⚙️ → Project Settings.
4. Scroll to “Your apps”.
5. Click the Web app icon `</>` or add a new web app.
6. Copy the values from the `firebaseConfig` object into your local `firebase.config.ts`.

## 4. Firestore User Documents

- Each successful signup writes to `users/{uid}` with:
  - `email`
  - `role` (`"customer"` or `"business"`)
  - `createdAt`
- Ensure your Firestore security rules allow authenticated users to create/read/update only their own document.

## 5. Security Checklist

- Real Firebase keys should never live in `app.json` or other tracked files.
- Rotate any previously exposed keys and store new ones in `firebase.config.ts`, `.env`, or Expo project secrets.
- Share these steps in merge requests so teammates can configure their environment quickly.
