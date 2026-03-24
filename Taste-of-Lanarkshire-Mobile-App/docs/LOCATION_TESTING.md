# Location Testing Guide
*Last updated March 2026*

## Overview

`expo-location` is used in two places:

1. **Map screen** (`map.tsx`) — pans to user location when `?focus=user` is passed, and powers the distance filter
2. **List screen** (`list.tsx`) — powers the distance filter in the filter modal

Both screens request `foregroundPermissions` on mount. If permission is denied, the distance filter slider is visible but inactive (no businesses are filtered out). Everything else works normally without location.

---

## How Distance Filtering Works

1. `Location.requestForegroundPermissionsAsync()` is called on screen mount
2. If granted, `Location.getCurrentPositionAsync()` sets `userLocation`
3. The filter modal shows a slider (0–50 miles)
4. When a value > 0 is set and applied, businesses are filtered using the Haversine formula
5. If `userLocation` is null (permission denied or unavailable), the distance filter is silently ignored

---

## Testing on Different Environments

### Expo Go (Quick / Limited)
Location works but may be less accurate. Good enough for checking the permission flow.

```bash
npx expo start
```
Scan QR code in Expo Go. Grant location when prompted. Navigate to Map or List tab and open the filter panel.

### iOS Simulator
```bash
npx expo run:ios
```

To set a mock location in the simulator:
- Simulator menu → Features → Location → Custom Location
- Enter coordinates: Lanark is approximately `55.677, -3.780`
- Or use any preset (e.g. Apple Park)

### Android Emulator
```bash
npx expo run:android
```

To set a mock location:
- In the emulator: `⋮` (three dots) → Location → Set latitude/longitude manually
- Or use Android Studio's Extended Controls

### Physical Device (Most Accurate)

**iOS**: Connect via USB, run `npx expo run:ios --device`, grant location permission. Uses real GPS.

**Android**:
1. Enable Developer Options: Settings → About Phone → tap "Build Number" 7 times
2. Enable USB Debugging: Settings → Developer Options → USB Debugging
3. `npx expo run:android --device`

---

## Verifying Location is Working

1. Open the Map or List screen
2. Grant location permission when prompted
3. On the Map screen: tap "Find food nearby" on the Home screen — map should pan to your location
4. Open the filter panel, set a Max Distance (e.g. 10 miles), tap Apply
5. Businesses beyond that distance should be hidden

To debug, temporarily add:
```typescript
console.log('User location:', userLocation);
```
after the `setUserLocation` call in the location `useEffect`.

---

## Common Issues

### "Location permission denied"
- iOS Simulator: Settings → Privacy & Security → Location Services → enable for the app
- Android Emulator: Settings → Location → enable
- Physical device: Settings → App → Location → Allow While Using App

### Distance filter not working
- Check `userLocation` is not null in state
- Make sure you tapped "Apply" in the filter panel (draft filters aren't applied until then)
- Confirm businesses have valid `location.coordinates` — businesses without coordinates won't appear on the map at all

### Location inaccurate in Expo Go
Use a development build (`npx expo run:ios` / `npx expo run:android`) for accurate GPS testing.

### Location unavailable on web
`expo-location` does not work in the browser. Always test on a device or emulator.

---

## Testing Checklist

- [ ] Location permission prompt appears on Map and List screens
- [ ] Permission can be granted and denied
- [ ] Map pans to user location via "Find food nearby"
- [ ] Distance filter slider appears in filter panel
- [ ] Businesses are filtered when distance > 0 and permission granted
- [ ] Distance filter is silently ignored when permission is denied
- [ ] Works on iOS (simulator + device)
- [ ] Works on Android (emulator + device)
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
