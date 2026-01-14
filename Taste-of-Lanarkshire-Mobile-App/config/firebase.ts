/**
 * Firebase Initialization
 * 
 * This file initializes Firebase and exports the auth instance.
 * It handles both regular Firebase and Firebase Emulator setup.
 */

import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { initializeAuth, getAuth, Auth, connectAuthEmulator, getReactNativePersistence } from 'firebase/auth';
import { getFirestore, Firestore, connectFirestoreEmulator } from 'firebase/firestore';
import { firebaseConfig, firebaseEmulatorConfig } from './firebase.config';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

// Initialize Firebase App
let app: FirebaseApp;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
  const auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage),
  });
} else {
  app = getApps()[0];
}

// Initialize Auth
export const auth: Auth = getAuth(app);

// Initialize Firestore
export const db: Firestore = getFirestore(app);

// Connect to Emulators if enabled
// Note: In production builds, __DEV__ will be false
const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

if (firebaseEmulatorConfig.useEmulator && isDev) {
  // Only connect to emulators in development mode
  try {
    const authUrl = `http://${firebaseEmulatorConfig.host}:${firebaseEmulatorConfig.authPort}`;
    
    // Connect Auth Emulator (only if not already connected)
    // @ts-ignore - accessing internal Firebase properties  
    if (!auth._delegate._config?.emulator) {
      connectAuthEmulator(auth, authUrl, { disableWarnings: true });
    }
    
    // Connect Firestore Emulator (only if not already connected)
    // @ts-ignore - accessing internal Firebase properties
    if (!db._delegate._settings?.host?.includes('localhost')) {
      connectFirestoreEmulator(db, firebaseEmulatorConfig.host, firebaseEmulatorConfig.firestorePort);
    }
    
    console.log('Firebase Emulators connected');
  } catch (error) {
    console.warn('Firebase Emulator connection failed:', error);
  }
}

export default app;

