/**
 * Firebase Configuration
 * 
 * IMPORTANT: This file contains Firebase credentials.
 * DO NOT commit this file to git if it contains real values.
 * 
 * For development, you can use Firebase Emulator or development credentials.
 * For production, use environment variables or Expo Secrets.
 */

import Constants from 'expo-constants';

// Get config from Expo Constants (set in app.json/app.config.js)
// For now, we'll use placeholder values - you'll replace these with actual Firebase config
const getFirebaseConfig = () => {
  // Try to get from Constants first (if set in app.json)
  const extra = Constants.expoConfig?.extra;
  
  if (extra?.firebaseApiKey) {
    return {
      apiKey: extra.firebaseApiKey,
      authDomain: extra.firebaseAuthDomain,
      projectId: extra.firebaseProjectId,
      storageBucket: extra.firebaseStorageBucket,
      messagingSenderId: extra.firebaseMessagingSenderId,
      appId: extra.firebaseAppId,
    };
  }

  // Fallback to placeholder values (you'll replace these)
  // TODO: Replace with your actual Firebase config values
  return {
    apiKey: "placeholder-api-key",
    authDomain: "placeholder-project.firebaseapp.com",
    projectId: "placeholder-project-id",
    storageBucket: "placeholder-project.appspot.com",
    messagingSenderId: "placeholder-sender-id",
    appId: "placeholder-app-id",
  };
};

export const firebaseConfig = getFirebaseConfig();

// Emulator settings (for local development with Firebase Emulator)
export const firebaseEmulatorConfig = {
  enabled: false, // Set to true when using Firebase Emulator
  host: "localhost",
  authPort: 9099,
  firestorePort: 8080,
  functionsPort: 5001,
};

