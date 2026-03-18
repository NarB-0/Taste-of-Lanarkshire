# Location Testing Guide

## Overview

The Taste of Lanarkshire app uses `expo-location` to determine the user's location. This is used for:
- Distance filtering (showing restaurants within X minutes)
- Potentially centering the map on user location (future enhancement)

## How Location Works

1. **Permission Request**: When the map screen loads, the app requests location permission
2. **Location Retrieval**: If granted, it gets the current GPS coordinates
3. **Distance Calculation**: Uses Haversine formula to calculate distances to restaurants
4. **Filtering**: Filters restaurants based on selected max distance

## Testing Location in Expo

### Method 1: Expo Go App (Quick Testing)

**Limitations**: 
- Location works but may be less accurate
- Some features may be limited

**Steps**:
1. Install Expo Go app on your phone:
   - iOS: [App Store](https://apps.apple.com/app/expo-go/id982107779)
   - Android: [Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)

2. Start the development server:
   ```bash
   cd Taste-of-Lanarkshire-Mobile-App
   npx expo start
   ```

3. Scan the QR code with:
   - **iOS**: Camera app
   - **Android**: Expo Go app

4. **Grant location permission** when prompted

5. Navigate to the Map tab and test:
   - Open filters
   - Select a max distance (e.g., "10 minutes")
   - Verify restaurants are filtered by distance

### Method 2: Development Build (Recommended for Location Testing)

**Best for**: Accurate location testing with full native features

**Steps**:

#### iOS (Mac Required):
```bash
# Build and run on iOS simulator or device
npx expo run:ios

# For physical device:
npx expo run:ios --device
```

**Testing on iOS Simulator**:
1. Simulator → Features → Location → Custom Location
2. Enter coordinates (e.g., Lanarkshire: 55.652, -3.766)
3. Or use preset locations like "Apple Park"

**Testing on Physical iOS Device**:
1. Connect iPhone via USB
2. Trust the computer if prompted
3. Run `npx expo run:ios --device`
4. Grant location permission when prompted
5. Location will use actual GPS

#### Android:
```bash
# Build and run on Android emulator or device
npx expo run:android

# For physical device (USB debugging enabled):
npx expo run:android --device
```

**Testing on Android Emulator**:
1. Open Android Studio → AVD Manager
2. Start an emulator
3. In emulator: Settings → Location → Set location manually
4. Or use emulator controls: ⋮ → Location → Set latitude/longitude

**Testing on Physical Android Device**:
1. Enable Developer Options:
   - Settings → About Phone → Tap "Build Number" 7 times
2. Enable USB Debugging:
   - Settings → Developer Options → USB Debugging
3. Connect via USB
4. Run `npx expo run:android --device`
5. Grant location permission when prompted

### Method 3: EAS Build (Production-like Testing)

For testing on physical devices without development setup:

```bash
# Install EAS CLI
npm install -g eas-cli

# Login
eas login

# Build for iOS
eas build --platform ios --profile development

# Build for Android
eas build --platform android --profile development
```

Then install the build on your device via QR code or TestFlight/Play Store.

## Verifying Location is Working

### Check Console Logs

When location is successfully retrieved, you should see:
- No errors in the console
- Map filters work correctly when distance filter is applied

### Test Distance Filtering

1. Open the Map screen
2. Grant location permission when prompted
3. Open Filters
4. Select a "Max. Distance" option (e.g., "10 minutes")
5. Click "Apply"
6. Verify only restaurants within that distance are shown

### Debug Location Issues

Add this temporary code to see location in console:

```typescript
// In map.tsx, after getting location:
console.log('User location:', {
  lat: location.coords.latitude,
  lng: location.coords.longitude,
  accuracy: location.coords.accuracy
});
```

## Common Issues & Solutions

### Issue: "Location permission denied"

**Solution**:
- **iOS Simulator**: Settings → Privacy & Security → Location Services → Enable
- **Android Emulator**: Settings → Location → Enable
- **Physical Device**: Settings → App Permissions → Location → Allow

### Issue: Location not accurate in Expo Go

**Solution**: 
- Use a development build (`npx expo run:ios` or `npx expo run:android`)
- Expo Go has limitations with native features

### Issue: "Location unavailable"

**Possible Causes**:
- Location services disabled on device
- App doesn't have permission
- Testing in browser (location doesn't work in web)

**Solution**:
- Test on physical device or emulator (not web)
- Check device location settings
- Reinstall app to reset permissions

### Issue: Distance filter not working

**Check**:
1. Location permission granted? (Check console)
2. User location retrieved? (Add console.log)
3. Businesses have valid coordinates?
4. Distance calculation working? (Check filter logic)

## Testing Checklist

- [ ] Location permission prompt appears
- [ ] Permission can be granted
- [ ] Location is retrieved after granting permission
- [ ] Distance filter works correctly
- [ ] Map shows restaurants filtered by distance
- [ ] Works on both iOS and Android
- [ ] Works on physical device (GPS)
- [ ] Works on emulator/simulator (mock location)

## Notes

- **Expo Go**: Location works but may be less accurate
- **Development Build**: Full location support with GPS accuracy
- **Emulator/Simulator**: Use mock locations for testing
- **Physical Device**: Uses actual GPS (most accurate)

## Future Enhancements

Potential improvements:
- Show user location marker on map
- Center map on user location on load
- Show distance to each restaurant
- Route directions to restaurants
