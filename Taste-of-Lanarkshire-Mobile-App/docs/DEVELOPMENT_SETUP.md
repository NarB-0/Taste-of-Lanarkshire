# Development Setup - Taste of Lanarkshire

## Prerequisites
- Node.js installed (v18 or higher)
- Firebase CLI installed: `npm install -g firebase-tools`
- Git installed
- Access to team repository

---

## Initial Setup (One-Time)

### 1. Clone Repository
```bash
git clone [YOUR_REPO_URL]
cd Taste-of-Lanarkshire-Mobile-App
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Install Firebase CLI
```bash
npm install -g firebase-tools
firebase login
```

### 4. Install AsyncStorage
```bash
npx expo install @react-native-async-storage/async-storage
```

---

## Firebase Configuration

### Get .env File

Place it in the project root:
```
Taste-of-Lanarkshire-Mobile-App/
├── .env              ← Place here
├── app.config.js
├── package.json
└── ...
```

**Contents of .env**:
```env
FIREBASE_API_KEY=your_key_here
FIREBASE_AUTH_DOMAIN=your_domain_here
FIREBASE_PROJECT_ID=your_project_here
FIREBASE_STORAGE_BUCKET=your_bucket_here
FIREBASE_MESSAGING_SENDER_ID=your_sender_id_here
FIREBASE_APP_ID=your_app_id_here
```
 **NEVER commit the .env file to Git!** It's already in `.gitignore`.

---

## Running the App Locally

### Step 1: Start Firebase Emulators
Open Terminal/PowerShell and run:
```bash
firebase emulators:start
```

**Keep this terminal running!** You should see:
```
✔  All emulators ready! View at http://localhost:4000

┌───────────┬────────────────┬─────────────────────────────────┐
│ Emulator  │ Host:Port      │ View in Emulator UI             │
├───────────┼────────────────┼─────────────────────────────────┤
│ Auth      │ localhost:9099 │ http://localhost:4000/auth      │
│ Firestore │ localhost:8080 │ http://localhost:4000/firestore │
└───────────┴────────────────┴─────────────────────────────────┘
```

### Step 2: Seed Mock Data (First Time Only)

Get serviceAccountKey.json file from Yesulen and put it inside scripts folder.

Open a **new terminal** and run:
```bash
node scripts/seedFirestore.js
```

Expected output:
```
🌱 Starting Firestore seeding...

👤 Seeding users...
  ✓ Created user: Jane Tourist (abc123)
  ✓ Created user: John Local (def456)
  ✓ Created user: Admin User (ghi789)

🏪 Seeding businesses...
  ✓ Created business: The Highland Haggis (jkl012)
  ... (10 total)

⭐ Seeding reviews...
  ✓ Created review for business jkl012

✅ Seeding complete!
```

### Step 3: View Seeded Data
Open your browser: **http://localhost:4000/firestore**

You should see 3 collections:
- `businesses` (10 documents)
- `users` (3 documents)
- `reviews` (2 documents)

If nothing shows up on here, run 
'$env:FIRESTORE_EMULATOR_HOST = "localhost:8080"'
then node scripts/seedFirestore.js
and try to view it again


### Step 4: Start the App
Open a **third terminal**:
```bash
npx expo start --clear
```

For Android:
```bash
npx expo run:android
```

For iOS:
```bash
npx expo run:ios
```

---

## Verifying Everything Works

### Checklist
- [ ] Firebase emulator running (Terminal 1)
- [ ] Emulator UI accessible at http://localhost:4000
- [ ] Mock data visible in Firestore collection
- [ ] App starts without errors
- [ ] Console shows: "🔧 Connected to Firebase emulators"
- [ ] No "auth/api-key-expired" errors
- [ ] No AsyncStorage warnings

---

## Daily Development Workflow

### Every Time You Start Coding:

**Terminal 1** (Keep running all day):
```bash
firebase emulators:start
```

**Terminal 2** (Start when ready to test):
```bash
npx expo start
```

**Terminal 3** (Only if you need fresh data):
```bash
# Stop emulator first (Ctrl+C in Terminal 1)
# Delete old data
rm -rf .firebase

# Restart emulator
firebase emulators:start

# Re-seed
node scripts/seedFirestore.js
```

---

## Troubleshooting

### Issue: "Port 8080 already in use"
**Solution**:
```bash
# Windows
netstat -ano | findstr :8080
taskkill /PID [PID_NUMBER] /F

