# ADR 0002: Activity-Aware Hydration Engine, Floating Inspectors, and Vector Companions

- **Date**: 2026-12-17
- **Status**: Accepted

## Context

Long focus sessions frequently lead to mild dehydration before users notice thirst. Pure clock-based water apps fail because fixed popups break flow state, while passive companion bubbles alone are easily missed. Simultaneously, widget setting popovers overlapped their live widgets, and low-resolution raster sprites looked blurry next to sharp `oneko`-style pixel ink outlines.

## Decision

1. **Strict Pomodoro Break Gating + Interactive Mascot Overlay (`useStudioStore.ts`, `HydrationNudgeOverlay.tsx`)**:
   - **Zero Mid-Focus Pomodoro Interrupts**: When the user runs scheduled Pomodoro focus blocks, the active-focus cap never interrupts mid-round. Break hydration triggers strictly when a focus round ends into a break (or when entering/sitting inside an active break phase after studying without sipping), clearing again once focus resumes.
   - **Long-Focus Gentle Cap**: In open-ended modes (`marathon`, `stopwatch`, `flowtime`), fire a gentle focus cap reminder after configurable unbroken focus minutes (`45m` default).
   - **Companion-Led Overlay**: Present an intentional focus card with the active companion sprite, visual 1-to-3 sip buttons (`+75`, `+150`, `+250`, Full Glass), eye-rest guidance during breaks, snooze (`20m`), and an explicit "Already hydrated" reset option.
2. **Non-Overlapping, Draggable & Clamped Setting Inspectors (`FloatingSettingPopover.tsx`, `StudioDialog.tsx`)**:
   - Portal widget popovers (`Style`, `Align`, `Clock Options`, `Hydration Target`) beside their widget anchor without resizing or covering the live widget, and keep headers draggable and strictly clamped inside viewport edges (`12px` margin).
   - Keep `StudioDialog` header-draggable inside the viewport so users can slide Settings sideways to preview background, font, or bottle changes underneath.
3. **Pixel-Crisp HD Upscaling with `oneko` Ink Outlines (`spriteUpscaler.ts`, `UpscaledSpriteImg.tsx`)**:
   - Preserve original hand-drawn animated GIFs for `totoro` (Nature Spirit), `miku` (Chibi Scholar), and `shimeji` rather than replacing them with simplified vector drawings.
   - Upscale each GIF frame-by-frame via discrete perceptual `Scale3x` (`AdvMAME3x`) pixel subdivision, facial/eye contrast rescue (`miku`), zero-blur `imageSmoothingEnabled = false` canvas rendering, and unbroken `#0f1014` pixelated outer contours matching `oneko` cat.
   - Expand `companionSimEngine.ts` and `RoamingCompanions.tsx` goal weights and dwell choreographies so `totoro` and `miku` showcase distinct roof perches, edge climbs, study poses, umbrella dances, ball chases, and Catbus sprints rather than repeating one motion.
4. **Floating Transparent Hydration Vessels (`HydrationBottleWidget.tsx`, `hydration.ts`)**:
   - Render 6 hand-drawn transparent interactive styles (`bottle`, progressive blooming `plant`, `tumbler`, `teacup`, `bowl`, `flask`) with 6 liquid palettes (`sky`, `matcha`, `sakura`, `amber`, `lavender`, `accent`) and selectable line contrast (`auto`, `chalk`, `ink`), configured inside Settings (`StudioCustomizerDialog`) and the Arrange-Mode `Style` popover (`WidgetAppearanceEditor`).

5. **Minimal First-Load Canvas, Shark Cat Universal Mascot & Watercolor Chibi Sanctuary (`WatercolorChibiArt.tsx`, `WateryProgressBar.tsx`, `MinimalHydrationEdge.tsx`)**:
   - Start with the floating Bottle widget hidden (`DEFAULT_WIDGETS` `visible: false`) and surface a quiet side droplet trigger (`MinimalHydrationEdge`) that expands on click, keeping new workspaces clean unless the user explicitly pins the vessel widget.
   - Replace hand-coded SVG spirit approximations with genuine transparent sepia-ink and watercolor sprite sheets (`public/spirits/{id}/{happy,parched,avatar}.png`), avatar rings (`public/frames/{id}.png`), and Discord-style scenic banners (`public/banners/{id}.jpg`).
   - Use **Shark Cat** (`shark-cat`) as the universal Plomodoro hydration mascot on break and focus-cap nudges (`HydrationNudgeOverlay`), celebrating completed goals ("Yay!") and auto-tucking cleanly while remaining collectible alongside the other 7 spirit bundles for profile customization.
   - Allow unbounded logging past 100% (up to `6000 ml`) on both bottle and bar while capping daily Dew XP at `150%` per day to prevent click spam, resetting daily ml cleanly at local midnight, and persisting equipped spirit cosmetics (`activeSpiritId`, `avatarFrameId`, `bannerId`, `profileEffectId`, `spiritLevel`, `unlockedSpiritCount`, `hydrationStreakDays`) to `studio_leaderboard` under owner-validated `firestore.rules`.

## Consequences

- `StudioPersistedState` adds backward-compatible `hydration` fields (`safeParseState` + multi-device `mergeStudioStates` + `dailyArchiveMl` compaction for Firestore byte safety).
- Signed-in leaderboard profiles render Discord-style cards with unlock-gated spirit avatars, frames, banners, and animated particle effects synced via `updateLeaderboardProfileCosmetics`.
