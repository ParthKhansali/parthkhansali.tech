# Parth Khansali Autonomous Growth Knowledge Base

Internal operations memory for SEO, AEO, GEO, technical publishing, and organic community growth. Kept strictly outside public web routes (`src/app/`, `public/`). Contains zero passwords, tokens, cookies, or private credentials.

## 1. Identity & Verified Portfolio Projects

* **Person / Entity**: Parth Khansali (`@ParthKhansali`, B.Tech CSE 2024 to 2028 at Graphic Era Hill University, Dehradun, India; Director General of GEHU Model UN Club).
* **Canonical Website**: `https://www.parthkhansali.tech/` (Next.js static export hosted cleanly on Vercel + GitHub Pages mirror; `/robots.txt`, `/sitemap.xml`, `/llms.txt` live).
* **Verified Public Profiles**:
  * GitHub: `https://github.com/ParthKhansali` (10 public repos, active maintainer)
  * LinkedIn: `https://www.linkedin.com/in/parth-khansali/`
  * YouTube: `https://www.youtube.com/@Its_Parth`
  * Instagram: `https://www.instagram.com/parth_khansali/`

### Verified Project Portfolio & Target Audiences
1. **Netwich** (`/projects/netwich/`, repo `ParthKhansali/Netwich`):
   * Native macOS 14+ utility (Swift 6 / SwiftUI) bonding Wi-Fi, Ethernet, and USB phone tethering into a local SOCKS5 proxy (`127.0.0.1:1080`) using Darwin `IP_BOUND_IF`, weighted least-connections scheduler, and parallel byte-range downloads (~0.3% to 0.4% idle CPU, 31 passing tests, v0.1.0 DMG).
   * **Primary Search Opportunity**: Top query `"netwich"` already has 347 impressions at avg position 3.8 (only 0.6% CTR). Priority is expanding long-tail macOS multi-WAN tutorials, fixing unindexed `/notes/netwich-socket-pitfalls/`, and publishing canonical breakdowns on DEV/Hashnode/Medium.
2. **GEHU Connect** (`/projects/gehu-connect/`):
   * Campus networking mobile app (React Native / Expo + Java Spring Boot + PostgreSQL + L1 Caffeine + L2 Redis + Cloudflare R2 + STOMP WebSockets) used by ~1,000 students at GEHU.
   * **Primary Opportunity**: Query `"gehu notes"` showing early impressions (pos 9.7). Strong system design case study for engineering audiences (presigned R2 uploads, cache stampede locks, STOMP principal persistence).
3. **Study Studio** (`/pomodoro/`, `/projects/study-studio/`):
   * Free zero-server focus canvas (24h Marathon, Pomodoro, Flowtime, Stopwatch), multi-widget workspace with Canva-style smart alignment snapping, IndexedDB media vault, Web Audio synth, pixel companions, and Firebase Spark sync.
   * **Status**: Indexing requested `2026-12-09`; Rich Results (`Breadcrumbs` + `Software Apps`) valid.
4. **MeghaVyuha** (`/projects/meghavyuha/`, repo `ParthKhansali/MeghaVyuha`, `https://meghavyuha.vercel.app`):
   * SIH 2026 probabilistic monsoon rainfall forecast error atlas built with Next.js, deck.gl, and MapLibre GL. Currently `"Discovered - currently not indexed"`.
5. **ARANYA** (`/projects/aranya/`, repo `ParthKhansali/Project-Aranya`, `https://project-aranya.vercel.app`):
   * CesiumJS 3D geospatial wildlife-conflict intelligence prototype for Uttarakhand forest corridors.
6. **ORVESS-PAT** (`/projects/orvess-pat/`):
   * Optical tracking simulation workbench under smoke, fog, and degraded visibility comparing CSRT/KCF classical trackers and shared perceptor setups. Currently `"Discovered - currently not indexed"`.