# Mac/Linux
lsof -ti:8080 | xargs kill -9
```

### Issue: "auth/api-key-expired"
**Cause**: Using old/invalid Firebase keys

**Solution**:
1. Get new `.env` file from Yesulen
2. Stop all terminals
3. Restart with: `npx expo start --clear`

### Issue: "Cannot connect to emulator"
**Solution**:
1. Make sure emulator is running: `firebase emulators:start`
2. Check Terminal 1 for errors
3. Try restarting emulator

### Issue: "No data showing in app"
**Solution**:
1. Check emulator UI: http://localhost:4000/firestore
2. If empty, run: `node scripts/seedFirestore.js`
3. Verify Terminal 1 shows successful seeding

### Issue: AsyncStorage warning
**Solution**:
```bash
npx expo install @react-native-async-storage/async-storage
npx expo start --clear
```

### Issue: "Emulator connection refused"
**Cause**: Emulator not running or wrong ports

**Check**:
- Terminal 1 shows emulator running
- No errors in emulator terminal
- Ports 8080, 9099, 4000 not blocked by firewall

**Fix**:
```bash
# Stop emulator
Ctrl+C

# Clear cache
rm -rf .firebase

# Restart
firebase emulators:start
```

---

## Project Structure
```
Taste-of-Lanarkshire-Mobile-App/
├── .env                          ← Firebase keys 
├── .gitignore                    ← .env is listed here
├── app.config.js                 ← Reads .env variables
├── firebase.json                 ← Emulator configuration
├── firestore.rules               ← Security rules (open in dev)
├── firestore.indexes.json        ← Firestore composite indexes
│
├── src/
│   └── config/
│       └── firebaseConfig.js     ← Firebase initialization
│
├── scripts/
│   └── seedFirestore.js          ← Seed mock data
│
└── docs/
    ├── FIRESTORE_SCHEMA.md       ← Database structure
    ├── BACKEND_API.md            ← Code examples
    ├── TEAM_GUIDE.md             ← Quick reference
    ├── API_ARCHITECTURE.md       ← API structure
    └── DEVELOPMENT_SETUP.md      ← This file
```

---

## Important Commands Reference
```bash
# Firebase
firebase emulators:start          # Start emulators
firebase emulators:export ./data  # Export emulator data
firebase emulators:start --import=./data  # Import data

# Expo
npx expo start                    # Start development server
npx expo start --clear            # Clear cache and start
npx expo run:android              # Build and run on Android
npx expo run:ios                  # Build and run on iOS

# Seeding
node scripts/seedFirestore.js     # Populate emulator with test data

# Git
git pull origin main              # Get latest changes
git checkout -b feature/my-feature  # Create feature branch
git add .                         # Stage changes
git commit -m "message"           # Commit
git push origin feature/my-feature  # Push to remote
```

---

## Environment Variables

All Firebase credentials are stored in `.env` and loaded via `app.config.js`.

**Never**:
- Commit `.env` to Git
- Share `.env` in public channels
- Hardcode API keys in code

**Always**:
- Keep `.env` local only
- Use environment variables for sensitive data

---

## Testing Your Setup

### Quick Test Script
Run this to verify everything:
```bash
# 1. Check emulator is running
curl http://localhost:4000

# Should return HTML (emulator UI)

# 2. Check Firestore emulator
curl http://localhost:8080

# Should return Firestore info

# 3. Start app
npx expo start --clear

# Should show QR code and no errors
```

---

## Getting Help

### Documentation
- **Setup issues**: This file
- **Database structure**: `docs/FIRESTORE_SCHEMA.md`
- **Code examples**: `docs/BACKEND_API.md`
- **Quick reference**: `docs/TEAM_GUIDE.md`

### Team Contacts
- **Backend/Firebase issues**: Yesulen
- **Auth issues**: Daryna
- **Frontend issues**: Jared (Frontend Lead), Tom
- **DevOps/Build issues**: Alicja

### Common Resources
- [Firebase Emulator Suite](https://firebase.google.com/docs/emulator-suite)
- [Expo Documentation](https://docs.expo.dev/)
- [React Native Firebase](https://rnfirebase.io/)
- [Firestore Documentation](https://firebase.google.com/docs/firestore)

---

## Next Steps

After setup is complete:
1. Verify emulator works
2. Check your role-specific documentation
3. Review code examples in `BACKEND_API.md`
4. Start implementing your features

