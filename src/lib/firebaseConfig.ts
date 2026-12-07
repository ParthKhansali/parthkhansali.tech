/**
 * Public client-side Firebase Web SDK configuration for portfolio-2addd.
 * Environment variables take precedence when provided at build time, while
 * falling back to the public client config so static Vercel/GitHub builds
 * without injected env vars still connect cleanly.
 */
export const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyDnm75VnMN2ud3RBTus8iHrL9yBotLGqqI",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "portfolio-2addd.firebaseapp.com",
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "portfolio-2addd",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "portfolio-2addd.firebasestorage.app",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "198688956491",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:198688956491:web:612a343f875ba46d97edce",
  measurementId:
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-FSBSB33V30",
  appCheckSiteKey: process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY || "",
};

