# Duke Memory Growth, SEO, AEO & Viral Launch Plan (v5.1)

Internal operations blueprint for [Duke Memory](https://www.parthkhansali.tech/projects/duke-memory/) (`ParthKhansali/Duke-Memory`, Apache-2.0, Android 13+). Budget constraint: INR 0.

## 1. Why Duke Memory Has Real Viral & Organic Potential

Most "Bluetooth volume manager" utilities on Google Play (`Bluetooth Volume Manager` 1M+, `Volume Lock` 1M+, `Precise Volume` 5M+) fall into the same trap: users have to trust closed-source APKs with ads or broad permissions, and simple "set volume on connect" apps miss what happens seconds *after* connection or during multipoint host handoffs.

Duke Memory stands out across three separate audiences because of four verified engineering traits:

1. **The "Multipoint Betrayal" Hook (Consumer & Android Power-User Appeal)**
   * Everyone with multipoint headphones knows the sudden ear blast. For Parth, disconnecting his phone from ZEB-DUKE headphones bumped his *Mac* from `19%` to `88%`, which pushed him to build a Mac cap first and then a standalone Android safeguard.
   * Instead of dumbly setting volume once on `ACL_CONNECTED`, Duke Memory handles `AudioManager` volume callbacks (`VOLUME_CHANGED_ACTION`), distinguishes a real finger drag from a reconnect spike (`1.8s` window, `>= 2` steps and `>= 15%` or `>= 86%` floor), and enforces a **strict downward-only invariant** (`559,344` rule combinations tested in `Rule.java`). It never boosts volume up or unmutes a muted stream.

2. **Three Separate Values Instead of One Buggy Slider (Engineering Depth)**
   * Keeping (a) the currently heard volume, (b) the saved reconnect target, and (c) the touch-drag preview separated prevents the UI slider from fighting system jumps. That is a clean, teachable software design lesson for `DEV.to`, `Hashnode`, and `r/androiddev`.

3. **Zero Gradle, Zero Third-Party SDKs, Zero Internet Permission (Hacker News & FOSS Catnip)**
   * Nine pure Java source files (`Home.java`, `Stage.java`, `Panels.java`, `MediaSlider.java`, `RecordArt.java`, `QuietTile.java`, `Devices.java`, `Watch.java`, `Rule.java`) compiled directly via `./build.sh` using JDK 21, Bash, zip, and Android SDK Platform 36.
   * No Gradle wrapper, no Firebase/analytics SDKs, no wake locks, no repeating polling loop, no `INTERNET` permission, Apache-2.0 license.

4. **Distinctive Tactile UI + Honest Limits (Shareability & Trust)**
   * Lilac vinyl-sleeve artwork (`public/shots/duke-memory.png`) with a pixel cat that switches between spinning on A2DP play and sleeping on headphones when disconnected, plus transparent `Last correction 13 -> 4 of 15` status pill and Quick Settings quiet tile.
   * Always state the honest verification state upfront: tested in an Android emulator treating the speaker as a headset (`4 -> 13 -> 4` background recovery + deliberate `4 -> 11` retention) and `559,344` exhaustive unit combinations; physical multi-OEM hardware testing (e.g. Samsung One UI, Pixel) and screen-off battery measurement remain next validation steps.

## 2. Keyword & AEO Search Intent Matrix

| Intent Cluster | Target Queries | Primary Landing URL | Differentiation |
| :--- | :--- | :--- | :--- |
| Per-device Bluetooth memory | `remember bluetooth volume per device android`, `different bluetooth volume per device` | `/projects/duke-memory/` | Free, offline, Apache-2.0, no ads or internet permission |
| Ear-blast / jump bug | `bluetooth volume jumps to max android`, `stop bluetooth volume spiking multipoint`, `disable absolute volume alternative android` | `/notes/duke-memory-volume-jumps/` | Explains AVRCP multipoint jumps + `1.8s` downward-only rule engine + FAQ schema |
| Privacy & FOSS Android tools | `open source bluetooth volume manager no internet`, `f-droid bluetooth volume manager` | `/projects/duke-memory/` + GitHub | Zero permissions beyond Bluetooth/notifications, zero polling, Apache-2.0 |
| Minimalist build curiosity | `build android app without gradle pure java`, `audiomanager bluetooth volume callback java` | `/notes/duke-memory-volume-jumps/` | `./build.sh` + 9 readable Java classes |

## 3. Staggered Channel-by-Channel Launch & Distribution Roadmap

### Wave 1: Immediate Launch (`2026-12-14`, clears 3-day cooldown since `2026-12-09`)
1. **Google Search Console & IndexNow (`Done`)**: Live AEO FAQ schema on `/notes/duke-memory-volume-jumps/`, `22`-URL `sitemap.xml`, IndexNow ping, and GSC inspection/indexing requested for both `/projects/duke-memory/` and `/notes/duke-memory-volume-jumps/`.
2. **DEV.to (`dev.to/parth_khansali`)**: Developer engineering deep dive combining the multipoint story, the 3-state slider insight (`heard`, `saved`, `preview`), downward-only `Rule.java` matrix (`559,344` tested states), and the zero-Gradle `./build.sh` setup. Lead with `duke-memory.png` (`1200x630`), include inline screenshots uploaded to DEV CDN, lock `<link rel="canonical">` to `/notes/duke-memory-volume-jumps/`, and include transparent author note on AI-assisted editing.
3. **X (`@KhansaliParth`)**: Sharp `< 280`-character engineering/pain hook with `duke-memory.png` attached and link to `/projects/duke-memory/`.
4. **LinkedIn (`parth-khansali`)**: Builder narrative for engineers/students highlighting the real friction behind building a zero-dependency Java utility (no Gradle, no internet permission, explicit honest emulator caveats) with `duke-memory.png` and links to the project and engineering note.

### Wave 2: Storytelling & Second Indexable Layer (`2026-12-17`, 3 days post-Wave 1)
5. **Hashnode (`parthkhansali.hashnode.dev`)**: Deeper technical breakdown for CS/Android builders ("Building an offline Android utility in 9 pure Java files with zero Gradle and zero polling"), canonical locked to `/notes/duke-memory-volume-jumps/`.
6. **Medium (`medium.com/@parthkhansali`)**: Imported via `medium.com/p/import` from `/notes/duke-memory-volume-jumps/` so `rel=canonical` locks cleanly, then rewritten around the relatable story of nearly blowing out eardrums switching between laptop and phone, with clean screenshot captions and Medium AI disclosure compliance.

### Wave 3: High-Leverage Open-Source Communities & Directories (Human-Reviewed Compliance)
7. **IzzyOnDroid (`apt.izzysoft.de`) & F-Droid (`fdroiddata`)**:
   * *Why high ROI*: Privacy-conscious Android users actively search F-Droid/IzzyOnDroid for *"Bluetooth volume per device without internet permission"*, where closed-source Play Store competitors cannot compete.
   * *Pre-check needed in `Duke-Memory`*: Verify reproducible APK build determinism in `./build.sh` (fixed ZIP timestamps / deterministic `apksigner` / explicit SDK build-tools pinning) before opening a merge request against `fdroiddata` or submitting an IzzyOnDroid FastCheck issue on GitLab.
8. **Reddit (Strictly Per-Subreddit Rule Compliant, 7-day spacing)**:
   * **`r/opensource`**: Verified live rules (`2026-12-14`) permit project showcases under `Promotional` flair when an OSI-approved `LICENSE` (`Apache-2.0`) is present and titles stay factual.
   * **`r/droidappshowcase` & `r/fossdroid`**: Dedicated showcase/FOSS communities where developer posts and GitHub release links belong.
   * **`r/androiddev`**: Strictly NO app promotion. Post a genuine technical question/post-mortem asking Android engineers how they separate AVRCP absolute-volume jumps from real hardware button presses on OEM skins like One UI and MIUI (with zero link spam).
   * **Do NOT post promos to**: `r/AndroidApps` (explicitly bans dev self-promo & direct APKs) or `r/headphones` (explicitly bans self-promotion).
9. **Hacker News (`Show HN`, `Tue/Wed 18:30-20:30 IST`)**:
   * *Trigger*: Requires Parth logged into `news.ycombinator.com` in Brave CDP AND ideally 1 real-phone test verification so the post withstands HN scrutiny.
   * *Angle*: `"Show HN: Duke Memory: An offline, zero-Gradle Java Android app to stop Bluetooth volume jumps"` linking straight to `https://github.com/ParthKhansali/Duke-Memory`.
10. **AlternativeTo & XDA Developers**:
    * List Duke Memory as a free Apache-2.0 open-source alternative to `Bluetooth Volume Manager`, `Volume Lock`, and `Precise Volume`.
    * Open an XDA Android Apps & Games release thread linking GitHub Releases + source code.
11. **Product Hunt (`producthunt.com/@parth_khansali`)**:
    * Queue after Study Studio launch cooldown and **generate a wide 16:9 multi-screen landscape triptych** (`1280x720`) instead of uploading portrait phone screenshots first.

## 4. High-Converting Demo Visual Checklist (Next Recording Opportunity)

Static screenshots prove visual polish, but a **12-second looping MP4/GIF** drives viral shares on X, Reddit (`r/opensource`), and Hacker News:
1. `0-3s`: ZEB-DUKE connected at `4 of 15 (27%)`, vinyl cat spinning softly.
2. `3-7s`: Simulate/trigger system slider spike up to `13 of 15` while disconnected/reconnecting.
3. `7-12s`: Automatic snap back to `4 of 15`, `Last correction 13 -> 4 of 15` pill updates, tap Quick Settings quiet tile.

## 5. Ready-to-Publish Copy Drafts (Pre-Passed Editorial Voice Gate)

### Draft A: Hacker News `Show HN` (Post after login + physical test check)
> **Title**: `Show HN: Duke Memory - An offline, zero-Gradle Java app for Android Bluetooth volume jumps`
> **URL**: `https://github.com/ParthKhansali/Duke-Memory`
> **Maker Comment**:
> Hi HN. I built this because my multipoint headphones kept blowing my ears out whenever I disconnected my phone and my Mac spiked to 88%. I wrote a small Mac menu-bar cap first, then wanted the same guard on Android 13+ without running a closed-source Play Store app that asks for broad permissions.
>
> A few deliberate constraints inside the repo:
> - No Gradle and no third-party libraries. It builds from 9 pure Java files with `./build.sh` on JDK 21 and Android SDK 36.
> - No `INTERNET` permission and no polling loop. It reacts to Android volume/Bluetooth state transitions via `AudioManager` callbacks and broadcasts.
> - Downward-only rule matrix (`Rule.java`): tested all 559,344 rule combinations so it can nudge an unexpected reconnect spike back down (within a 1.8s window and >= 2-step threshold), but never pushes volume upward or unmutes a muted stream.
> - Separating "heard level", "saved target", and "drag preview" so touching the slider does not fight background corrections.
>
> Honest limitation: I validated background recovery (`4 -> 13 -> 4`) in a modified emulator build and through the unit rule sweep, so multi-OEM hardware quirks (especially Samsung Media Volume Sync / One UI) still need real-device field reports. Feedback on the Java build script or `AudioManager` edge cases on Android 14/15/16 would be super helpful.

### Draft B: Reddit `r/opensource` (`Promotional` flair, non-sensationalized factual title)
> **Title**: `[Apache-2.0] Duke Memory: offline Android 13+ Bluetooth per-device volume memory built in 9 pure Java files without Gradle`
> **Body**:
> I am the author of Duke Memory (`https://github.com/ParthKhansali/Duke-Memory`). I originally wrote a Mac cap because disconnecting my phone from multipoint headphones jumped my laptop volume from 19% to 88%, then built an offline Android companion so each headset keeps its own reconnect target without trusting an ad-supported Play Store utility.
>
> Technical choices:
> - **Apache-2.0 license**, zero analytics, zero internet permission, zero background polling loops.
> - **No Gradle / no third-party dependencies**: compiles directly with `./build.sh` on JDK 21 and Android SDK 36.
> - **Downward-only correction (`Rule.java`)**: distinguishes a manual finger drag from an early reconnect jump (`1.8s` window) across 559,344 tested rule states, and refuses to ever boost volume upward.
>
> Still testing across physical OEM Android skins (emulator headset tests + unit suite pass cleanly today), so bug reports on Pixel, OnePlus, or Samsung devices are very welcome. Full breakdown and source walkthrough here: https://www.parthkhansali.tech/notes/duke-memory-volume-jumps/

### Draft C: Reddit `r/androiddev` (Zero-Promo Technical Architecture Question)
> **Title**: `How do you distinguish an AVRCP / multipoint Bluetooth volume spike from a user pressing hardware volume buttons on Android 13+?`
> **Body**:
> While working on per-device media volume restoration in pure Android Java (`AudioManager` + Bluetooth A2DP state callbacks without a polling loop), I ran into an annoying state problem: `VOLUME_CHANGED_ACTION` fires both when the user hits the physical rocker and when a multipoint headset pushes an abrupt absolute-volume jump right after reconnecting.
>
> My current approach tracks three distinct numbers instead of one slider state (`currentHeardStep`, `savedTargetStep`, and `touchPreviewStep`) and only triggers a downward correction inside a 1.8s reconnect/resume guard when the jump exceeds `>= 2` steps and either `>= 15%` delta or lands at `>= 86%`. Anything smaller stays untouched so quick hardware taps feel responsive, and the app intentionally never adjusts upward.
>
> Curious how other Android devs handle this on One UI (`Media Volume Sync`) and Xiaomi/ColorOS ROMs where OEM audio policies behave differently than AOSP/emulator builds. Does anyone track `STREAM_DEVICES_CHANGED_ACTION` timing windows cleanly without polling?
