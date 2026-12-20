"use client";

/**
 * The lounge wall, backed by Firestore and Google Auth.
 *
 * Visitors authenticate with Google to pin notes or whiteboard sketches to The Wall.
 * Content is stored in Firestore and mirrored locally for immediate responsiveness.
 */

import { firebaseConfig } from "@/lib/firebaseConfig";

export interface WallMessage {
  id: string;
  name: string;
  text: string;
  createdAt: number;
  drawing?: string;
  avatar?: string;
}

export interface LoungeUser {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
}

export const MAX_MESSAGE_LENGTH = 280;
export const MAX_NAME_LENGTH = 40;
export const MAX_DRAWING_DATA_URL_LENGTH = 65_000;
const MIN_INTERVAL_MS = 20_000;
const MAX_PER_HOUR = 20;
const WALL_CACHE_TTL_MS = 5 * 60 * 1000;

const RATE_KEY = "pk_lounge_sends";
const USER_KEY = "pk_lounge_user";
const ID_KEY = "pk_lounge_id";
const REDIRECT_FLAG = "pk_lounge_google_redirect";
const WALL_CACHE_KEY = "pk_lounge_wall_cache_v1";

const GOOGLE_AVATAR_RE = /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\/.+$/i;
export const RESERVED_DISPLAY_NAMES = new Set([
  "parth",
  "parth khansali",
  "host",
  "admin",
  "moderator",
  "parth-os",
  "system",
]);
export const HOST_EMAIL = "parthkhansali@gmail.com";

export function isReservedDisplayName(raw: unknown): boolean {
  return typeof raw === "string" && RESERVED_DISPLAY_NAMES.has(raw.trim().toLowerCase());
}

export function isStudioAdminEmail(email: unknown): boolean {
  return typeof email === "string" && email.trim().toLowerCase() === HOST_EMAIL;
}

/** Allow only verified Google-hosted avatar URLs to block third-party pixel tracking. */
export function sanitizeAvatarUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) return undefined;
  return GOOGLE_AVATAR_RE.test(trimmed) ? trimmed : undefined;
}

/** Reject reserved host names unless signed in with the verified host email. */
export function resolveVerifiedDisplayName(user: LoungeUser | null | undefined, fallbackName: string): string {
  const candidate = cleanText(user?.displayName || fallbackName, MAX_NAME_LENGTH);
  const lower = candidate.toLowerCase();
  const isVerifiedHost = (user?.email || "").toLowerCase() === HOST_EMAIL;
  if (!candidate || (!isVerifiedHost && RESERVED_DISPLAY_NAMES.has(lower))) {
    return defaultName();
  }
  return candidate;
}

/** True when the build actually has a Firebase project configured. */
export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId,
);

function randomSuffix(length = 4) {
  return Math.random().toString(36).replace(/[^a-z0-9]/g, "").slice(0, length);
}

export function getClientId(): string {
  if (typeof window === "undefined") return "server";
  try {
    const existing = localStorage.getItem(ID_KEY);
    if (existing) return existing;
    const created = `guest-${Date.now().toString(36)}-${randomSuffix(5)}`;
    localStorage.setItem(ID_KEY, created);
    return created;
  } catch {
    return `guest-${randomSuffix(8)}`;
  }
}

export function defaultName(): string {
  return `Visitor ${getClientId().slice(-4)}`;
}

export function loadUserSession(): LoungeUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveUserSession(user: LoungeUser): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent("pk_lounge_user_changed", { detail: user }));
  } catch {}
}

export function clearUserSession(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(USER_KEY);
    window.dispatchEvent(new CustomEvent("pk_lounge_user_changed", { detail: null }));
  } catch {}
}

function userFromFirebase(u: {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}): LoungeUser {
  return {
    uid: u.uid,
    displayName: cleanText(u.displayName || "Google User", MAX_NAME_LENGTH) || "Google User",
    email: u.email,
    photoURL: sanitizeAvatarUrl(u.photoURL) ?? null,
  };
}

