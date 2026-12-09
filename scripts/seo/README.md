# External SEO, AEO & GEO Automation (`seo-ops.mjs`)

Reusable toolkit allowing automated inspections, sitemap updates, indexing requests, Core Web Vitals checks, structured data validation, and analytics reporting for `parthkhansali.tech` using official APIs where supported and the persistent Brave CDP profile (`~/.gemini/seo-brave-profile`) where no official API exists.

## Commands

Run from `/Users/parth/Developer/Website`:

```bash
node scripts/seo/seo-ops.mjs status
node scripts/seo/seo-ops.mjs gsc-sitemaps
node scripts/seo/seo-ops.mjs gsc-inspect https://www.parthkhansali.tech/pomodoro/ --request-indexing
node scripts/seo/seo-ops.mjs ga4-report 7
node scripts/seo/seo-ops.mjs pagespeed https://www.parthkhansali.tech/pomodoro/ mobile
node scripts/seo/seo-ops.mjs rich-results https://www.parthkhansali.tech/pomodoro/
node scripts/seo/seo-ops.mjs bing
node scripts/seo/seo-ops.mjs live-aeo https://www.parthkhansali.tech/pomodoro/
```

## Persistent Browser Profile

- Profile path: `~/.gemini/seo-brave-profile` (outside the git repository).
- CDP port: `9235`.
- Because Brave encrypts cookies on disk via macOS Keychain ("Brave Safe Storage"), closing Brave or restarting your laptop preserves your signed-in Google and Microsoft sessions across future runs until normal provider session expiration.
- Never extract cookies or commit credentials to git.

## Upgrading Operations From Browser UI to Official Headless APIs

| Integration | With Official Key / Service Account | Without Extra Keys (Current Setup) |
| --- | --- | --- |
| Search Console Sitemaps & Inspect (read) | Google Service Account JSON (`GOOGLE_SEO_SA_KEY`) | Works via authenticated Brave CDP |
| Search Console Request Indexing | No Google API exists for non-job/non-livestream URLs | Works via authenticated Brave CDP (stops cleanly if CAPTCHA appears) |
| Google Analytics 4 | Google Analytics Data API v1beta (`GOOGLE_SEO_SA_KEY`) | Works via authenticated Brave CDP |
| PageSpeed Insights | Google Cloud API key (`PSI_API_KEY`, 25k/day free) | Falls back to `pagespeed.web.dev` via Brave CDP |
| Bing Webmaster Tools | Bing API Key (`BING_WEBMASTER_API_KEY`) | Requires one-time Bing sign-in in Brave CDP |
| IndexNow | Requires hosted `/<key>.txt` file on `parthkhansali.tech` + `INDEXNOW_KEY` | Ready in script once key file is deployed |
| Google Rich Results Test & Live AEO/GEO | Browser CDP + live `curl` HTTP checks | Works out of the box |
