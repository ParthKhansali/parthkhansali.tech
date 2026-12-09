# Mandatory Pre-Publication Editorial Gate

Before publishing or scheduling ANY article, post, changelog, or community comment, run this check line by line. If a draft fails two or more checks, revise before hitting Publish.

1. **Duplicate Guard**: Verify `growth/published.json` and the live target profile so nothing gets posted twice. Use in-place edits (`.../edit`) when upgrading existing live posts.
2. **Real Hook Check**: Does the opening sentence come from genuine curiosity, a real bug, or a relatable problem instead of `"I'm excited to share"` or `"1. Direct answer:"`?
3. **Human Voice Audit**: Read it mentally out loud. Do sentence lengths vary naturally? Are contractions used naturally? Would Parth actually say this out loud to a friend in CS?
4. **AI Slop Scrub**: Confirm zero em dashes (`—`), zero en dashes (`–`), straight quotes (`'`, `"`) only, zero banned marketing phrases (`game-changing`, `seamlessly`, `testament`, `cutting-edge`, `dive in`).
5. **Factual & Honesty Gate**: Every metric, dependency, screenshot, and limitation matches verified repo facts (`src/data/projects.ts`, `src/data/notes.ts`, `gh repo list`, live checks). Prototype/honest limits are stated cleanly.
6. **Curiosity & Shareability**: Does the post teach a non-obvious mechanism, surface a surprising failure mode, or show a clean before/after / trade-off worth bookmarking?
7. **Platform Fit**: Adapted specifically for the target platform (Medium = narrative; DEV/Hashnode = architecture + code; LinkedIn = concise builder insights; Reddit = informal peer discussion + explicit disclosure).
8. **Visual Verification**: At least one real screenshot/diagram attached cleanly (uploaded as a real image, not a dead `blob:` URL or generic OG card), **visually inspected after upload** so lead frames match platform aspect ratios (wide landscape first on Product Hunt/blogs, never a narrow portrait screenshot first).
9. **SEO & Canonical Verification**: External blog syndications carry `canonical_url` / original article attribution pointing back to `https://www.parthkhansali.tech/...` once the portfolio route is live `HTTP 200`.
10. **Cost & Compliance**: INR 0 spend, zero Firebase billing/rules changes, subreddit rules checked and respected, no secrets or credentials exposed anywhere.
