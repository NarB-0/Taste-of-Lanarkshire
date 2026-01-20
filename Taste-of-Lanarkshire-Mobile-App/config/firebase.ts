/**
 * Firebase Initialization
 * 
 * This file initializes Firebase and exports the auth instance.
 * It handles both regular Firebase and Firebase Emulator setup.
 */

import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth, connectAuthEmulator, browserLocalPersistence, setPersistence } from 'firebase/auth';
import { getFirestore, Firestore, connectFirestoreEmulator } from 'firebase/firestore';
import { firebaseConfig, firebaseEmulatorConfig } from './firebase.config';

// Initialize Firebase App
let app: FirebaseApp;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

// Initialize Auth
export const auth: Auth = getAuth(app);

// Set persistence for Expo
setPersistence(auth, browserLocalPersistence).catch((error) => {
  console.warn('Failed to set persistence:', error);
});

// Initialize Firestore
export const db: Firestore = getFirestore(app);

// Connect to Emulators if enabled
const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

if (firebaseEmulatorConfig.useEmulator && isDev) {
  try {
    const authUrl = `http://${firebaseEmulatorConfig.host}:${firebaseEmulatorConfig.authPort}`;
    
    // Connect Auth Emulator (only if not already connected)
    if (!auth.emulatorConfig) {
      connectAuthEmulator(auth, authUrl, { disableWarnings: true });
    }
    
    // Connect Firestore Emulator (only if not already connected)
    try {
      connectFirestoreEmulator(db, firebaseEmulatorConfig.host, firebaseEmulatorConfig.firestorePort);
    } catch (error) {
      // Already connected
    }
    
    console.log('Firebase Emulators connected');
  } catch (error) {
    console.warn('Firebase Emulator connection failed:', error);
  }
}

export default app;