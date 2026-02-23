export default {
  expo: {
    name: "Taste of Lanarkshire",
    slug: "taste-of-lanarkshire",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "tasteoflanarkshire",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.sh01tasteoflanarkshire.tasteoflanarkshire",
      config: {
        googleMapsApiKey: process.env.GOOGLE_MAPS_IOS_API_KEY
      },
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
        NSLocationWhenInUseUsageDescription: "This app needs your location to show nearby restaurants and calculate distances.",
        NSLocationAlwaysAndWhenInUseUsageDescription: "This app needs your location to show nearby restaurants and calculate distances."
      }
    },
    android: {
      package: "com.tasteoflanarkshire.app",
      config: {
        googleMaps: {
          apiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY
        }
      },
      permissions: [
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION"
      ],
      adaptiveIcon: {
        backgroundColor: "#E6F4FE",
        foregroundImage: "./assets/images/android-icon-foreground.png",
        backgroundImage: "./assets/images/android-icon-background.png",
        monochromeImage: "./assets/images/android-icon-monochrome.png"
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false
    },
    web: {
      output: "static",
      favicon: "./assets/images/favicon.png"
    },
    plugins: [
      "expo-router",
      [
        "expo-splash-screen",
        {
          image: "./assets/images/splash-icon.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#ffffff",
          dark: {
            backgroundColor: "#000000"
          }
        }
      ],
      "expo-web-browser"
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true
    },
    extra: {
      router: {},
      eas: {
        projectId: "d713fa08-bc72-4608-9dc1-9795758a4aa8" // Add your actual project ID
      },
      // Firebase config from .env
      firebaseApiKey: process.env.FIREBASE_API_KEY,
      firebaseAuthDomain: process.env.FIREBASE_AUTH_DOMAIN || "sh01-tol-mobile-app.firebaseapp.com",
      firebaseProjectId: process.env.FIREBASE_PROJECT_ID || "sh01-tol-mobile-app",
      firebaseStorageBucket: process.env.FIREBASE_STORAGE_BUCKET,
      firebaseMessagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
      firebaseAppId: process.env.FIREBASE_APP_ID
    },
    owner: "sh01tasteoflanarkshire",
    runtimeVersion: {
      policy: "appVersion"
    },
    updates: {
      url: "https://u.expo.dev/d713fa08-bc72-4608-9dc1-9795758a4aa8"
    }
  }
};