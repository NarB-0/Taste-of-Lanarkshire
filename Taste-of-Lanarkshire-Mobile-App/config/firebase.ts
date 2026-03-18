/**
 * Firebase Initialization
 * 
 * This file initializes Firebase and exports the auth instance.
 * It handles both regular Firebase and Firebase Emulator setup.
 */

import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  Auth,
  initializeAuth,
  getAuth,
  getReactNativePersistence,
  connectAuthEmulator,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getFirestore,
  Firestore,
  connectFirestoreEmulator,
} from 'firebase/firestore';
import { firebaseConfig, firebaseEmulatorConfig } from './firebase.config';

// ---------------------------
// Initialize Firebase App
// ---------------------------

let app: FirebaseApp;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

// ---------------------------
// Initialize Auth (Expo-safe)
// ---------------------------

let authInstance: Auth;

try {
  // Proper React Native auth initialization
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (e) {
  // Fallback for hot reload / already initialized
  authInstance = getAuth(app);
}

export const auth = authInstance;

// ---------------------------
// Initialize Firestore
// ---------------------------
export const db: Firestore = getFirestore(app);

// ---------------------------
// Connect to Emulators (Dev only)
// ---------------------------

const isDev =
  typeof __DEV__ !== 'undefined'
    ? __DEV__
    : process.env.NODE_ENV !== 'production';

if (firebaseEmulatorConfig.useEmulator && isDev) {
  try {
    const authUrl = `http://${firebaseEmulatorConfig.host}:${firebaseEmulatorConfig.authPort}`;

    if (!auth.emulatorConfig) {
      connectAuthEmulator(auth, authUrl, { disableWarnings: true });
    }

    try {
      connectFirestoreEmulator(
        db,
        firebaseEmulatorConfig.host,
        firebaseEmulatorConfig.firestorePort
      );
    } catch {
      // Already connected
    }

    console.log('Firebase Emulators connected');
  } catch (error) {
    console.warn('Firebase Emulator connection failed:', error);
  }
}

export default app;