# SH01 Main

### ToL Mobile App — developement dependencies & run
This repo contains a React Native / Expo mobile app in `Taste-of-Lanarkshire-Mobile-App/`. To run it locally you'll need Node.js (an LTS release, e.g. 18 or later) and npm (or yarn). You don't need a global Expo CLI — use `npx` to run Expo commands.

Quick start (from the repo root):

```bash
# change to the mobile app folder
cd Taste-of-Lanarkshire-Mobile-App

# install dependencies
npm install

# start the Expo dev server
npx expo start
# then open the app on a device using the Expo Go app (scan the QR shown in the terminal)

# or launch directly on an emulator/device
npx expo start --android
npx expo start --ios
```

Notes:
- `.env` to be added later and currently ignored by the repository-level `.gitignore`; keeps any secret values (API keys) out of source control.

## License

This project is licensed under a **XXX License**.  
Original development by Team SH01: Daryna Darii, Jared Hilton, Tom Craig, Narayan Bhusal, Yesulen Tsedensodnom, Alicja Wladyslawska.

Commercial use is prohibited without prior written permission from the authors.  
For commercial licensing, please contact the team.

