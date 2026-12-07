# ADR 0001: Study Studio (/pomodoro/) Integration into Portfolio

## Context

The standalone Pomodoro & Study Studio codebase needed to run inside the existing Next.js 16 App Router static-export portfolio (`parthkhansali.tech`) as a full-featured, SEO-indexed route (`/pomodoro/`) accessible right next to `Lounge` in the top navigation bar, without changing the rest of the portfolio's UI, CSS bundle, font payload, or core web vitals.

## Decisions

1. **Scoped Tailwind v4 without Preflight**: Imported `tailwindcss/theme.css` (`layer(theme)`) and `tailwindcss/utilities.css` inside `src/components/studio/studio.css`, keeping portfolio `src/app/globals.css` untouched (`Zero` single-word utility collisions were verified). Studio base resets stay scoped under `.studio-root`.
2. **OFL Fonts via `next/font/google` in `/pomodoro/layout.tsx`**: Replaced the demo-licensed `MaikyRetroDemo-Regular.otf` asset with open-source `Syne` alongside `Outfit`, `Inter`, `Fredoka`, `Instrument_Serif`, `DM_Serif_Display`, and `JetBrains_Mono`. Fonts load only on `/pomodoro/` via CSS custom properties, preserving the `@font-choice` union ID `"maiky-retro"` so existing `localStorage` profiles continue parsing cleanly.
3. **Stage-Bounded Canvas + Seamless Header Clearance**: Wrapped the studio workspace in `.studio-stage-shell` (`100dvh` on desktop, `min-height: 100svh` on mobile) so `BackgroundLayer`, `RoamingCompanions`, and `StudioDock` never leak over the below-the-fold guide or `<SiteFooter />`. Pushed default top widgets (`clock-primary`, `quote`, `battery`, mobile canvas) down below `.site-header`, and auto-hide `.site-header` during Film Mode (`H`) and Fullscreen (`F` / `Shift+F`) via `<html data-studio-film="true">`.
4. **Deterministic SSR & Local-Only Privacy**: Removed the artificial `420ms` boot delay and guarded `ClockWidget`, `StatsMiniWidget`, `ScienceAnalyticsDialog`, and `StudyStudio` daily rollups so static pre-rendered HTML hydrates cleanly in any timezone. User preferences, tasks, and logs stay in `localStorage`, while uploaded backgrounds, audio, companions, and fonts stay privately in browser `IndexedDB` (`study-studio-vault-v1`) with explicit `QuotaExceededError` handling.
5. **Slow-Device & Motion Adaptation**: `BackgroundLayer` switches autoplaying scene videos to `preload="metadata"` and static poster stills when `prefers-reduced-motion` or `html[data-perf="lite"]` is active. `RoamingCompanions` pauses ticks when `document.hidden` and throttles simulation frequency in lite mode. `SpotlightCardListener` ignores clicks and pointer movement inside `.studio-root`, and `soundEngine.dispose()` cleans up Web Audio nodes on unmount.

## Consequences

- Zero impact on `/`, `/projects/`, `/resume/`, `/notes/`, or `/lounge/` typography or layout.
- `/pomodoro/` is pre-rendered, indexable (`WebApplication` + `BreadcrumbList` + `WebPage` JSON-LD, sitemap entry, readable mode guide & FAQ), and interactive at first paint.
