# Security, Integrity, Privacy & Free-Tier Audit Report

- **Repository**: `parthkhansali.tech` (`/Users/parth/Developer/Website`)
- **Baseline Commit**: `6397e62ffbd1804864003398b0cc88ea28bd0011`
- **Report Date**: December 8, 2026
- **Billing Policy**: Firebase Spark (free tier only, Blaze never enabled)
- **Production Safety**: Live production data and live Firestore security rules were NOT modified or deployed during this audit; all rule and concurrency checks ran locally against the Firebase Firestore Emulator.

---

## 1. Executive Summary of Fixes

All P0, P1, P2, and dependency upgrade items from the baseline audit were implemented across Firestore rules, client sync/ledger modules, React UI components, privacy documentation, security headers, and automated emulator tests.

1. **Community metrics & registration deduplication (P0)**: Direct client increments to `studio_metrics` are now blocked by `firestore.rules`. Every shard mutation must atomically bind via `existsAfter`/`getAfter` either to a one-time `studio_registrations/{uid}` document (`+1 uniqueUsers`) or a newly created `studio_sessions/{uid}_{sessionId}` document (`+1 totalSessions`, `+creditedMinutes`).
2. **Leaderboard anti-cheat & weekly query correctness (P0)**: Removed client-only `localStorage` deduplication in favor of `studio_sessions/{uid}_{sessionId}` database idempotency, timestamp/ratio verification (`endedAtMs` within `[request.time - 7d, request.time + 2m]`, `creditedMinutes` matching `durationSeconds`), daily caps (`1440` min / `48` sessions per UTC day), `10s` update cooldown, and a Firestore composite index (`weekKey ASC, weeklyMinutes DESC`) so weekly rankings filter `weekKey` before sorting and limiting.
3. **Non-destructive cloud sync & account isolation (P0)**: Auto-sync is blocked until cloud hydration succeeds for the active UID (`cloudHydratedUidRef === activeUser.uid`). Multi-device conflicts use optimistic `revision` transactions with unique-ID log/task/archive merging (`mergeStudyLogsById`, `mergeTasksById`, `mergeStudioStates`). Stale auth callbacks abort via `authEpochRef`, guest vs per-UID caches stay isolated, and logs beyond 420 fold cleanly into `dailyArchive` instead of being discarded.
4. **Opt-in privacy, honest deletions & updated Privacy Policy (P1)**: `shareToLeaderboard` now defaults to `false` (opt-in). Toggling off reports real errors if Firestore deletion fails, a self-service `"Delete Account & Cloud Data"` flow deletes cloud profiles, sessions, leaderboard rows, local caches, and Firebase Auth accounts (handling `auth/requires-recent-login` explicitly), and `/privacy/` reflects all current collections and local storage.
5. **Rate limits, App Check & free-tier resilience (P1)**: `lounge_rate_limits/{uid}` binds 1:1 to a newly created `lounge_messages/{lastMessageId}` (`20s` cooldown). `studio_metrics` uses a cross-tab 15-minute `localStorage` cache, `resource-exhausted` triggers a 30-minute circuit breaker keeping the timer working offline, and `ensureAppCheck()` works under updated CSP directives.
6. **Dependencies, lazy asset loading, headers & asset provenance (P1/P2)**: Upgraded `next` (`16.2.7` -> `16.5.1`), `react` / `react-dom` (`19.2.4` -> `19.3.1`), `firebase` (`12.18.0` -> `13.4.0`), and `tailwindcss` (`4.3.0` -> `4.3.5`). Fixed `/lounge/` auth listener leak, lazy-mounted `StudioDialog` bodies, synced Vercel + Cloudflare static cache/CSP headers, and recorded bundled third-party licenses in `CREDITS.md`.

---

## 2. Detailed Findings & Implemented Changes

