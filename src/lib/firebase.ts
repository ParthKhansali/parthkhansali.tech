import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from "firebase/app-check";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { firebaseConfig } from "@/lib/firebaseConfig";

// Singleton Firebase initialization
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

let appCheckInstance: AppCheck | null = null;

/**
 * Initialize Firebase App Check in the browser when a reCAPTCHA v3 site key
 * is configured via `NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY`.
 */
export function ensureAppCheck(): AppCheck | null {
  if (typeof window === "undefined" || appCheckInstance) {
    return appCheckInstance;
  }
  const siteKey = firebaseConfig.appCheckSiteKey?.trim();
  if (!siteKey) return null;
  try {
    appCheckInstance = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch {
    // Already initialized or unsupported browser context.
  }
  return appCheckInstance;
}

if (typeof window !== "undefined") {
  ensureAppCheck();
}

export { app, auth, db, googleProvider };
