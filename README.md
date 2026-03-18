# SH01 Main

### ToL Mobile App — development dependencies & run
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