| Severity | Finding | Affected Files | Change Implemented | Verification |
| --- | --- | --- | --- | --- |
| P0 | Arbitrary client updates & repeated registration inflation on `studio_metrics` | `firestore.rules`, `src/lib/studio/cloudSync.ts`, `src/lib/studio/useStudioStore.ts` | Replaced direct increments with atomic transactions creating `studio_registrations/{uid}` (`uniqueUsers +1` once per UID) or `studio_sessions/{uid}_{sessionId}`; rules enforce `!exists` + `existsAfter`/`getAfter` shard binding | Verified in Firestore Emulator (`npm run test:rules`) |
| P0 | Unverified totals, weak `localStorage` deduplication, unvalidated session times, daily unlimited farming, broken weekly query | `firestore.rules`, `firestore.indexes.json`, `src/lib/studio/cloudSync.ts`, `src/components/studio/AccountLeaderboardDialog.tsx`, `src/components/studio/PomodoroCommunitySection.tsx` | Added `studio_sessions/{uid}_{sessionId}` replay lock, `durationSeconds`/`creditedMinutes`/`endedAtMs` rules, daily limits (`<= 1440` min, `<= 48` sessions/day), composite index `weekKey + weeklyMinutes DESC`, and explicit self-reported disclaimers | Verified in Firestore Emulator (`npm run test:rules`) |
| P0 | Cloud writes before hydration, longer-array log drops, LWW overwrite races, auth-switch races, 220/60 truncation loss, guest/UID bleed | `src/types/studio.ts`, `src/lib/studio/useStudioStoreHelpers.ts`, `src/lib/studio/cloudSync.ts`, `src/lib/studio/useStudioStore.ts`, `src/components/studio/widgets/StatsMiniWidget.tsx`, `src/components/studio/ScienceAnalyticsDialog.tsx` | Gated all cloud writes on `cloudHydratedUidRef`; added optimistic `revision` locking + `mergeStudioStates`; guarded async auth changes with `authEpochRef`; isolated guest vs `parth_study_studio_v6_uid_<uid>`; folded logs past `420` into `dailyArchive` | Verified via Emulator concurrent transactions & TypeScript helper unit tests |
| P1 | Public leaderboard sharing enabled by default, silent delete failures, incomplete deletion workflow, stale privacy policy | `src/lib/studio/useStudioStore.ts`, `src/lib/studio/cloudSync.ts`, `src/components/studio/AccountLeaderboardDialog.tsx`, `src/components/studio/StudyStudio.tsx`, `src/app/privacy/page.tsx`, `src/data/site.ts` | Set `shareToLeaderboard` default to `false`; returned `{ ok, error }` from `removeLeaderboardEntry` and surfaced UI errors; added confirmed `deleteAccountAndCloudData`; rewrote `/privacy/` for Studio, Notes, Tasks, History, IndexedDB, Leaderboard & Analytics | Verified deletion rules in Emulator + production build / lint / tsc |
| P1 | Unbound `lounge_rate_limits` updates, missing write cooldowns on `studio_profiles`, uncached guest stats, quota failure UX, CSP/App Check review | `firestore.rules`, `src/lib/lounge.ts`, `src/lib/studio/cloudSync.ts`, `src/lib/firebase.ts`, `vercel.json`, `public/_headers` | Bound `lounge_rate_limits/{uid}` 1:1 via `lastMessageId`; added `10s` rule cooldown on `studio_profiles` and `studio_leaderboard`; cached `studio_metrics` (`15m` localStorage); added `30m` quota circuit breaker; updated CSP for App Check (`www.recaptcha.net`) and pruned unused origins | Verified 1:1 batch binding, spoof rejection & 20s cooldown in Emulator |
| P1 | Outdated Next.js (`16.2.7`) and 24 `npm audit` vulnerabilities | `package.json`, `package-lock.json` | Upgraded Next (`16.5.1`), React/DOM (`19.3.1`), Firebase (`13.4.0`), Tailwind (`4.3.5`), ESLint (`9.39.5`) without `--force`; added `@firebase/rules-unit-testing` | `npm audit` reduced from 24 vulns (3 critical, 13 high, 8 moderate) to 5 transitive `@grpc/grpc-js` high vulns |
| P2 | Eager dialog DOM asset mounting, missing media `Cache-Control`, lounge listener leak, undocumented third-party sprites/audio | `src/components/studio/StudioDialog.tsx`, `src/app/lounge/page.tsx`, `vercel.json`, `public/_headers`, `CREDITS.md` | Lazy-mounted dialog children (`open ? children : null`); captured & invoked `unsubAuth` on `/lounge/`; added `max-age=2592000` headers for `/sounds/*`, `/pets/*`, `/props/*`, `/scenes/*`, `/shots/*`, `/media/*`; documented licenses & unverified assets | Verified lazy audio fetch in `soundEngine.ts`, CSP/cache config, and static export build |

---

## 3. Estimated Firestore Reads & Writes (Before vs. After)

Per-operation estimates below reflect the actual client paths in `src/lib/studio/cloudSync.ts`, `src/lib/studio/useStudioStore.ts`, and `src/lib/lounge.ts` (ignoring static CDN traffic).