7. **Duke Memory** (`/projects/duke-memory/`, `/notes/duke-memory-volume-jumps/`, repo `ParthKhansali/Duke-Memory`):
   * Offline Android 13+ (API 33+, built against Android SDK 36) pure-Java utility (Apache-2.0, v5.1, `versionCode 6`) with zero Gradle, zero third-party SDKs, and zero internet permission. Remembers per-device Bluetooth A2DP media volume in `SharedPreferences` and guards against sudden upward multipoint reconnect/AVRCP spikes (`1.8s` reconnect window, downward-only correction, `559,344` tested combinations in `Rule.java`).
   * **Primary Search & Distribution Opportunity**: Long-tail high-intent Android pain (`"remember bluetooth volume per device android"`, `"disable absolute volume alternative"`, `"stop bluetooth volume jumps max"`), open-source/privacy users (`r/opensource`, `IzzyOnDroid`/`F-Droid`, `AlternativeTo`), and zero-Gradle Java curiosity (`Show HN`, `DEV.to`).

## 2. Live Search & Analytics Baseline (Observed 2026-12-14)

* **Google Search Console (`sc-domain:parthkhansali.tech`)**:
  * Top growing queries (`2026-12-14`): `/projects/netwich/` at `4` clicks / `644` impressions; `/notes/netwich-socket-pitfalls/` reached `40` impressions; `/notes/bond-wifi-ethernet-usb-tethering-macos-ip-bound-if/` reached `12` impressions.
  * Indexing progress: `11` indexed baseline (`2026-12-11`), plus `/projects/duke-memory/` and `/notes/duke-memory-volume-jumps/` inspected and indexing requested on `2026-12-14` (`HTTP 200`, `22` URLs in `sitemap.xml`).
  * **`/pomodoro/` live verification (`2026-12-11`)**: `URL is on Google` (`Page is indexed`), `2 valid items detected` in Rich Results Test, `FCP 100ms`, `LCP 100ms`, `CLS 0`, clean `H1 -> H2 -> H3` outline.
* **Google Analytics 4 (`a407135812p553088666` / `portfolio-2addd`)**:
  * 7-day baseline: `20` active users, `93` events, `23` views (`India: 13`, `United States: 5`, `Georgia: 1`, `Ireland: 1`). Note: `~1,500 daily syncs` documented on `/notes/study-studio-zero-server-architecture/` is strictly a theoretical Spark-tier quota capacity estimate, never current daily traffic.
* **IndexNow & Bing Webmaster Tools (`2026-12-11`)**:
  * Bing Sitemaps: `https://www.parthkhansali.tech/sitemap.xml` (`Success`, crawled `12/9/2026`, `19` URLs discovered, `0` errors).
  * IndexNow verification key file added at `public/e6c07c0af081d137f938aa97a1e04e68.txt` + `.env.local` (`INDEXNOW_KEY`) for instant INR 0 Bing/Yandex pings after deploy.

## 3. Channel Capabilities, Policies & Constraints

* **Persistent Brave CDP Auth Active (`~/.gemini/seo-brave-profile`, port `9235`)**:
  * **Google Search Console** (`sc-domain:parthkhansali.tech`)
  * **Google Analytics 4** (`a407135812p553088666`)
  * **Bing Webmaster Tools** (`parthkhansali.tech/`, sitemap `https://www.parthkhansali.tech/sitemap.xml` submitted `2026-12-09`)
  * **DEV Community** (`dev.to/parth_khansali`, verified live publish with `<link rel="canonical">`)
  * **Hashnode** (`parthkhansali.hashnode.dev`, created & verified live publish with CDN cover + `<link rel="canonical">`)
  * **Medium** (`medium.com/@parthkhansali`, verified live publish via import with `<link rel="canonical">`)
  * **LinkedIn** (`linkedin.com/in/parth-khansali/`, verified live publish with multi-image Study Studio carousel)
  * **X / Twitter** (`x.com/KhansaliParth`, verified live publish with `netwich-1440.jpg` screenshot; standard post cap `280` chars)
  * **Product Hunt** (`producthunt.com/@parth_khansali`, onboarding completed; Study Studio draft ID `1352634` ready with 3 landscape screenshots + tags + pricing + Maker comment, `Not scheduled` pending date lock / account warmup check)
  * **Reddit** (`reddit.com`, authenticated)
  * **Permanent Editorial System**: `growth/PERSONAL_BRAND.md`, `growth/VOICE_AND_STYLE.md`, `growth/PLATFORM_STRATEGY.md`, `growth/PUBLISHING_CHECKLIST.md`, plus global skill `parth-editorial-voice` (loaded by both `parth-growth-agent` and scheduled sidecars).
