# Backend Guide for Team 
yy
## What I Built

### 1. Firestore Database Structure
5 collections ready to use:
- **businesses** → All restaurants/cafes/pubs
- **users** → Customer/business/admin accounts
- **reviews** → Customer reviews
- **subscriptions** → Payment records
- **admin_actions** → Moderation audit log

### 2. Development Environment
- Firebase Emulator (runs locally, no internet needed)
- Seed script (creates 10 mock businesses automatically)
- Full documentation

### 3. API Functions
Ready-to-use code for:
- Searching businesses
- Adding reviews
- Managing favourites
- Registering businesses
- Admin moderation


## How to Use (For Each Role)

### Tom (Customer App)
**What you need**: Display businesses, handle reviews, manage favourites

**Key files**:
- `docs/BACKEND_API.md` → Section "Customer App (Tom)"
- Copy-paste the functions you need



### Narayan (Business App)
**What you need**: Submit registration form data

**Key files**:
- `docs/FIRESTORE_SCHEMA.md` → See "businesses" collection for required fields
- `docs/BACKEND_API.md` → Section "Business App (Narayan)"


### Daryna (Auth)
**What you need**: Create user profiles after sign up

**Key files**:
- `docs/BACKEND_API.md` → Section "Auth (Daryna)"


### Alicja (Admin/QA)
**What you need**: Approve businesses, moderate reviews

**Key files**:
- `docs/BACKEND_API.md` → Section "Admin Panel (Alicja)"


## Setup (Once)

### Step 1: Download .env file from google drive to project root

**DO NOT COMMIT THIS FILE** It's already in `.gitignore`.

### Step 2: Start Emulator
```bash
# Terminal 1
firebase emulators:start
```

Keep this running while you develop.

### Step 3: Add Test Data (First Time Only)
```bash
# Terminal 2
node scripts/seedFirestore.js
```

This creates 10 mock businesses for testing.

### Step 4: View Data
Open: http://localhost:4000/firestore

You'll see all collections and data.


## Common Questions

**Q: Where do I import `db` from?**  
A: `import { db } from '../config/firebaseConfig';`

**Q: How do I know what fields a collection has?**  
A: Check `docs/FIRESTORE_SCHEMA.md`

**Q: Can I modify the schema?**  
A: Yes. Tell me(Yesulen) what you need and I will try to modify it. Or do it yourself

**Q: Emulator not connecting?**  
A: Make sure `firebase emulators:start` is running in another terminal.

**Q: No data showing?**  
A: Run `node scripts/seedFirestore.js` to add mock data.

**Q: Need help?**  
A: Check `docs/BACKEND_API.md` for code examples. Or ask me(Yesulen) for help.


## All Documentation Files

- `FIRESTORE_SCHEMA.md` → Database structure (what fields exist)
- `BACKEND_API.md` → Code examples (how to use it)
- `MOCK_DATA_SOURCES.md` → Test data explanation
- `DEVELOPMENT_SETUP.md` → Initial setup instructions
- `TEAM_GUIDE.md` → This file!