| User Action / Scenario | Before Fixes (Reads / Writes) | After Fixes (Reads / Writes) | Notes |
| --- | --- | --- | --- |
| Guest opens `/pomodoro/` (3 reloads across 2 tabs within 15m) | ~12 R / 0 W (per tab/session metric reads across 4 shards) | **4 R / 0 W total** (shared 15-min `localStorage` cache across tabs) | First load reads 4 shard docs; cached reloads/tabs cost 0 R |
| First-time Google Sign-In (`studio_profiles` missing) | 1-2 R / 2 W (blind `setDoc` + unguarded `studio_metrics` write) | **2 R / 3 W once per account lifetime** (`studio_profiles` check + `studio_registrations/{uid}` + `studio_metrics`) | Subsequent sign-ins hit `studio_registrations/{uid}` (1 R, 0 W) |
| Returning user sign-in (cloud exists, no local delta) | 1 R / 0-1 W (races could trigger unintended `setDoc`) | **2 R / 0 W** (`studio_profiles` + `studio_registrations` check; pre-hydration writes blocked) | Zero writes until user mutates state and passes 30s debounce |
| Completed focus block (`>= 60s`), default privacy (`opt-in off`) | 2 R / 3 W (`studio_profiles` + `studio_metrics` + default-on `studio_leaderboard` tx) | **3 R / 3 W** (`studio_profiles` 1R+1W + `studio_sessions` + `studio_metrics` 2R+2W; **0 leaderboard writes**) | Eliminates unnecessary leaderboard traffic for non-opted-in users |
| Completed focus block (`opt-in on`, posting to leaderboard) | 2 R / 3 W (replayable via localStorage reset) | **4 R / 4 W** (atomic `studio_sessions` + `studio_metrics` + `studio_leaderboard`) | Strictly capped at `<= 48` sessions/day and `10s` rule cooldown |
| Rapid slider/timer edits (e.g. 5 changes within 10s) | Client 30s debounce (bypassable; tab hide flushes immediately) | Client 30s debounce + **server `10s` cooldown rule** (`studio_profiles`) | Burst writes rejected cleanly at rule boundary without retry loop |
| Viewing leaderboard (`Weekly` or `All Time`) | Unfiltered weekly query read wrong rows then filtered client-side (`limit 25`) | **Filtered `weekKey == currentWeekKey` + `limit(25)`** with `90s` in-memory cache | Authenticated users only; guests cost 0 leaderboard reads |
| **Quota exhaustion (`resource-exhausted`)** | Retries on subsequent actions/tabs | **30-minute circuit breaker (`QUOTA_BACKOFF_MS`)**: **0 R / 0 W**; timer & IndexedDB continue offline | Prevents cascading bill/quota failure loops under Spark limits |

### Daily Spark Free-Tier Budget Illustration (1,000 DAU, avg 2 focus sessions/user)
- **Quota envelope**: Firebase Spark free tier allows **50,000 reads/day** and **20,000 writes/day**.
- **Estimated usage after patch** (assuming ~70% guests using cached metrics, ~30% signed-in learners with 15% opted into leaderboard):
  - Guest metric reads: ~700 * 4 = **2,800 reads/day**
  - Signed-in hydration + metrics + sync + sessions (300 users * ~10 reads, ~7 writes): **~3,000 reads / ~2,100 writes/day**
  - Leaderboard opens (avg 1 refresh per signed-in user * 25 rows): **~7,500 reads/day**
  - **Total**: **~13,300 reads/day (~26.6% of free quota)** and **~2,100 writes/day (~10.5% of free quota)**.

---

## 4. Actual Verification Results (Fresh Runs After Final Code Edit)

1. **`npm run test:rules`** (`npx -y -p node@22 -p firebase-tools firebase emulators:exec --only firestore --project portfolio-2addd "env NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost no_grpc_proxy=127.0.0.1,localhost GRPC_ENABLE_HTTP_PROXY=0 node tests/security-integrity.mjs"`):
   - **Result**: **Exited `0` (`9 passed, 0 failed`)** against live Firestore Emulator (`cloud-firestore-emulator-v1.22.0.jar`).
   - Verified: `studio_metrics` direct write blocks, `studio_registrations` UID deduplication, `studio_sessions` timestamp/ratio bounds + replay rejection, `studio_leaderboard` auth gate + `1440` min / `48` session daily caps + `weekKey` filtered weekly query with composite index, `studio_profiles` owner-only access + optimistic `revision` concurrent merge + `10s` cooldown + legacy doc migration + full deletion, `lounge_messages` / `lounge_rate_limits` 1:1 batch binding + anti-impersonation + SVG XSS block + `20s` cooldown, plus `useStudioStoreHelpers` multi-device log/task/archive merge and key isolation unit assertions.
2. **`npm run lint` (`eslint`)**:
   - **Result**: **Exited `0` (`0 errors, 3 warnings`)**. Remaining 3 warnings are pre-existing `@next/next/no-img-element` hints in `src/components/wall/WallGallery.tsx` (lines 90, 116) and `src/components/wall/WallPinModal.tsx` (line 372).
