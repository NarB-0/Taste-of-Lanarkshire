# Mock Data - Development Only

## Purpose
This mock data simulates the state of the app **after businesses have registered and subscribed**. 

In production:
- Businesses will register via registration form
- They will fill in their own details (name, location, cuisine, etc.)
- They will upload their own logos and photos
- Admins will approve/reject new registrations

For development/testing:
- We need pre-populated data to build and test features
- This data is **fictional** and for internal use only
- Data includes variety: different cuisines, price ranges, towns, subscription tiers
- One business has `status: "pending"` to test admin approval flow

## Mock Business Data (10 Businesses)

### 1. The Highland Haggis
- **Type**: Restaurant
- **Location**: 123 Main Street, Lanark, ML11 9XX
- **Cuisine**: Scottish, Traditional
- **Price**: ££
- **Status**: Approved 


### 2. Bella Italia Ristorante
- **Type**: Restaurant
- **Location**: 45 High Street, Hamilton, ML3 6XX
- **Cuisine**: Italian, Pizza, Pasta
- **Price**: ££
- **Status**: Approved

### 3. The Cozy Corner Cafe
- **Type**: Cafe
- **Location**: 78 Park Avenue, East Kilbride, G74 1XX
- **Cuisine**: Cafe, British, Breakfast
- **Price**: £
- **Status**: Approved

### 4. Dragon Palace Chinese
- **Type**: Restaurant
- **Location**: 92 Station Road, Lanark, ML11 7XX
- **Cuisine**: Chinese, Asian
- **Price**: ££
- **Status**: Approved

### 5. The Oak & Thistle Pub
- **Type**: Pub
- **Location**: 15 Bridge Street, Hamilton, ML3 7XX
- **Cuisine**: Pub Food, British
- **Price**: ££
- **Status**: Approved 

### 6. Spice Route Indian Kitchen
- **Type**: Restaurant
- **Location**: 34 Market Street, East Kilbride, G74 2XX
- **Cuisine**: Indian, Curry, Asian
- **Price**: ££
- **Status**: Approved 

### 7. The Burger Shack
- **Type**: Restaurant
- **Location**: 67 Commerce Street, Lanark, ML11 8XX
- **Cuisine**: American, Burgers, Fast Food
- **Price**: £
- **Status**: Approved 

### 8. New Venture Bistro
- **Type**: Restaurant
- **Location**: 23 Queen Street, Hamilton, ML3 8XX
- **Cuisine**: Modern European, Fusion
- **Price**: £££
- **Status**: **PENDING** ( awaiting admin approval)

### 9. Sushi Express
- **Type**: Restaurant
- **Location**: 89 Victoria Street, East Kilbride, G74 3XX
- **Cuisine**: Japanese, Sushi, Asian
- **Price**: ££
- **Status**: Approved 

### 10. The French Table
- **Type**: Restaurant
- **Location**: 12 Castle Street, Lanark, ML11 9XX
- **Cuisine**: French, Fine Dining, European
- **Price**: £££
- **Status**: Approved 

## Why These Specific Examples?
- **Variety of cuisines**: Scottish, Italian, Chinese, Indian, Japanese, French, American
- **All Lanarkshire towns**: Lanark, Hamilton, East Kilbride (main towns)
- **Different price ranges**: £, ££, £££
- **Different types**: Restaurant, Cafe, Pub
- **One pending approval**: To test Alicja's admin moderation feature
- **Various analytics numbers**: To test business dashboard displays