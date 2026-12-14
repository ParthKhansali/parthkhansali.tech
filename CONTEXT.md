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
- `/projects` (`src/app/projects/page.tsx`): Full project index from `src/data/projects.ts`.
- `/projects/[slug]` (`src/app/projects/[slug]/page.tsx`): Dedicated deep-dive folio for each project (GEHU Connect, Netwich, Duke Memory, Study Studio, ARANYA, ORVESS-PAT, Meghavyuha).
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
- `src/data/duke.ts` is the source for the visible version, GitHub URLs, launcher icon, share card and screenshots. `src/data/projects.ts` supplies the case study, status, description, search title, platform and download links. Keep the slug `duke-memory` and the stable latest-release link. Keep user device readings in the private Android handoff.
- For an update, replace the connected, disconnected and settings emulator screenshots in `public/shots/duke-{connected,idle,settings}.png` with the latest Android captures. Keep the portrait ratio (369 x 820) and the full-bleed square icon at `public/shots/duke-icon.png`. Check alt text against the new screens. `src/components/ui/DukePreview.tsx` uses two images for linked project tiles, and three full-size links with native mobile scroll snap on the detail page. Use `withBasePath` for displayed assets on the GitHub Pages mirror.
- `src/app/projects/[slug]/page.tsx` generates the canonical case study, including the release and source links. `src/app/shots/duke-memory.png/route.tsx` generates a 1200 x 630 share image from the icon and the connected capture at build time. Inspect `out/shots/duke-memory.png` before publishing. Keep canonical, Open Graph, Twitter and JSON-LD URLs on www even on the mirror. `src/lib/seo.ts` supplies the SoftwareApplication version, links, license and screenshots. `src/app/sitemap.ts` enumerates projects. Update substantive route timestamps in `src/data/site.ts` and discovery text in `public/llms.txt` and `public/llms-full.txt`.
- The original 19% to 88% jump was observed on a Mac. The 4 to 13 to 4 result used the Android emulator system slider with a simulated headset. Check the sibling Android test record before changing these figures. Never imply measured battery savings, prevention of all bursts, broad hardware verification or medical protection. The private Mac utility has no public release here.
- Run lint on edited files and `npm run build`. Postbuild checks the project count, release version, share image, screenshot links and metadata. Inspect the gallery at phone and desktop widths. Check the Pages deployment independently from Vercel, including https://www.parthkhansali.tech/projects/duke-memory/, the work index, homepage and share card. Leave unrelated growth logs and drafts alone.

### Project totals

The project list in src/data/projects.ts supplies the homepage stats, build heading, Work index and detail-page totals. Derive status counts from project.tier. Never type project counts into copy or animate the project stats. npm run build also runs tests/project-counts.mjs against the exported pages. If the wording or markup changes, keep the regression check aligned.
