# Parth Khansali Portfolio

Personal engineering portfolio and interactive visitor lounge built with Next.js App Router, React 19, TypeScript, Cloud Firestore, and static HTML export (`output: "export"`).

**Live Site:** [parthkhansali.tech](https://www.parthkhansali.tech)

## Routes

- **`/`** - Interactive hero with falling ASCII code reveal, About bento grid, Experience scroll timeline, selected project showcase cards, and contact section.
- [Work](https://www.parthkhansali.tech/projects/) groups GEHU Connect, Netwich, Duke Memory, Study Studio, ARANYA, ORVESS-PAT and Meghavyuha by status.
- [Engineering notes](https://www.parthkhansali.tech/notes/) connect individual problems with the relevant project, including Bluetooth volume jumps, network timeouts, uploads, timer design and simulated tracking.
- [Resume](https://www.parthkhansali.tech/resume/) shares project facts, skills and leadership with the homepage. Browser print supports saving as PDF.
- [Study Studio](https://www.parthkhansali.tech/pomodoro/) includes focus timers, local media and optional account sync.
- **`/lounge/`** - Visitor pin board (notes and whiteboard sketches via Google Sign-In and Cloud Firestore) plus the CRT workstation (`arcade`, `chat`, `jam`, `cinema`).
- **`/privacy/`** & **`/terms/`** - Privacy policy and terms of use.

## Technical Stack

- **Framework**: Next.js 16 (App Router, static HTML export)
- **UI**: React 19, TypeScript, custom CSS token system (`src/app/globals.css`) with View Transitions radial dark/light theme switching (`src/components/ui/ThemeToggle.tsx`)
- **Backend Services**: Firebase Authentication (Google provider with popup + redirect fallback) and Cloud Firestore (`lounge_messages`, constrained by `firestore.rules`)
- **SEO & Discovery**: Unified `@graph` JSON-LD (`ProfilePage`, `Person`, `WebSite`, `SoftwareApplication`, `BreadcrumbList`), dynamic 1200x630 OpenGraph image, XML sitemap, `robots.txt`, `manifest.webmanifest`, `/llms.txt`, and `/llms-full.txt`

## Local Development

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Verify formatting and static export builds:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Subpath static build check (used for `/parthkhansali.tech` Pages compatibility):

```bash
BASE_PATH=/parthkhansali.tech npm run build
```

## License

Code in this repository is copyright Parth Khansali. Personal bio copy, project screenshots, and resume documents belong to the author.