3. **`npx tsc --noEmit`**:
   - **Result**: **Exited `0`** cleanly (verified standalone and inside `npm run build`).
4. **`npm run build` (`next build --webpack` on Next.js `16.5.1`)**:
   - **Result**: **Exited `0`**. Compiled in `8.3s`, generated `26/26` static routes cleanly (`/` through `/wall`, `/pomodoro`, `/privacy`, `/lounge`, `/projects/[slug]`, `/notes/[slug]`).
5. **`npm audit`**:
   - **Result**: **5 high severity vulnerabilities remaining** (reduced from 24 baseline vulnerabilities). All 5 stem strictly from transitive `@grpc/grpc-js <=1.13.5` inside Node/Emulator dependencies (`@firebase/firestore` -> `@firebase/firestore-compat` -> `firebase` and `@firebase/rules-unit-testing`). Neither advisory affects the static browser export, and `npm audit fix --force` was not run because it would downgrade `firebase` to `9.14.0` (breaking change).
6. **`npm outdated`**:
   - Remaining newer major versions (`@types/node` `20.19.43` -> `26.6.11`, `eslint` `9.39.5` -> `10.16.0`, `typescript` `5.9.3` -> `7.0.2`) were intentionally kept on the LTS/supported versions compatible with `eslint-config-next@16.5.1`.
7. **`graphify update .`**:
   - Re-extracted `116/116` code files into `graphify-out/` cleanly.

---

## 5. Third-Party Media & Audio Licensing Audit

Full file-level inventory is recorded in `CREDITS.md`. Key compliance notes:
- **Verified Compatible Open Licenses**: `oneko.js` (MIT), `vscode-pets` sprites/props/pixel scenes (MIT), `webmeji` sprites (The Unlicense), Library of Congress Main Reading Room photo (Public Domain), and 4 Wikimedia Commons photos (`kyoto-cafe.jpg`, `kyoto-dusk-river.jpg`, `forest-mist.jpg`, `ryoanji-garden.jpg`; backfill exact author names/links in `presets.ts` and `CREDITS.md` to satisfy CC-BY attribution strictly).
- **Unverified Provenance Flagged for Replacement/Verification**:
  - `public/scenes/meow/*` (8 scenes / 10 files credited `"Pinterest · Meow"`): Pinterest pins do not grant redistribution rights. Replace or document verified original creator licenses before commercial/wide distribution.
  - `public/sounds/*` (8 audio files): No upstream author or CC0/CC-BY source recorded in repo. Verify/document sources or replace with self-recorded/CC0 audio.

---

## 6. Remaining Manual Configuration (Firebase / Vercel)

Do not enable Blaze/billing unless consciously migrating off Spark. Complete these manual dashboard/CLI steps when ready to publish:

1. **Deploy verified Firestore Rules & Composite Index** (using Node 22 because local Node 26 triggers a `firebase-tools` `superstatic` error):
   ```bash
   npx -y -p node@22 -p firebase-tools firebase deploy --only firestore:rules,firestore:indexes --project portfolio-2addd
   ```
   Confirm the `studio_leaderboard` (`weekKey ASC, weeklyMinutes DESC`) index finishes building in Firebase Console -> Firestore -> Indexes before relying on weekly leaderboard queries in production.
2. **Configure Firebase App Check (optional reCAPTCHA v3 bot shield)**:
   - Register the production domain (`www.parthkhansali.tech`) in Google reCAPTCHA v3 -> copy Site Key.
   - Set `NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY=<site-key>` in Vercel Project Settings -> Environment Variables and trigger a redeploy.
   - Enable App Check registration (without enforcing until traffic shows valid tokens) in Firebase Console -> App Check -> Apps, then enable enforcement for Firestore once verified.
3. **Restrict Browser Firebase API Key (`AIzaSyD...`)**:
   - Google Cloud Console -> APIs & Services -> Credentials -> restrict key by HTTP referrer (`https://www.parthkhansali.tech/*`, `https://parthkhansali.tech/*`, `http://localhost:3000/*`) and restrict APIs strictly to Identity Toolkit, Token Service, Firestore, Analytics, and App Check.
4. **Google OAuth Production Publishing**:
   - In Google Cloud Console -> Google Auth Platform -> Audience, ensure App Status is `In production` (not `Testing` capped at 100 test users) and authorized domains include `parthkhansali.tech`, `www.parthkhansali.tech`, and `portfolio-2addd.firebaseapp.com`.
5. **Confirm Spark Plan Spending Guardrails**:
   - Verify Firebase Console shows `Spark` (No-cost `$0/mo`). Keep Billing disconnected unless you intentionally upgrade.