export function formatGoogleAuthError(err: unknown): string {
  const error = err as { code?: string; message?: string };
  const code = error?.code || "";
  const host = typeof window !== "undefined" ? window.location.hostname : "this domain";

  if (code === "auth/unauthorized-domain") {
    return `Domain "${host}" is not authorized in Firebase Authentication -> Authorized domains.`;
  }
  if (code === "auth/popup-blocked") {
    return "Popup was blocked by the browser. Allow popups or retry with redirect.";
  }
  if (code === "auth/popup-closed-by-user") {
    return "Sign-in window closed before finishing. Allow popups for this site and try again.";
  }
  if (code === "auth/network-request-failed") {
    return "Network error while contacting Google Sign-in. Check your connection and retry.";
  }
  if (code === "auth/invalid-api-key" || code === "auth/missing-config") {
    return "Firebase authentication is missing configuration for this deployment.";
  }
  return error?.message
    ? `Google Sign-in failed (${code || "error"}): ${error.message}`
    : "Google authentication could not be completed. Please try again.";
}

/** Finish any pending redirect-based Google Sign-In on page load. */
export async function completeGoogleRedirect(): Promise<{
  user: LoungeUser | null;
  wasRedirect: boolean;
}> {
  if (!firebaseConfigured || typeof window === "undefined") {
    return { user: null, wasRedirect: false };
  }
  let wasRedirect = false;
  try {
    wasRedirect = sessionStorage.getItem(REDIRECT_FLAG) === "1";
    sessionStorage.removeItem(REDIRECT_FLAG);
  } catch {}

  try {
    const [{ auth }, { getRedirectResult }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/auth"),
    ]);
    const cred = await getRedirectResult(auth);
    if (cred?.user) {
      const loungeUser = userFromFirebase(cred.user);
      saveUserSession(loungeUser);
      return { user: loungeUser, wasRedirect: true };
    }
  } catch (err) {
    console.warn("Google redirect sign-in notice:", err);
  }
  return { user: null, wasRedirect };
}

/** Google Sign-In via Firebase Auth (popup with automatic redirect fallback). */
export async function loginWithGoogle(): Promise<LoungeUser | null> {
  if (!firebaseConfigured) {
    throw Object.assign(new Error("Missing Firebase configuration."), {
      code: "auth/missing-config",
    });
  }

  try {
    const [{ auth, googleProvider }, { signInWithPopup, signInWithRedirect }] =
      await Promise.all([import("@/lib/firebase"), import("firebase/auth")]);

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user) return null;
      const loungeUser = userFromFirebase(cred.user);
      saveUserSession(loungeUser);
      return loungeUser;
    } catch (popupErr: unknown) {
      const pErr = popupErr as { code?: string };
      if (
        pErr?.code === "auth/popup-blocked" ||
        pErr?.code === "auth/operation-not-supported-in-this-environment"
      ) {
        try {
          sessionStorage.setItem(REDIRECT_FLAG, "1");
        } catch {}
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      throw popupErr;
    }
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string };
    if (error?.code === "auth/cancelled-popup-request") {
      return null;
    }
    console.warn("Google sign-in notice:", error?.code || error?.message || error);
    throw err;
  }
}

/** Sign out user */
export async function logoutUser(): Promise<void> {
  try {
    const { auth } = await import("@/lib/firebase");
    const { signOut } = await import("firebase/auth");
    await signOut(auth);
  } catch {}
  clearUserSession();
}

/**
 * Normalises text before storing or rendering: no control characters,
 * no unbounded length.
 */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export type ValidationResult = { ok: true; name: string; text: string } | { ok: false; error: string };

export function validateMessage(rawName: string, rawText: string): ValidationResult {
  const name = cleanText(rawName, MAX_NAME_LENGTH);
  const text = cleanText(rawText, MAX_MESSAGE_LENGTH);

  if (text.length < 2) {
    return { ok: false, error: "Write at least a couple of characters." };
  }

  // Reject basic URL spam
  if (/\b(?:https?:\/\/|www\.)\S+/i.test(text)) {
    return {
      ok: false,
      error: "Links are not permitted on the public wall to keep it clean.",
    };
  }

  return { ok: true, name: name || defaultName(), text };
}

