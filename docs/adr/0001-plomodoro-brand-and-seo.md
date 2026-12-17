# ADR 0001: Plomodoro Rebrand and Canonical SEO Strategy

- **Date**: 2026-12-17
- **Status**: Accepted

## Context

The interactive study workspace built on `/pomodoro/` was originally labeled "Study Studio". While "Study Studio" describes the workspace broadly, "Plomodoro" is a distinctive branded name that captures both "Pomodoro" and "timer" search intent with almost zero direct brand competition.

Moving routes or deleting legacy URLs right now would risk losing existing Search Console indexing, breaking bidirectional links with published engineering notes (`slug: "study-studio"`), and breaking build regression checks in `tests/project-counts.mjs`.

## Decision

1. **Canonical Route Preservation**: Keep `/pomodoro/` as the primary canonical web app route and keep `/projects/study-studio/` as the case-study slug so existing indexed URLs, sitemaps, and note cross-links remain stable.
2. **Product Rebrand to Plomodoro**: Rename the product across visible UI, navigation links (`SiteHeader`, `SiteFooter`, home bento card), browser title, page `H1`, guide sections, JSON-LD `WebApplication`, search index, and AI discovery files (`llms.txt`, `llms-full.txt`), keeping "Study Studio" in `alternateName` and provenance notes for continuity.
3. **Dedicated Social Share Card**: Add a statically generated `1200x630` OpenGraph card at `src/app/pomodoro/opengraph-image.tsx` instead of falling back to the personal bio card.
4. **Content Release Separation**: Ship technical and on-page SEO now, and defer publishing a new `src/data/notes.ts` post and external syndication until live UI screenshots of the update are verified.

## Consequences

- `localStorage` keys (`parth_study_studio_v6`) and Firestore collection schemas remain untouched so returning users lose zero history.
- Future updates (such as eye-health reminders) can cleanly build on `/pomodoro/` without creating duplicate-content routes.
