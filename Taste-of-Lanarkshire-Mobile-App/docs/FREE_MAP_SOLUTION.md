# Free Map Solution - OpenStreetMap Implementation

## Overview

This document describes the free map solution implemented for the Taste of Lanarkshire app, using OpenStreetMap tiles to provide a consistent, free map experience on both iOS and Android without requiring any API keys or billing information.

## Solution Details

### Map Provider
- **Technology**: `react-native-maps` with custom OpenStreetMap tiles
- **Tile Provider**: CartoDB Positron (light style) via `UrlTile` component
- **Cost**: Completely free, no API keys or billing required
- **Consistency**: Same appearance on both iOS and Android

### Features Implemented

1. **Custom OpenStreetMap Tiles**
   - Uses CartoDB Positron style for a clean, modern look
   - Consistent appearance across platforms
   - No API keys or billing required

2. **Search Functionality**
   - Real-time search bar at the top of the map
   - Filters by restaurant name, town, or cuisine
   - Updates map markers as you type

3. **Filter Modal**
   - **City Filter**: Text input to filter by town/city
   - **Max Distance Filter**: Radio buttons (5, 10, 20, 30, >30 minutes)
   - **Price Range Filter**: Buttons for £, ££, £££
   - Apply and Reset buttons

4. **Distance Calculation**
   - Uses Haversine formula to calculate distances
   - Requires location permission (optional)
   - Filters restaurants within selected driving time

5. **Map Markers**
   - Shows only filtered businesses
   - Featured businesses: Orange markers (#E67E22)
   - Regular businesses: Blue markers (#007AFF)
   - Tap markers to see preview card

## Technical Implementation

### Key Changes Made

1. **Removed Google Maps Dependency**
   - Removed `PROVIDER_GOOGLE` import
   - Removed provider prop from MapView
   - No longer requires Google Maps API keys

2. **Added Custom Tile Provider**
   ```tsx
   <UrlTile
     urlTemplate="https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
     maximumZ={19}
     flipY={false}
   />
   ```

3. **Added Filtering Logic**
   - Client-side filtering of businesses
   - Real-time updates as filters change
   - Combines all filters with AND logic

4. **Location Services**
   - Uses `expo-location` for getting user location
   - Requests foreground location permissions
   - Calculates distances for filtering

### Required Package

You need to install `expo-location` for distance filtering to work:

```bash
npm install expo-location
```

**Note**: Distance filtering will work without this package, but it requires user location to calculate distances. The app will gracefully handle the case where location permission is denied.

## Tile Style Options

The current implementation uses CartoDB Positron (light style). You can easily switch to other free tile styles by changing the `tileUrlTemplate`:

- **Current (Light)**: `https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png`
- **Dark Style**: `https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png`
- **Standard OSM**: `https://tile.openstreetmap.org/{z}/{x}/{y}.png`
- **OSM France**: `https://tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png`

## Usage Limits

- **OpenStreetMap tiles**: Free, no usage limits
- **CartoDB tiles**: Free for reasonable usage (no hard limits, but be respectful)
- **No billing required**: Ever

## Benefits

- **Completely Free**: No API keys, no billing, no usage limits  
- **Consistent Look**: Same appearance on iOS and Android  
- **Customizable**: Easy to switch tile styles  
- **Feature Complete**: Search, filtering, and distance calculations  
- **No Setup Required**: Works immediately after code changes  

## Limitations

- Map tiles may look different from Google Maps (but still professional)
- No Google Places integration (not needed since we have our own business data)
- Distance calculations are approximate (sufficient for filtering purposes)
- Tile loading depends on OpenStreetMap/CartoDB servers (usually very reliable)

## Testing

To test the implementation:

1. Install dependencies: `npm install expo-location`
2. Run on iOS: `npm run ios`
3. Run on Android: `npm run android`
4. Test search functionality
5. Test filter modal
6. Test distance filtering (requires location permission)

## Troubleshooting

### Tiles not loading
- Check internet connection
- Verify the tile URL template is correct
- Try switching to standard OSM tiles as a fallback

### Distance filter not working
- Ensure location permission is granted
- Check that `expo-location` is installed
- Verify user location is being retrieved (check console logs)

### Filters not applying
- Check that businesses have the required fields (town, priceRange, etc.)
- Verify filter state is updating correctly
- Check console for any errors

## Future Enhancements

Potential improvements:
- Add more filter options (cuisine type, rating, etc.)
- Cache map tiles for offline use
- Add custom map styling
- Implement route directions (would require additional service)
- Add clustering for markers when zoomed out

## References

- [react-native-maps Documentation](https://github.com/react-native-maps/react-native-maps)
- [OpenStreetMap](https://www.openstreetmap.org/)
- [CartoDB Basemaps](https://carto.com/basemaps/)
- [expo-location Documentation](https://docs.expo.dev/versions/latest/sdk/location/)


