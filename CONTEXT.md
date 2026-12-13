# Project Context: Parth Khansali Portfolio

A technical portfolio and interactive visitor lounge built with Next.js App Router, React 19, TypeScript, and Cloud Firestore.

## Architecture

- **Framework**: Next.js 16 (App Router) with static HTML export (`output: "export"`).
- **Styling**: Vanilla CSS tokens in `src/app/globals.css`. Strict near-black cyber-palette with electric emerald (`#00ef4e`) and cyan (`#00cbf0`) accents.
- **Typography**: Plus Jakarta Sans (`--font-display`, `--font-body`) and JetBrains Mono (`--font-mono`).
- **Deployments**:
  - **GitHub Pages**: `https://parthkhansali.github.io/parthkhansali.tech/` (automated via `.github/workflows/deploy.yml` with `BASE_PATH=/parthkhansali.tech` and `withBasePath` helper in `src/data/site.ts`).
  - **Production Custom Domain**: `https://parthkhansali.tech` (Vercel deployment).
- **Theme & UI**:
  - Full Light and Dark modes (`html.dark` / `html:not(.dark)`) with View Transitions feathered radial wave toggle (`src/components/ui/ThemeToggle.tsx`).
  - Consistent monochrome stroke SVG icon set (`src/components/ui/Icons.tsx`).
  - Custom vertical side scrollbar (`ScrollProgress`), with native browser scrollbars hidden.

## Key Routes & Features

- `/` (`src/app/page.tsx`):
  - Hero with organic falling ASCII code rain and smooth cosine falloff.
  - Floating pill navigation with active sliding indicator.
  - Interactive Project Showcase stack with embedded live preview frames and custom circular cursor badge (`OPEN TO EXPLORE`).
  - Centered Experience Timeline with scroll-driven progression line and glowing head.
  - Bento About grid with live IST clock and counted metrics.
  - Connect section with magnetic reach-out actions.
- `/projects` (`src/app/projects/page.tsx`): Index of all 5 builds.
- `/projects/[slug]` (`src/app/projects/[slug]/page.tsx`): Dedicated deep-dive folio for each project (GEHU Connect, Netwich, Study Studio, ARANYA, ORVESS-PAT, Meghavyuha).
- `/resume` (`src/app/resume/page.tsx`): Resume temporarily removed while new builds and milestones are in progress (`updating soon` status page).
- `/lounge` (`src/app/lounge/page.tsx`):
  - **The Visitor Board**: 3-column corkboard masonry gallery of visitor notes and whiteboard sketches, with scotch tape accents, organic tilts, and heart counters.
  - **Pin Modal**: Tabbed drawer for writing notes and drawing on an interactive canvas, integrated with Google Sign-in.
  - **Retro CRT Cyber Workstation**: Beveled CRT monitor with scanlines, curvature, and physical controls (power toggle with green LED, VHF dial knob, degauss button) housing 4 interactive apps: `arcade.exe` (Snake, Pong, Reflex), `live_chat.net`, `jam_beats.wav`, and `cinema_feed.mp4`.
- `/pomodoro` (`src/app/pomodoro/page.tsx`):
  - **Study Studio**: Interactive browser workspace integrated with Tailwind v4 utilities (no Preflight) and OFL fonts scoped to `src/app/pomodoro/layout.tsx`.
  - **Focus Engine**: 24-hour Marathon, Pomodoro, Flowtime with earned breaks, and Stopwatch backed by drift-free timestamps (`localStorage`).
  - **Privacy Vault (`study-studio-vault-v1`)**: IndexedDB storage for custom uploaded backgrounds, audio files, companion sprites, and user fonts (zero server uploads).
  - **Low-Load Cloud Sync & Community**: Optional Google Sign-in persists per-UID settings (`studio_profiles`) with 1 read on login and 30s dirty-hash debounced writes, tracks usage across 4-shard counters (`studio_metrics`), unlocks an opt-in Top-25 leaderboard (`studio_leaderboard`), and offers below-the-fold GPay/UPI support (`parthkhansali@okaxis`).
  - **Audio, Science & Companions**: Synthesized Web Audio noise/chimes (`soundEngine`), Active Recall post-session prompts, 16-week focus heatmap, Film Mode (`H`), Fullscreen (`F` / `Shift+F`), 9:16 Reels framing guide (`9`), and interactive roaming companions.
