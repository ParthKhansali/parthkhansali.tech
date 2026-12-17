# Project Context: Parth Khansali Portfolio

A technical portfolio and interactive visitor lounge built with Next.js App Router, React 19, TypeScript, and Cloud Firestore.

## Architecture

- **Framework**: Next.js 16 (App Router) with static HTML export (`output: "export"`).
- **Styling**: Vanilla CSS tokens in `src/app/globals.css`. Strict near-black cyber-palette with electric emerald (`#00ef4e`) and cyan (`#00cbf0`) accents.
- **Typography**: Plus Jakarta Sans for the display, body and mono variables.
- **Deployments**:
  - **GitHub Pages**: `https://parthkhansali.github.io/parthkhansali.tech/` (automated via `.github/workflows/deploy.yml` with `BASE_PATH=/parthkhansali.tech` and `withBasePath` helper in `src/data/site.ts`).
  - **Production Custom Domain**: `https://www.parthkhansali.tech` (Vercel deployment).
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
- `/resume` (`src/app/resume/page.tsx`): Printable HTML overview using shared projects, skills, leadership and education. The retired PDF remains offline.
- `/lounge` (`src/app/lounge/page.tsx`):
  - **The Visitor Board**: 3-column corkboard masonry gallery of visitor notes and whiteboard sketches, with scotch tape accents, organic tilts, and heart counters.
  - **Pin Modal**: Tabbed drawer for writing notes and drawing on an interactive canvas, integrated with Google Sign-in.
  - **Retro CRT Cyber Workstation**: Beveled CRT monitor with scanlines, curvature, and physical controls (power toggle with green LED, VHF dial knob, degauss button) housing 4 interactive apps: `arcade.exe` (Snake, Pong, Reflex), `live_chat.net`, `jam_beats.wav`, and `cinema_feed.mp4`.
- `/pomodoro` (`src/app/pomodoro/page.tsx`):
  - **Plomodoro (formerly Study Studio)**: Interactive browser Pomodoro, Flowtime, Marathon, and Stopwatch workspace integrated with Tailwind v4 utilities (no Preflight) and OFL fonts scoped to `src/app/pomodoro/layout.tsx`, with a dedicated OpenGraph card at `src/app/pomodoro/opengraph-image.tsx`.
  - **Minimal Edge Hydration, Shark Cat Nudge & Watercolor Chibi Profile Sets (`src/lib/studio/hydration.ts`, `WatercolorChibiArt.tsx`, `WateryProgressBar.tsx`, `MinimalHydrationEdge.tsx`, `HydrationBottleWidget.tsx`, `HydrationNudgeOverlay.tsx`, `AccountLeaderboardDialog.tsx`)**: Default workspaces keep the canvas clutter-free with a compact side water droplet icon (`MinimalHydrationEdge`, expandable on click) while pinning the full floating vessel widget (`HydrationBottleWidget`) remains optional. **Shark Cat** serves as Plomodoro's universal hydration mascot during break transitions and long unbroken sessions, celebrating completed goals and auto-tucking cleanly. Intake can be logged or scrubbed freely past 100% (`up to 6000 ml`) with midnight daily rollover, bounded daily Dew XP (`up to 150%/day`), spirit level progression, and unlockable watercolor spirit bundles (`oak-dryad`, `shark-cat`, `star-bunny`, `bonsai-frog`, `ember-dragon`, `grove-serpent`, `mist-kirin`, `ocean-whale`) that customize Discord-style `studio_leaderboard` profile cards with matching transparent PNG spirits, avatar frames, scenic banners, and card effects. Original `totoro`, `miku`, and `shimeji` GIFs remain upscaled frame-by-frame via discrete `Scale3x` pixel subdivision and `oneko`-style pixelated black contours.
  - The workspace guide has a stacked intro and two-column links. The portfolio's `.section-head` and default three-column `.trail-row` can collapse guide text. Keep shortcuts inside the visible studio. On short phones the default layout leaves out the quote when timer controls need the space. Explicit mobile placements still win.
  - For a layout change run `node tests/studio-canvas.mjs`, `npm run build` and `node tests/studio-browser-e2e.mjs` (Brave on macOS). These check timer button hit targets, guide widths on either side of 900px, and Space on FAQ summaries.
  - **Focus Engine**: 24-hour Marathon, Pomodoro, Flowtime with earned breaks, and Stopwatch backed by drift-free timestamps (`localStorage`).
  - **Privacy Vault (`study-studio-vault-v1`)**: IndexedDB storage for custom uploaded backgrounds, audio files, companion sprites, and user fonts (zero server uploads).
  - **Low-Load Cloud Sync & Community**: Optional Google Sign-in persists per-UID settings (`studio_profiles`) with 1 read on login and 30s dirty-hash debounced writes, tracks usage across 4-shard counters (`studio_metrics`), unlocks an opt-in Top-25 leaderboard (`studio_leaderboard`), and offers below-the-fold GPay/UPI support (`parthkhansali@okaxis`).
  - **Audio, Science & Companions**: Synthesized Web Audio noise/chimes (`soundEngine` including gentle droplet cues), Active Recall post-session prompts, 16-week focus & hydration analytics, Film Mode (`H`), Fullscreen (`F` / `Shift+F`), and interactive roaming companions.
  - **Architecture Records**: See `docs/adr/0001-plomodoro-brand-and-seo.md` and `docs/adr/0002-hydration-engine-and-paper-craft-ui.md`.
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


