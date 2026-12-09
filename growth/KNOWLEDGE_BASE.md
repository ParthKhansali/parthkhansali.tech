# Parth Khansali Autonomous Growth Knowledge Base

Internal operations memory for SEO, AEO, GEO, technical publishing, and organic community growth. Kept strictly outside public web routes (`src/app/`, `public/`). Contains zero passwords, tokens, cookies, or private credentials.

## 1. Identity & Verified Portfolio Projects

* **Person / Entity**: Parth Khansali (`@ParthKhansali`, B.Tech CSE 2024 to 2028 at Graphic Era Hill University, Dehradun, India; Director General of GEHU Model UN Club).
* **Canonical Website**: `https://www.parthkhansali.tech/` (Next.js static export hosted cleanly on Vercel + GitHub Pages mirror; `/robots.txt`, `/sitemap.xml`, `/llms.txt` live).
* **Verified Public Profiles**:
  * GitHub: `https://github.com/ParthKhansali` (9 public repos, active maintainer)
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

## 2. Live Search & Analytics Baseline (Observed 2026-12-09)

* **Google Search Console (`sc-domain:parthkhansali.tech`)**:
  * Last 3 months: `5` clicks, `459` impressions, `1.1%` CTR, avg position `4.7`.
  * Top queries: `netwich` (`347` impr, `2` clicks, pos `3.8`), `gehu notes` (`3` impr, `0` clicks, pos `9.7`), `geospatial hackathon` (`2` impr, `0` clicks, pos `15.0`).
  * Indexing baseline (`12/4/26`): `11` indexed, `8` not indexed (`4` expected redirects `http/non-www/trailing-slash`, `4` `"Discovered - currently not indexed"`: `/notes/netwich-socket-pitfalls/`, `/projects/meghavyuha/`, `/projects/orvess-pat/`, `/terms/`).
  * Sitemap: `https://www.parthkhansali.tech/sitemap.xml` (`Success`, `18` URLs).
* **Google Analytics 4 (`a407135812p553088666` / `portfolio-2addd`)**:
  * 7-day baseline: `12` active users, `56` events, `14` views (`India: 9`, `United States: 2`, `Ireland: 1`).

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
  * **Reddit**: Strictly human-in-the-loop compliance verified on `2026-12-09`:
    * `r/macos`: Rule 7 allows promotional posts **ONLY on Saturdays (UTC)** for established GitHub/App Store apps; Rule 8 explicitly bans bots.
    * `r/swift`: Rule V requires `< 5%` self-promotion and active helpful participation.
    * Always inspect rules via Brave before drafting; disclose authorship transparently; never automate mass posting.
  * **IndexNow**: Blocked cleanly until `/<key>.txt` static verification file is added.
  * **PageSpeed API**: Unauthenticated calls hit daily quota `429`; resolves once free `PSI_API_KEY` is added to `.env.local`.

## 4. Execution Constraints & Safety Controls

* Budget limit: `INR 0` (zero paid plans, zero Firebase Blaze billing changes).
* Global pause switch: Set `"paused": true` in `growth/queue.json` or run `node scripts/seo/growth-run.mjs --pause`.
* Host requirement: Scheduled Antigravity automations execute locally on Parth's MacBook (`Asia/Kolkata` timezone) because they depend on local workspace files, `gh` CLI, and `~/.gemini/seo-brave-profile`.
