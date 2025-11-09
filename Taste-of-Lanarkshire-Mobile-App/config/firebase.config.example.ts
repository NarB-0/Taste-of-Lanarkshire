/**
 * Firebase Configuration Example
 * 
 * Copy this file to firebase.config.ts and fill in your actual Firebase values.
 * 
 * To get your Firebase config:
 * 1. Go to Firebase Console: https://console.firebase.google.com/
 * 2. Select your project (or create a new one)
 * 3. Go to Project Settings (gear icon) > General tab
 * 4. Scroll down to "Your apps" section
 * 5. Click on the Web app (</>) icon or add a new web app
 * 6. Copy the config values from the firebaseConfig object
 */

export const firebaseConfig = {
  apiKey: "your-api-key-here",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "your-sender-id",
  appId: "your-app-id"
};

// Emulator settings (for local development)
export const firebaseEmulatorConfig = {
  useEmulator: false, // Set to true when using Firebase Emulator
  host: "localhost",
  authPort: 9099,
  firestorePort: 8080,
};

