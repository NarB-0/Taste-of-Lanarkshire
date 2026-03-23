# SH01 Main

## ToL Mobile App — development dependencies & run
This repo contains a React Native / Expo mobile app in `Taste-of-Lanarkshire-Mobile-App/`. To run it locally you'll need Node.js (an LTS release, e.g. 18 or later) and npm (or yarn).

You can run the app using the managed Expo workflow (Expo Go) or with EAS (recommended for custom native code / dev client builds). Use `npx` so a global CLI isn't required.

Start from the repo root:

```bash
# change to the mobile app folder
cd Taste-of-Lanarkshire-Mobile-App

# install dependencies
npm install

# 1) Run with Expo Go (managed workflow)
# Start the dev server and open the Expo devtools (localhost). From the devtools you can
# select "Run on Android device/emulator", "Run on iOS simulator" or scan the QR with Expo Go.
npx expo start

# In the terminal/devtools you can press the key shown to open devices; press `s` to
# switch to the Expo Go flow, then open the localhost devtools link and select which app to view.

# Alternatively, include --go as an arg to go straight to Expo Go and avoid switching with `s`
npx expo start --go

# 2) Run with EAS (development builds / dev client)
# Install EAS CLI if you don't have it:
npm install -g eas-cli

# Build a development client (example for Android):
npx eas build -p android --profile development
# After the build completes, install the generated dev-client on your device and use
# the Expo devtools (or scan the QR) to open the project in the dev client.

# to check dependencies and update them:
npx expo install --check

# for linting and code formatting (prettier)
npx expo lint

# for running jest unit test:
npm test

```

Notes:
- `.env` to be added later and currently ignored by the repository-level `.gitignore` for API keys.

- this may not be compatible with eduroam; if you have connection issues, try using a personal hotspot instead.

## License

This project is licensed under a **XXX License**.  
Original development by Team SH01: Daryna Darii, Jared Hilton, Tom Craig, Narayan Bhusal, Yesulen Tsedensodnom, Alicja Wladyslawska.

Commercial use is prohibited without prior written permission from the authors.  
For commercial licensing, please contact the team.

## Tech Stack

- Expo / React Native
- Expo Router
- Firebase Authentication
- Cloud Firestore
- Firebase Emulator Suite
- Firebase Cloud Functions
- RevenueCat
- Cloudinary

## Main User Types

- **Customer**
  - browse venues
  - view business details
  - favourite venues

- **Business user**
  - register/login
  - complete business setup
  - manage business profile
  - view business analytics
  - manage promotions / visibility-related fields already exposed in UI

## Current Architecture Summary

This project currently uses a **mixed architecture**:

- some Firestore writes happen in **context/provider code**
- some happen in **service files**
- some still happen directly inside **screen components**
- analytics writes are moving toward **Firebase callable functions**
- analytics reads still come directly from Firestore business documents

This is not yet a fully centralized service-layer design.

## Important Current Reality

- Images are uploaded to **Cloudinary**, not Firebase Storage
- Business analytics are stored on the `businesses` document
- User favourites remain stored on `users/{uid}.favourites`
- Business favourite count is treated as a **derived aggregate**
- Admin-side code is **not implemented yet**
- Some docs from earlier versions may be outdated and should not be treated as source-of-truth

## Project Structure (high level)

- `app/` – Expo Router screens
- `contexts/` – shared React contexts such as business registration
- `services/` – shared service logic (analytics currently lives here)
- `config/` or root Firebase config files – Firebase initialization/config
- `functions/` – Firebase Cloud Functions workspace
- `__tests__/` – Jest tests
- `firestore.rules` – Firestore security rules
- `firestore.indexes.json` – Firestore indexes
- `firebase.json` – Firebase project/emulator config

## Key Flows

- customer signup/login
- business signup/login
- business onboarding (step1 → step2 → step3)
- business profile editing
- venue favourite toggle
- business analytics dashboard
- subscription purchase flow

## Development Notes

This project currently prioritizes getting features working over architectural perfection. Some technical debt is documented in `CURRENT_STATE_AND_TECH_DEBT.md`.

## Recommended Reading Order For New Contributors

1. `README.md`
2. `ARCHITECTURE_OVERVIEW.md`
3. `FIRESTORE_SCHEMA.md`
4. `DATA_FLOW.md`
5. `DEVELOPMENT_SETUP.md`
6. `CURRENT_STATE_AND_TECH_DEBT.md`
7. `SECURITY_RULES.md`

## Current Limitations

- analytics are not yet fully production-grade
- subscriptions still need full backend hardening for real production deployment
- some write paths are duplicated or spread across screens/context/service files
- some setup and seed docs/scripts may still reflect older schema assumptions
