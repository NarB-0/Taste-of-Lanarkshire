# Map Screen — Implementation Guide
*Last updated March 2026*

## Overview

The map screen uses `react-native-maps` with OpenStreetMap tile overlays — no Google Maps API key or billing required. The same filter system used by the List screen is shared via `RestaurantFiltersContext`, so filters applied on the map carry over to the list and vice versa.

---

## Map Provider & Tiles

- **Library**: `react-native-maps` (default provider — Apple Maps on iOS, Google Maps on Android for the base layer)
- **Custom tile overlay**: CartoDB Positron (light) via `UrlTile`
- **Tile URL**: `https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png`
- **Cost**: Free, no API key required

The tile overlay gives a consistent clean look across platforms on top of the native map layer.

### Alternative tile URLs (swap if needed)
```
Dark:         https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png
Standard OSM: https://tile.openstreetmap.org/{z}/{x}/{y}.png
OSM France:   https://tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png
```

---

## Initial Region

The map opens centred on Lanarkshire:
```typescript
const INITIAL_REGION = {
  latitude: 55.652,
  longitude: -3.766,
  latitudeDelta: 0.5,
  longitudeDelta: 0.5,
};
```

---

## Fetching & Displaying Businesses

The map fetches all approved businesses:
```typescript
query(collection(db, 'businesses'), where('status', '==', 'approved'))
```

Businesses are only shown as markers if they have **valid numeric** `location.coordinates.lat` and `location.coordinates.lng`. Any business without these coordinates is silently skipped.

**Markers**:
- Featured businesses: orange border marker
- Regular businesses: blue border marker
- Each marker shows the business logo (or a placeholder) inside a circular pin
- Tapping a marker shows a preview card at the bottom of the screen
- The preview card has a "Details" button that navigates to `/(tabs)/business/[businessId]`

**User location**:
- A blue dot marker shows the user's current location if permission is granted
- Tapping "Find food nearby" on the Home screen opens the map with `?focus=user` which pans to the user's location

---

## Filtering

Filtering is done **entirely client-side** after the initial fetch. The map shares the same filter state as the List screen via `RestaurantFiltersContext`.

### Available filters

| Filter | How it works |
|---|---|
| **Search query** | Matches business name, town, or cuisine (debounced 5 seconds on map to avoid constant re-fitting) |
| **Cuisine tags** | Select one or more cuisine chips; businesses must match ALL selected tags |
| **Area** | Text input matched against `location.town` and `location.address` |
| **Business type** | Multi-select: Restaurant, Cafe, Coffee Shop, Pub, Bar, Takeaway |
| **Price range** | Multi-select: £, ££, £££ |
| **Max distance (miles)** | Slider (0–50 miles); requires location permission; 0 = no filter |
| **Open today** | Checks `businessInfo.openingHours[todayKey].closed !== true` |
| **Has active promotion** | Checks `promotionExists === true` AND `promotionEndDate >= now()` (or null) |

### Filter panel
The filter panel is an accordion bottom sheet modal (identical UI to the List screen filter panel). It has four collapsible sections: Location, Venue, Price, and Availability. Filters are staged in a `draftFilters` state and only applied when the user taps "Apply".

### Distance calculation
Uses the Haversine formula to calculate straight-line distance in km, then converted to miles for display. Requires `expo-location` permission. If permission is denied, the distance filter is ignored gracefully.

---

## Shared State with List Screen

The `RestaurantFiltersContext` holds:
- `queryText` / `setQueryText` — the search bar text
- `tags` / `setTags` — selected cuisine tag chips
- `filters` / `setFilters` — all other filter values (area, type, price, distance, openToday, hasPromo)
- `filtersCount` — number of active filters (shown as a badge on the filter button)

This means if a user types in the search bar on the Home screen, that query carries into the List screen. If filters are applied on the Map, they are still active when the user switches to the List tab.

---

## Deep Link: Focus on Specific Business

Navigate to the map and automatically pan to a specific business:
```typescript
router.push({
  pathname: '/(tabs)/map',
  params: { businessId: 'some-business-id' },
});
```

The map will find the business, select it (showing the preview card), and animate to its coordinates.

The business detail screen has a "View on Map" button that does this automatically.

---

## Deep Link: Focus on User Location

```typescript
router.push('/(tabs)/map?focus=user');
```

Used by the "Find food nearby" button on the Home screen. The map pans to the user's current location.

---

## Analytics

When a user taps "Details" from the map preview card, they are navigated to the business detail screen, which calls `trackBusinessView(businessId)` from `analyticsService`. The map itself does not call `trackBusinessView` — only the detail screen does.

---

## Required Packages

These are already in `package.json`:
- `react-native-maps` — map component and markers
- `expo-location` — user location for distance filtering
- `@react-native-community/slider` — distance slider in filter panel

---

## Troubleshooting

### Tiles not loading
Check internet connection. Try switching to the standard OSM tile URL as a fallback.

### Distance filter not working
Make sure location permission has been granted. The slider will be visible but inactive until `userLocation` state is populated.

### Business not appearing on map
The business needs `location.coordinates.lat` and `location.coordinates.lng` as valid numbers. Check the Firestore document. Businesses set up through the 3-step registration use Nominatim geocoding (based on postcode) — if geocoding failed, the coordinates may be 0,0 or missing.

### Markers duplicating after re-render
The fetch deduplicates businesses by ID using a Map before setting state. If you see duplicates, check that the Firestore query is not being called multiple times simultaneously.

### Filters not applying
Make sure you're using `setFilters` from `RestaurantFiltersContext` — setting local state won't affect the shared filter count or the List screen.