export function checkRateLimit(): { ok: true } | { ok: false; error: string } {
  if (typeof window === "undefined") return { ok: true };
  try {
    const raw = sessionStorage.getItem(RATE_KEY);
    const history: number[] = raw ? JSON.parse(raw) : [];
    const now = Date.now();
    const recent = history.filter((stamp) => now - stamp < 3600_000);

    const last = recent[recent.length - 1];
    if (last && now - last < MIN_INTERVAL_MS) {
      return { ok: false, error: "Hold on a moment before posting again." };
    }

    if (recent.length >= MAX_PER_HOUR) {
      return { ok: false, error: "Hourly limit reached from this session." };
    }

    recent.push(now);
    sessionStorage.setItem(RATE_KEY, JSON.stringify(recent));
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

type FirestoreModule = typeof import("firebase/firestore");

async function collections() {
  const [{ db }, fs] = await Promise.all([
    import("@/lib/firebase"),
    import("firebase/firestore"),
  ]);
  return { db, fs };
}

function mapDocToWallMessage(
  id: string,
  data: {
    name?: unknown;
    text?: unknown;
    createdAt?: unknown;
    drawing?: unknown;
    avatar?: unknown;
  },
): WallMessage {
  const stamp = data.createdAt as { toMillis?: () => number } | null;
  const rawDrawing = typeof data.drawing === "string" ? data.drawing : undefined;
  const safeDrawing =
    rawDrawing &&
    rawDrawing.length <= MAX_DRAWING_DATA_URL_LENGTH &&
    /^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(rawDrawing)
      ? rawDrawing
      : undefined;
  return {
    id,
    name: cleanText(data.name, MAX_NAME_LENGTH) || "Visitor",
    text: cleanText(data.text, MAX_MESSAGE_LENGTH),
    drawing: safeDrawing,
    avatar: sanitizeAvatarUrl(data.avatar),
    createdAt: typeof stamp?.toMillis === "function" ? stamp.toMillis() : Date.now(),
  };
}

/**
 * Load newest wall messages via bounded cached getDocs (limit 24, 5-min cache)
 * instead of an open realtime onSnapshot stream to keep Spark reads minimal.
 */
export async function subscribeToWall(
  onData: (messages: WallMessage[]) => void,
  onError: (message: string) => void,
): Promise<() => void> {
  if (!firebaseConfigured) {
    onError("This build has no database configured, so the wall is in local demo mode.");
    return () => {};
  }

  let cancelled = false;

  try {
    const cachedRaw = sessionStorage.getItem(WALL_CACHE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw) as { at?: number; messages?: WallMessage[] };
      if (
        typeof parsed.at === "number" &&
        Date.now() - parsed.at < WALL_CACHE_TTL_MS &&
        Array.isArray(parsed.messages)
      ) {
        onData(parsed.messages);
        return () => {
          cancelled = true;
        };
      }
    }
  } catch {}

  try {
    const { db, fs } = await collections();
    const fsMod = fs as FirestoreModule;
    const q = fsMod.query(
      fsMod.collection(db, "lounge_messages"),
      fsMod.orderBy("createdAt", "desc"),
      fsMod.limit(24),
    );
    const snapshot = await fsMod.getDocs(q);
    if (cancelled) return () => {};
    const messages = snapshot.docs
      .map((d) => mapDocToWallMessage(d.id, d.data()))
      .reverse();
    try {
      sessionStorage.setItem(
        WALL_CACHE_KEY,
        JSON.stringify({ at: Date.now(), messages }),
      );
    } catch {}
    onData(messages);
  } catch {
    if (!cancelled) onError("Could not reach the wall feed.");
  }

  return () => {
    cancelled = true;
  };
}

export function loadLocalDrawings(): WallMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("pk_lounge_local_drawings");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalPin(entry: WallMessage): void {
  try {
    const existing = loadLocalDrawings();
    const filtered = existing.filter((item) => item.id !== entry.id);
    filtered.unshift(entry);
    localStorage.setItem("pk_lounge_local_drawings", JSON.stringify(filtered.slice(0, 24)));
    sessionStorage.removeItem(WALL_CACHE_KEY);
    window.dispatchEvent(new CustomEvent("pk_lounge_drawing_posted", { detail: entry }));
  } catch {}
}

function formatWallWriteError(err: unknown): string {
  const code = (err as { code?: string })?.code || "";
  if (code === "permission-denied") {
    return "Please wait 20 seconds between pins, avoid external links, and make sure you are signed in with Google.";
  }
  if (code === "resource-exhausted") {
    return "The wall is resting for today after reaching free database capacity. Try again later.";
  }
  if (code === "unavailable") {
    return "Network unavailable. Check your connection and try pinning again.";
  }
  return "Could not save your pin to the database. Please try again.";
}

/**
 * Commit a lounge pin atomically with `lounge_rate_limits/{uid}` so Firestore
 * enforces the 20s per-UID cooldown on the server and never fakes failed writes.
 */
async function commitLoungePinBatch({
  user,
  authorName,
  text,
  drawing,
}: {
  user?: LoungeUser | null;
  authorName: string;
  text: string;
  drawing?: string;
}): Promise<string> {
  if (!firebaseConfigured) {
    return `local-${Date.now()}-${randomSuffix(4)}`;
  }
  if (!user?.uid) {
    throw new Error("Sign in with Google before pinning to The Wall.");
  }
  if (/\b(?:https?:\/\/|www\.)\S+/i.test(text)) {
    throw new Error("External links are not allowed on The Wall.");
  }
  if (
    drawing &&
    (drawing.length > MAX_DRAWING_DATA_URL_LENGTH ||
      !/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(drawing))
  ) {
    throw new Error("Sketch file exceeded size limit. Clear a little ink and retry.");
  }

  const avatar = sanitizeAvatarUrl(user.photoURL);
  const { db, fs } = await collections();
  const fsMod = fs as FirestoreModule;
  const batch = fsMod.writeBatch(db);
  const stamp = fsMod.serverTimestamp();
  const rateRef = fsMod.doc(db, "lounge_rate_limits", user.uid);
  const msgRef = fsMod.doc(fsMod.collection(db, "lounge_messages"));

  batch.set(rateRef, {
    uid: user.uid,
    lastPostAt: stamp,
    lastMessageId: msgRef.id,
  });

  batch.set(msgRef, {
    name: authorName,
    text,
    clientId: getClientId(),
    uid: user.uid,
    createdAt: stamp,
    ...(avatar ? { avatar } : {}),
    ...(drawing ? { drawing } : {}),
  });

  try {
    await batch.commit();
    return msgRef.id;
  } catch (err) {
    throw new Error(formatWallWriteError(err));
  }
}

/** Post one verified text message to Firestore. Throws if rejected by rules or network. */
export async function postMessage(
  name: string,
  text: string,
  user?: LoungeUser | null,
): Promise<WallMessage> {
  const authorName = resolveVerifiedDisplayName(user, name);
  const cleanMsg = cleanText(text, MAX_MESSAGE_LENGTH);
  const avatar = sanitizeAvatarUrl(user?.photoURL);

  const remoteId = await commitLoungePinBatch({
    user,
    authorName,
    text: cleanMsg,
  });

  const newEntry: WallMessage = {
    id: remoteId,
    name: authorName,
    text: cleanMsg,
    avatar,
    createdAt: Date.now(),
  };

  saveLocalPin(newEntry);
  return newEntry;
}

/** Post a compressed whiteboard sketch to Firestore. Throws if rejected by rules or network. */
export async function postDrawing(
  name: string,
  drawingDataUrl: string,
  caption = "",
  user?: LoungeUser | null,
): Promise<WallMessage> {
  const authorName = resolveVerifiedDisplayName(user, name);
  const cleanCaption = cleanText(caption, MAX_MESSAGE_LENGTH);
  const avatar = sanitizeAvatarUrl(user?.photoURL);

  const remoteId = await commitLoungePinBatch({
    user,
    authorName,
    text: cleanCaption,
    drawing: drawingDataUrl,
  });

  const newEntry: WallMessage = {
    id: remoteId,
    name: authorName,
    text: cleanCaption,
    drawing: drawingDataUrl,
    avatar,
    createdAt: Date.now(),
  };

  saveLocalPin(newEntry);
  return newEntry;
}
