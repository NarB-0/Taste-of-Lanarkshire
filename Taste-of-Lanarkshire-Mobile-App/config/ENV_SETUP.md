# Environment Variables Setup Guide

## Option 1: Using app.json (Recommended for Expo)

1. Open `app.json` in the root directory
2. Add an `extra` section with your Firebase config:

```json
{
  "expo": {
    // ... existing config ...
    "extra": {
      "firebaseApiKey": "your-api-key",
      "firebaseAuthDomain": "your-project.firebaseapp.com",
      "firebaseProjectId": "your-project-id",
      "firebaseStorageBucket": "your-project.appspot.com",
      "firebaseMessagingSenderId": "your-sender-id",
      "firebaseAppId": "your-app-id"
    }
  }
}
```

## Option 2: Using .env file (Alternative)

1. Create a `.env` file in the root directory (copy from `.env.example`)
2. Fill in your Firebase credentials
3. The config will read from `Constants.expoConfig.extra`

## Getting Your Firebase Config

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project (or create a new one)
3. Click the gear icon ⚙️ > Project Settings
4. Scroll to "Your apps" section
5. Click the Web app icon `</>` or "Add app" > Web
6. Copy the config values from the `firebaseConfig` object

## Important Notes

- **DO NOT** commit real Firebase credentials to git
- Use Firebase Emulator for local development
- For production, use Expo Secrets or environment-specific configs