## Portfolio interactions

The command menu in SiteHeader supports arrow keys, Enter, Escape and focus return. Say hi goes to contact. CopyEmail is the only contact action that writes to the clipboard. SoundToggle uses the pk-interface-sound preference. Keep it opt-in. Use interfaceSound.ts for short synthesized feedback, release audio on hide and idle, and leave Studio and the lounge audio controls alone. SpotlightCardListener scopes pointer updates to the hovered surface and respects reduced motion and performance mode. Test mobile widths, keyboard focus and muted startup before publishing.

## Duke Memory for Android and Mac (December 2026)

- The sibling Duke-Memory checkout owns the Android and Mac source. Begin with its AGENTS.md, CONTEXT.md and docs/RESEARCH.md. Public repository https://github.com/ParthKhansali/Duke-Memory and install page https://github.com/ParthKhansali/Duke-Memory/releases/latest. The APK belongs in GitHub Releases, never in this website repository.
- `src/data/duke.ts` is the source for the visible version, GitHub URLs, launcher icon, share card and screenshots. `src/data/projects.ts` supplies the case study, status, description, search title, platform and download links. Keep the slug `duke-memory` and the stable latest-release link. Keep user device readings in the private Android handoff.
- For an update, replace the connected, disconnected, device list and settings emulator screenshots in `public/shots/duke-{connected,idle,devices,settings}.png` with the latest Android captures. Keep the portrait ratio (369 x 820) and the full-bleed square icon at `public/shots/duke-icon.png`. Check alt text against the new screens. `src/components/ui/DukePreview.tsx` uses two images for linked project tiles, and four full-size links with native mobile scroll snap on the detail page. Use `withBasePath` for displayed assets on the GitHub Pages mirror.
- `src/app/projects/[slug]/page.tsx` generates the canonical case study, including the release and source links. `src/app/shots/duke-memory.png/route.tsx` generates a 1200 x 630 share image from the icon and the connected capture at build time. Inspect `out/shots/duke-memory.png` before publishing. Keep canonical, Open Graph, Twitter and JSON-LD URLs on www even on the mirror. `src/lib/seo.ts` supplies the SoftwareApplication version, links, license and screenshots. `src/app/sitemap.ts` enumerates projects. Update substantive route timestamps in `src/data/site.ts` and discovery text in `public/llms.txt` and `public/llms-full.txt`.
- The original 19% to 88% jump was observed on a Mac. The 4 to 13 to 4 result used the Android emulator system slider with a simulated headset. Check the sibling Android test record before changing these figures. Never imply measured battery savings, prevention of all bursts, broad hardware verification or medical protection. The Mac app lives under macos/ in the same public repository. It has its own mac-v release tag. Keep the Android APK on the latest-release URL. Use the Mac workExample node and #mac section for its version, release and simulated preview in public/shots/duke-mac.png. The Mac ZIP is for Apple silicon and is currently ad hoc signed and unnotarized. Keep the Mac and Android editions under one project. Android 5.1.2 asks for Nearby devices on first launch. Notifications are optional in Settings. Link the Android permission guide and free Mac source build from the case study. A notarization script exists, but the public ZIP still has no ticket.
- Run lint on edited files and `npm run build`. Postbuild checks the project count, release version, share image, screenshot links and metadata. Inspect the gallery at phone and desktop widths. Check the Pages deployment independently from Vercel, including https://www.parthkhansali.tech/projects/duke-memory/, the work index, homepage and share card. Leave unrelated growth logs and drafts alone.

### Project totals

The project list in src/data/projects.ts supplies the homepage stats, build heading, Work index and detail-page totals. Derive status counts from project.tier. Never type project counts into copy or animate the project stats. npm run build also runs tests/project-counts.mjs against the exported pages. If the wording or markup changes, keep the regression check aligned.


## Portfolio consistency, December 14, 2026

- `src/data/projects.ts` drives project counts, public summaries, release names, and project links. Update `src/data/portfolioContent.ts` for skills, workbench, history and bugs. Link each new project from a relevant skill. The printable resume in `src/app/resume` shares that data and falls back to the summary if a project has no custom contribution in `src/data/resume.ts`. Use the existing public contact fields. Do not restore the old private PDF.
- The owner confirmed Model UN outreach to 15+ schools and 5 colleges. The shared phrase lives in `src/data/site.ts`. Keep both llms files aligned with the homepage, leadership timeline and printable resume.
- `src/data/notes.ts` stores each article, project slug and publication and revision times. The corresponding project automatically lists every related article. The sitemap uses the note's own timestamp. Keep new writing linked with projectSlug and avoid manually hardcoding article URLs in project definitions.
- `src/data/search.ts` generates a compact index for the command menu. Check search on desktop and mobile. The full-screen timer has its own shortcuts. Leaderboard sharing starts off. Signed-in workspace data can sync while custom uploads stay on the device.
- The Duke 5.1 page and note cover the waveform, manual Reduce motion setting and adding paired devices without a scan. The My devices capture uses a test fixture. Never publish user Bluetooth identities. Confirm visible gallery, image schema, article navigation, leadership, site search, and print layout after npm run build.