- `/wall`: Automatically redirects to `/lounge`.
- `/privacy` & `/terms`: Accessible legal policies matching modern web standards.

## Database & Services

- **Firebase Auth & Firestore**:
  - Project: `portfolio-2addd`
  - Collection: `lounge_messages` (read by anyone, created by authenticated Google users, validated by `firestore.rules`).
  - Client Config & Singleton: `src/lib/firebaseConfig.ts`, `src/lib/firebase.ts`.
  - Authentication & LocalStorage Sync: `src/lib/lounge.ts` (Google popup sign-in with redirect fallback via `completeGoogleRedirect`).
  - Security Headers: `vercel.json` uses `Cross-Origin-Opener-Policy: same-origin-allow-popups` so Firebase OAuth popups communicate cleanly on `parthkhansali.tech`.

## SEO & AI Discoverability

- Fully crawlable static HTML for every route.
- JSON-LD Schema.org graphs (`Person`, `WebSite`, `ProfilePage`, `SoftwareApplication`, `BreadcrumbList`).
- Dynamic 1200x630 OpenGraph and Twitter cards (`src/app/opengraph-image.tsx`).
- Automatic XML Sitemap (`src/app/sitemap.ts`) and Robots (`src/app/robots.ts`).
- AI Agent discovery endpoints: `/llms.txt` and `/llms-full.txt`.


## Duke Memory, Android utility (added December 2026)

- The sibling Duke-Memory checkout owns the Android source. Begin with its AGENTS.md, CONTEXT.md and docs/RESEARCH.md. Public repository https://github.com/ParthKhansali/Duke-Memory and install page https://github.com/ParthKhansali/Duke-Memory/releases/latest. The APK belongs in GitHub Releases, never in this website repository.
- src/data/projects.ts supplies the case study, links, status, SEO title, summary, Android version and SoftwareApplication data. The slug is duke-memory. src/app/projects/[slug]/page.tsx generates the canonical route on static export. src/lib/seo.ts builds the graph, src/app/sitemap.ts enumerates projects, src/data/site.ts owns substantive route edit dates. Update public/llms.txt and public/llms-full.txt manually if public facts change.
- src/components/ui/DukePreview.tsx displays two uncropped portrait captures on the homepage, work index and detail page. Keep public/shots/duke-connected.png and duke-idle.png in sync with the Android docs images. Include alt text, the emulator qualification and both light and dark surfaces. Check the .duke-preview rules in src/app/globals.css and use withBasePath for both hosts.
- The originating 19% to 88% jump was observed on a Mac. The v4.0 result (4 to 13 to 4) used the Android system slider with a simulated device identity. The light capture shows Android step 5 and a starting target of 1 on an upgraded profile. The Android repo documents the pin, tile, autoplay and battery tradeoffs. Keep the latest-release URL stable. Never imply measured battery savings, prevention of all bursts, hardware verification or medical protection. The private Mac utility has no public release here.
- Verify npm run build, lint edited files, inspect out/projects/duke-memory/index.html, sitemap, image paths and project counts. Push only intended files. Check the Pages action and the canonical Vercel site separately. Verify https://www.parthkhansali.tech/projects/duke-memory/ plus the index and homepage. Leave unrelated growth logs and working drafts alone.

### Project totals

The project list in src/data/projects.ts supplies the homepage stats, build heading, Work index and detail-page totals. Derive status counts from project.tier. Never type project counts into copy or animate the project stats. npm run build also runs tests/project-counts.mjs against the exported pages. If the wording or markup changes, keep the regression check aligned.