* **External Publishing Rules & Canonical Policy**:
  * Always publish canonical originals on `https://www.parthkhansali.tech/notes/<slug>/` FIRST, deploy, verify HTTP `200`, and wait before syndicating externally with explicit `canonical_url` / `originalArticleURL`.
  * **DEV.to & Hashnode**: Free official APIs (`DEVTO_API_KEY`, `HASHNODE_TOKEN`) or Brave CDP; always set canonical URL to `parthkhansali.tech`.
  * **Medium**: Use `"Import a story"` (`medium.com/p/import`) in Brave CDP so Medium injects a rel=canonical link automatically.
  * **Reddit**: Strictly human-in-the-loop compliance verified via live subreddit JSON rules (`2026-12-09` & `2026-12-14`):
    * `r/macos`: Rule 7 allows promotional posts **ONLY on Saturdays (UTC)** for established GitHub/App Store apps; Rule 8 explicitly bans bots.
    * `r/swift`: Rule V requires `< 5%` self-promotion and active helpful participation.
    * `r/AndroidApps`: Self-promotion and developer app feedback are banned (redirected to `r/droidappshowcase`); direct APK links banned.
    * `r/droidappshowcase`: Domain-guard restricts non-whitelisted personal domains (`parthkhansali.tech` moderated); `github.com` is approved and verified via `playscraper-bot`, with `Showcase` flair and <= 65 char titles.
    * `r/ShowYourApp`: Explicitly allows project showcase links (`Links Are Allowed`), `27k+` members.
    * `r/androiddev`: No app promo or tester recruitment; pure technical architecture/problem-solving discussions only (`Demonstrate Effort, Do Not Generate Content`).
    * `r/opensource`: Allows `Promotional` flair for OSI-licensed (`Apache-2.0`) repos, **however AutoModerator enforces a comment/submission karma gate that currently rejects `u/StrongCrazy3986` (`142` comment karma)**; revisit once karma increases.
    * `r/headphones`: Self-promotion disallowed.
    * Always inspect rules via Brave before drafting; disclose authorship transparently; never automate mass posting.
  * **YouTube (`youtube.com/@Its_Parth` / YouTube Studio)**:
    * Persistent Brave CDP session authenticated (`UCo1rkgMbeB07fR1_ibqdS1g`). Note YouTube Video Descriptions reject angled brackets (`<`, `>`).
  * **Directories & Hacker News**:
    * **Hacker News (`news.ycombinator.com`)**: Not yet logged in via Brave CDP; keep for genuine engineering/source-code `Show HN` launches once Parth signs in.
    * **IzzyOnDroid / F-Droid**: Strong zero-dependency open-source fit for Duke Memory (pure JDK 21 + SDK 36 `./build.sh`, Apache-2.0, zero tracking).
  * **IndexNow**: Enabled (`INR 0`) with static verification file `public/e6c07c0af081d137f938aa97a1e04e68.txt` and `INDEXNOW_KEY` in `.env.local`.
  * **PageSpeed API**: Unauthenticated calls hit daily quota `429`; resolves once free `PSI_API_KEY` is added to `.env.local`.

## 4. Execution Constraints & Safety Controls

* Budget limit: `INR 0` (zero paid plans, zero Firebase Blaze billing changes).
* Global pause switch: Set `"paused": true` in `growth/queue.json` or run `node scripts/seo/growth-run.mjs --pause`.
* Host requirement: Scheduled Antigravity automations execute locally on Parth's MacBook (`Asia/Kolkata` timezone) because they depend on local workspace files, `gh` CLI, and `~/.gemini/seo-brave-profile`.
