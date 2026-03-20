/**
 * Firebase Initialization
 *
 * Initializes Firebase App, Auth, Firestore, and Functions.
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
import {
  getFunctions,
  connectFunctionsEmulator,
  Functions,
} from 'firebase/functions';
import { firebaseConfig, firebaseEmulatorConfig } from './firebase.config';

let app: FirebaseApp;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

let authInstance: Auth;

try {
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  authInstance = getAuth(app);
}

export const auth = authInstance;
export const db: Firestore = getFirestore(app);
export const functions: Functions = getFunctions(app);

const isDev =
  typeof __DEV__ !== 'undefined'
    ? __DEV__
    : process.env.NODE_ENV !== 'production';

if (firebaseEmulatorConfig.enabled && isDev) {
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
      // already connected
    }

    try {
      connectFunctionsEmulator(
        functions,
        firebaseEmulatorConfig.host,
        firebaseEmulatorConfig.functionsPort
      );
    } catch {
      // already connected
    }

    console.log('Firebase emulators connected');
  } catch (error) {
    console.warn('Firebase emulator connection failed:', error);
  }
}

export default app;