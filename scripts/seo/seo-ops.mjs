#!/usr/bin/env node
/**
 * Persistent External SEO, AEO & GEO Operations CLI
 * Uses official REST APIs (with JWT/API keys when configured) and falls back cleanly
 * to the persistent Brave CDP profile at ~/.gemini/seo-brave-profile for UI-only tasks
 * like Search Console "Request Indexing" and Rich Results Test.
 *
 * Zero external npm dependencies required (Node >= 22 + system curl + Brave Browser).
 */

import { execFileSync, spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BRAVE_PATH = "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser";
const CDP_PORT = Number(process.env.SEO_CDP_PORT || 9235);
const PROFILE_DIR =
  process.env.SEO_BRAVE_PROFILE ||
  path.join(os.homedir(), ".gemini", "seo-brave-profile");
const SA_KEY_PATH =
  process.env.GOOGLE_SEO_SA_KEY ||
  path.join(os.homedir(), ".gemini", "seo-credentials", "google-seo-sa.json");

const SITE_ORIGIN = "https://www.parthkhansali.tech";
const GSC_RESOURCE = "sc-domain:parthkhansali.tech";
const GA4_PROPERTY_ID = "553088666";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadLocalEnv() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

const LOCAL_ENV = loadLocalEnv();
const envOf = (k) => process.env[k] || LOCAL_ENV[k] || "";

function curlJson(url, opts = {}) {
  const args = ["-sS", "--max-time", String(opts.timeoutSec || 45), "-w", "\n%{http_code}"];
  if (opts.method) args.push("-X", opts.method);
  for (const [k, v] of Object.entries(opts.headers || {})) {
    args.push("-H", `${k}: ${v}`);
  }
  if (opts.body !== undefined) {
    args.push("--data-raw", typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body));
  }
  args.push(url);
  const raw = execFileSync("curl", args, { encoding: "utf8" });
  const lastNl = raw.lastIndexOf("\n");
  const bodyStr = lastNl >= 0 ? raw.slice(0, lastNl) : raw;
  const status = Number(lastNl >= 0 ? raw.slice(lastNl + 1).trim() : 0);
  let json = null;
  try {
    json = JSON.parse(bodyStr);
  } catch {}
  return { status, text: bodyStr, json };
}

function curlText(url) {
  return execFileSync("curl", ["-sSL", "--max-time", "20", "-w", "\n%{http_code}", url], {
    encoding: "utf8",
  });
}

async function fetchLocalJson(url) {
  const savedProxy = {
    http_proxy: process.env.http_proxy,
    https_proxy: process.env.https_proxy,
    HTTP_PROXY: process.env.HTTP_PROXY,
    HTTPS_PROXY: process.env.HTTPS_PROXY,
  };
  process.env.NO_PROXY = "127.0.0.1,localhost";
  process.env.no_proxy = "127.0.0.1,localhost";
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    void savedProxy;
  }
}

async function ensureBraveCdp() {
  fs.mkdirSync(PROFILE_DIR, { recursive: true });
  const cdpBase = `http://127.0.0.1:${CDP_PORT}`;
  try {
    const version = await fetchLocalJson(`${cdpBase}/json/version`);
    if (version?.webSocketDebuggerUrl) return version;
  } catch {}

  if (!fs.existsSync(BRAVE_PATH)) {
    throw new Error(`Brave Browser not found at ${BRAVE_PATH}`);
  }

  const child = spawn(
    BRAVE_PATH,
    [
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${PROFILE_DIR}`,
      "--no-first-run",
      "--no-default-browser-check",
      `${SITE_ORIGIN}/pomodoro/`,
    ],
    { detached: true, stdio: "ignore" }
  );
  child.unref();

  for (let i = 0; i < 40; i++) {
    try {
      const version = await fetchLocalJson(`${cdpBase}/json/version`);
      if (version?.webSocketDebuggerUrl) return version;
    } catch {}
    await sleep(250);
  }
  throw new Error(`Timed out waiting for Brave CDP on port ${CDP_PORT}`);
}

async function connectTarget(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.addEventListener("open", res);
    ws.addEventListener("error", rej);
  });
  let nextId = 1;
  const pending = new Map();
  ws.addEventListener("message", (ev) => {
    const m = JSON.parse(String(ev.data));
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      if (m.error) p.rej(new Error(m.error.message));
      else p.res(m.result);
    }
  });
  const call = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = nextId++;
      pending.set(id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evalJs = async (expression) => {
    const out = await call("Runtime.evaluate", {
      expression: `(async () => { ${expression} })()`,
      returnByValue: true,
      awaitPromise: true,
    });
    if (out.exceptionDetails) {
      throw new Error(
        out.exceptionDetails.exception?.description ||
          out.exceptionDetails.text ||
          "CDP eval failure"
      );
    }
    return out.result?.value;
  };
  return { ws, call, evalJs, close: () => ws.close() };
}

async function withTempTab(url, fn) {
  const version = await ensureBraveCdp();
  const browser = await connectTarget(version.webSocketDebuggerUrl);
  let targetId = null;
  try {
    const created = await browser.call("Target.createTarget", { url });
    targetId = created.targetId;
    await sleep(600);
    const list = await fetchLocalJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const tab = list.find((t) => t.id === targetId);
    if (!tab) throw new Error("Newly created CDP tab vanished");
    const page = await connectTarget(tab.webSocketDebuggerUrl);
    await page.call("Page.enable");
    await page.call("Runtime.enable");
    try {
      return await fn(page);
    } finally {
      page.close();
    }
  } finally {
    if (targetId) {
      await browser.call("Target.closeTarget", { targetId }).catch(() => {});
    }
    browser.close();
  }
}

async function getGoogleServiceAccountToken(scopes) {
  if (!fs.existsSync(SA_KEY_PATH)) return null;
  const sa = JSON.parse(fs.readFileSync(SA_KEY_PATH, "utf8"));
  const iat = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const claim = Buffer.from(
    JSON.stringify({
      iss: sa.client_email,
      scope: scopes.join(" "),
      aud: sa.token_uri || "https://oauth2.googleapis.com/token",
      iat,
      exp: iat + 3600,
    })
  ).toString("base64url");
  const unsigned = `${header}.${claim}`;
  const sig = crypto
    .sign("RSA-SHA256", Buffer.from(unsigned), sa.private_key)
    .toString("base64url");
  const body = `grant_type=${encodeURIComponent(
    "urn:ietf:params:oauth:grant-type:jwt-bearer"
  )}&assertion=${encodeURIComponent(`${unsigned}.${sig}`)}`;
  const res = curlJson(sa.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (res.status !== 200 || !res.json?.access_token) {
    throw new Error(`Service account OAuth failed (${res.status}): ${res.text}`);
  }
  return res.json.access_token;
}

async function cmdStatus() {
  const version = await ensureBraveCdp();
  const list = await fetchLocalJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
  const gscAuth = await withTempTab(
    `https://search.google.com/search-console?resource_id=${encodeURIComponent(GSC_RESOURCE)}`,
    async (page) => {
      await sleep(3500);
      return await page.evalJs(`return {
        url: location.href,
        authenticated: location.hostname === "search.google.com" && !location.pathname.includes("/about"),
        title: document.title,
      };`);
    }
  );
  const gaAuth = await withTempTab("https://analytics.google.com/", async (page) => {
    await sleep(4000);
    return await page.evalJs(`return {
      url: location.href,
      authenticated: location.hostname === "analytics.google.com",
      title: document.title,
    };`);
  });
  const bingAuth = await withTempTab("https://www.bing.com/webmasters", async (page) => {
    await sleep(4500);
    return await page.evalJs(`return {
      url: location.href,
      authenticated: location.hostname.includes("bing.com") && !location.pathname.includes("/about") && !/Sign In/i.test((document.body?.innerText || "").slice(0, 400)),
      title: document.title,
    };`);
  });

  console.log(
    JSON.stringify(
      {
        braveCdp: { port: CDP_PORT, profileDir: PROFILE_DIR, browser: version.Browser, openTabs: list.length },
        apisConfigured: {
          googleServiceAccountJson: fs.existsSync(SA_KEY_PATH),
          psiApiKey: Boolean(envOf("PSI_API_KEY")),
          bingWebmasterApiKey: Boolean(envOf("BING_WEBMASTER_API_KEY")),
          indexNowKey: Boolean(envOf("INDEXNOW_KEY")),
        },
        browserSessions: {
          searchConsole: gscAuth,
          googleAnalytics4: gaAuth,
          bingWebmaster: bingAuth,
        },
      },
      null,
      2
    )
  );
}

async function waitForGscReady(page, maxWaitMs = 9000) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    const auth = await page.evalJs(
      `return location.hostname === "search.google.com" && !location.pathname.includes("/about");`
    );
    if (auth) return true;
    await sleep(750);
  }
  return false;
}

async function cmdGscSitemaps(submitUrl) {
  const token = await getGoogleServiceAccountToken([
    "https://www.googleapis.com/auth/webmasters",
  ]);
  if (token) {
    const encodedSite = encodeURIComponent(GSC_RESOURCE);
    if (submitUrl) {
      const put = curlJson(
        `https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/sitemaps/${encodeURIComponent(submitUrl)}`,
        { method: "PUT", headers: { Authorization: `Bearer ${token}` }, body: "" }
      );
      if (put.status >= 400) throw new Error(`GSC Sitemap submit failed: ${put.text}`);
    }
    const list = curlJson(
      `https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/sitemaps`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log(JSON.stringify({ mode: "api", sitemaps: list.json?.sitemap || [] }, null, 2));
    return;
  }

  const out = await withTempTab(
    `https://search.google.com/search-console/sitemaps?resource_id=${encodeURIComponent(GSC_RESOURCE)}`,
    async (page) => {
      const auth = await waitForGscReady(page);
      if (!auth) throw new Error("Not signed in to Google Search Console in Brave profile.");
      if (submitUrl) {
        await page.evalJs(`
          const inp = document.querySelector('input[aria-label*="sitemap" i], input[placeholder*="sitemap" i], input');
          if (!inp) throw new Error("Sitemap input not found");
          inp.focus();
          const setVal = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
          setVal.call(inp, ${JSON.stringify(submitUrl)});
          inp.dispatchEvent(new Event("input", { bubbles: true }));
          const btn = Array.from(document.querySelectorAll("button, [role=button]")).find((b) => /^submit$/i.test((b.textContent || "").trim()));
          btn?.click();
        `);
        await sleep(3000);
      }
      return await page.evalJs(`return {
        mode: "browser-cdp",
        url: location.href,
        rows: Array.from(document.querySelectorAll("table tr")).map((tr) =>
          Array.from(tr.querySelectorAll("th, td")).map((c) => c.innerText.trim()).filter(Boolean)
        ).filter((r) => r.length > 0),
      };`);
    }
  );
  console.log(JSON.stringify(out, null, 2));
}

async function cmdGscInspect(targetUrl, requestIndexing) {
  if (!targetUrl) throw new Error("Usage: gsc-inspect <url> [--request-indexing]");
  let apiInspection = null;
  if (!requestIndexing) {
    const token = await getGoogleServiceAccountToken([
      "https://www.googleapis.com/auth/webmasters.readonly",
    ]);
    if (token) {
      const res = curlJson("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: { inspectionUrl: targetUrl, siteUrl: GSC_RESOURCE },
      });
      if (res.status === 200) {
        apiInspection = res.json;
        console.log(JSON.stringify({ mode: "api", inspectionResult: apiInspection.inspectionResult }, null, 2));
        return;
      }
    }
  }

  const out = await withTempTab(
    `https://search.google.com/search-console?resource_id=${encodeURIComponent(GSC_RESOURCE)}`,
    async (page) => {
      const auth = await waitForGscReady(page);
      if (!auth) throw new Error("Not signed in to Google Search Console in Brave profile.");
      await sleep(1200);
      const pt = await page.evalJs(`
        const inp = Array.from(document.querySelectorAll("input")).find((el) => /inspect/i.test(el.placeholder || el.getAttribute("aria-label") || "")) || document.querySelector("input");
        if (!inp) return null;
        const r = inp.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      `);
      if (!pt) throw new Error("URL inspection search bar not found");
      await page.call("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      await page.call("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      await page.call("Input.insertText", { text: targetUrl });
      await page.call("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
      await page.call("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });

      let inspectText = "";
      for (let i = 0; i < 30; i++) {
        await sleep(1000);
        inspectText = await page.evalJs(`return document.body?.innerText || "";`);
        if (!/Retrieving data from Google Index/i.test(inspectText) && /Page indexing/i.test(inspectText)) {
          break;
        }
      }

      let indexingResult = null;
      if (requestIndexing) {
        const didClick = await page.evalJs(`
          const btn = Array.from(document.querySelectorAll("button, [role=button]")).find((el) => /REQUEST INDEXING/i.test(el.textContent || "") && el.getBoundingClientRect().width > 0);
          if (!btn) return false;
          btn.click();
          return true;
        `);
        if (didClick) {
          for (let i = 0; i < 45; i++) {
            await sleep(1500);
            const st = await page.evalJs(`
              const dialogs = Array.from(document.querySelectorAll("[role=dialog], [role=alertdialog]")).map((d) => ({ vis: d.getBoundingClientRect().width > 0, text: (d.innerText || "").trim() })).filter((d) => d.vis && d.text);
              const visibleCaptcha = Array.from(document.querySelectorAll("iframe[src*=recaptcha]")).some((f) => f.src.includes("bframe") && f.getBoundingClientRect().width > 120 && getComputedStyle(f).visibility !== "hidden");
              return { dialogs, visibleCaptcha };
            `);
            if (st.visibleCaptcha) {
              indexingResult = { status: "blocked_by_visible_captcha" };
              break;
            }
            const joined = st.dialogs.map((d) => d.text).join("\n");
            if (/Indexing requested|Quota exceeded|Dismiss/i.test(joined) && !/Testing if live URL/i.test(joined)) {
              indexingResult = { status: "completed", dialogs: st.dialogs.map((d) => d.text) };
              break;
            }
          }
        }
      }

      return {
        mode: "browser-cdp",
        inspectedUrl: targetUrl,
        summaryLines: inspectText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(inspectText.indexOf("URL Inspection") > -1 ? 0 : 0)
          .filter((l) => /URL is|Page is|Last crawl|Crawled as|Sitemaps|Referring page|canonical/i.test(l))
          .slice(0, 12),
        indexingResult,
      };
    }
  );
  console.log(JSON.stringify(out, null, 2));
}

async function cmdGscPerformance() {
  const token = await getGoogleServiceAccountToken([
    "https://www.googleapis.com/auth/webmasters.readonly",
  ]);
  if (token) {
    const endDate = new Date().toISOString().slice(0, 10);
    const startDate = new Date(Date.now() - 28 * 86400_000).toISOString().slice(0, 10);
    const encodedSite = encodeURIComponent(GSC_RESOURCE);
    const queries = curlJson(
      `https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/searchAnalytics/query`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: { startDate, endDate, dimensions: ["query"], rowLimit: 25 },
      }
    );
    const pages = curlJson(
      `https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/searchAnalytics/query`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: { startDate, endDate, dimensions: ["page"], rowLimit: 25 },
      }
    );
    if (queries.status === 200 && pages.status === 200) {
      console.log(
        JSON.stringify(
          { mode: "api", queries: queries.json?.rows || [], pages: pages.json?.rows || [] },
          null,
          2
        )
      );
      return;
    }
  }

  const out = await withTempTab(
    `https://search.google.com/search-console/performance/search-analytics?resource_id=${encodeURIComponent(GSC_RESOURCE)}`,
    async (page) => {
      const auth = await waitForGscReady(page);
      if (!auth) throw new Error("Not signed in to Google Search Console in Brave profile.");
      await sleep(2500);
      const queryText = await page.evalJs(`return document.body?.innerText || "";`);
      await page.evalJs(`
        Array.from(document.querySelectorAll("[role=tab], button")).find((el) => /^PAGES$/i.test((el.textContent || "").trim()))?.click();
      `);
      await sleep(1800);
      const pageText = await page.evalJs(`return document.body?.innerText || "";`);
      return {
        mode: "browser-cdp",
        queriesSection: queryText.slice(queryText.indexOf("Top queries") > -1 ? queryText.indexOf("Top queries") : -900).slice(0, 800),
        pagesSection: pageText.slice(pageText.indexOf("Top pages") > -1 ? pageText.indexOf("Top pages") : -900).slice(0, 1000),
      };
    }
  );
  console.log(JSON.stringify(out, null, 2));
}

function cmdVerifyPublished() {
  const pubPath = path.resolve(process.cwd(), "growth", "published.json");
  const data = JSON.parse(fs.readFileSync(pubPath, "utf8"));
  const results = [];
  for (const entry of data.entries || []) {
    if (!entry.url || entry.platform === "bing-webmaster" || !/^https?:\/\//i.test(entry.url)) continue;
    try {
      if (entry.platform === "reddit" || entry.platform === "youtube") {
        const oembedUrl =
          entry.platform === "reddit"
            ? `https://www.reddit.com/oembed?url=${encodeURIComponent(entry.url)}`
            : `https://www.youtube.com/oembed?url=${encodeURIComponent(entry.url)}&format=json`;
        const oembed = curlJson(oembedUrl);
        let status = oembed.status;
        if (entry.platform === "reddit" && status === 200 && !oembed.json?.author_name) {
          status = 410; // Deleted/removed Reddit post returns empty author_name
        }
        results.push({
          id: entry.id,
          platform: entry.platform,
          status,
          finalUrl: entry.url,
          cloudflareGate: false,
          oembedVerified: status === 200,
          oembedTitle: oembed.json?.title || null,
          canonical: null,
          canonicalMatchesExpected: false,
          hasNoindex: false,
          linksToSite: Boolean(entry.canonicalUrl),
        });
        continue;
      }
      const raw = execFileSync(
        "curl",
        ["-sSL", "--max-time", "12", "-A", "Mozilla/5.0", "-w", "\n%{http_code}\t%{url_effective}", entry.url],
        { encoding: "utf8" }
      );
      const idx = raw.lastIndexOf("\n");
      const html = idx >= 0 ? raw.slice(0, idx) : raw;
      const meta = (idx >= 0 ? raw.slice(idx + 1) : "").trim().split("\t");
      const status = Number(meta[0] || 0);
      const finalUrl = meta[1] || entry.url;
      const cloudflareGate = status === 403 && /Cloudflare|Just a moment/i.test(html);
      const canonMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
      const robotsMatch = html.match(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i);
      const hasNoindex = Boolean(robotsMatch && /noindex/i.test(robotsMatch[1]));
      const linksToSite = /https:\/\/(www\.)?parthkhansali\.tech/i.test(html);
      results.push({
        id: entry.id,
        platform: entry.platform,
        status,
        finalUrl,
        cloudflareGate,
        canonical: canonMatch ? canonMatch[1] : null,
        canonicalMatchesExpected:
          Boolean(canonMatch && entry.canonicalUrl && canonMatch[1].replace(/\/$/, "") === entry.canonicalUrl.replace(/\/$/, "")),
        hasNoindex,
        linksToSite,
      });
    } catch (err) {
      results.push({ id: entry.id, platform: entry.platform, status: 0, error: err.message });
    }
  }
  console.log(JSON.stringify({ checkedAt: new Date().toISOString(), results }, null, 2));
}

async function cmdGa4Report(days = 7) {
  const token = await getGoogleServiceAccountToken([
    "https://www.googleapis.com/auth/analytics.readonly",
  ]);
  if (token) {
    const res = curlJson(
      `https://analyticsdata.googleapis.com/v1beta/properties/${GA4_PROPERTY_ID}:runReport`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: {
          dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
          metrics: [{ name: "activeUsers" }, { name: "screenPageViews" }, { name: "eventCount" }],
        },
      }
    );
    if (res.status === 200) {
      console.log(JSON.stringify({ mode: "api", property: GA4_PROPERTY_ID, report: res.json }, null, 2));
      return;
    }
  }

  const out = await withTempTab(
    `https://analytics.google.com/analytics/web/#/a407135812p${GA4_PROPERTY_ID}/reports/intelligenthome`,
    async (page) => {
      for (let i = 0; i < 15; i++) {
        await sleep(1000);
        const text = await page.evalJs(`return document.body?.innerText || "";`);
        if (/Active users/i.test(text) && !/^Loading/i.test(text.trim())) {
          const url = await page.evalJs(`return location.href;`);
          return { mode: "browser-cdp", url, excerpt: text.slice(0, 1200) };
        }
      }
      return { mode: "browser-cdp", status: "timed_out_or_login_needed" };
    }
  );
  console.log(JSON.stringify(out, null, 2));
}

async function cmdPageSpeed(targetUrl, strategy = "mobile") {
  if (!targetUrl) throw new Error("Usage: pagespeed <url> [--strategy mobile|desktop]");
  const apiKey = envOf("PSI_API_KEY");
  const qs =
    `url=${encodeURIComponent(targetUrl)}&strategy=${encodeURIComponent(strategy)}` +
    `&category=performance&category=seo&category=accessibility&category=best-practices` +
    (apiKey ? `&key=${encodeURIComponent(apiKey)}` : "");
  const res = curlJson(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${qs}`, {
    timeoutSec: 60,
  });
  if (res.status === 200 && res.json?.lighthouseResult) {
    const cats = res.json.lighthouseResult.categories || {};
    const audits = res.json.lighthouseResult.audits || {};
    console.log(
      JSON.stringify(
        {
          mode: "api",
          url: targetUrl,
          strategy,
          scores: {
            performance: Math.round((cats.performance?.score || 0) * 100),
            accessibility: Math.round((cats.accessibility?.score || 0) * 100),
            bestPractices: Math.round((cats["best-practices"]?.score || 0) * 100),
            seo: Math.round((cats.seo?.score || 0) * 100),
          },
          vitals: {
            fcp: audits["first-content-paint"]?.displayValue,
            lcp: audits["largest-contentful-paint"]?.displayValue,
            cls: audits["cumulative-layout-shift"]?.displayValue,
            tbt: audits["total-blocking-time"]?.displayValue,
          },
        },
        null,
        2
      )
    );
    return;
  }

  // Fallback: run via pagespeed.web.dev in persistent Brave session
  const out = await withTempTab(
    `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(targetUrl)}`,
    async (page) => {
      let lastText = "";
      await sleep(2500);
      await page.evalJs(`
        const btn = Array.from(document.querySelectorAll("button")).find((b) => /Analyze/i.test(b.textContent || ""));
        if (btn && !/Running analysis/i.test(document.body?.innerText || "")) btn.click();
      `);
      for (let i = 0; i < 45; i++) {
        await sleep(1500);
        lastText = await page.evalJs(`return document.body?.innerText || "";`);
        if (/Diagnose performance issues|Largest Contentful Paint/i.test(lastText)) {
          return {
            mode: "browser-cdp-fallback",
            apiNotice: res.json?.error?.message || `HTTP ${res.status}`,
            url: await page.evalJs(`return location.href;`),
            summary: lastText
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 40),
          };
        }
        if (/Quota exceeded|Something went wrong|Unable to resolve/i.test(lastText)) {
          return {
            mode: "browser-cdp-fallback",
            apiNotice: res.json?.error?.message || `HTTP ${res.status}`,
            status: "blocked_or_error",
            excerpt: lastText.slice(0, 600),
          };
        }
      }
      return {
        mode: "browser-cdp-fallback",
        apiNotice: res.json?.error?.message || `HTTP ${res.status}`,
        status: "timeout",
        excerpt: lastText.slice(0, 600),
      };
    }
  );
  console.log(JSON.stringify(out, null, 2));
}

async function cmdRichResults(targetUrl) {
  if (!targetUrl) throw new Error("Usage: rich-results <url>");
  const out = await withTempTab(
    `https://search.google.com/test/rich-results?url=${encodeURIComponent(targetUrl)}`,
    async (page) => {
      for (let i = 0; i < 50; i++) {
        await sleep(1500);
        const snap = await page.evalJs(`return { url: location.href, text: document.body?.innerText || "" };`);
        if (/valid items detected|No items detected|Something went wrong/i.test(snap.text)) {
          return {
            mode: "browser-cdp",
            resultUrl: snap.url,
            lines: snap.text
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 35),
          };
        }
      }
      return { mode: "browser-cdp", status: "timeout" };
    }
  );
  console.log(JSON.stringify(out, null, 2));
}

async function cmdBing(actionUrl) {
  const apiKey = envOf("BING_WEBMASTER_API_KEY");
  if (apiKey) {
    if (actionUrl) {
      const sub = curlJson(
        `https://ssl.bing.com/webmaster/api.svc/json/SubmitUrlbatch?apikey=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: { siteUrl: `${SITE_ORIGIN}/`, urlList: [actionUrl] },
        }
      );
      console.log(JSON.stringify({ mode: "api", submitStatus: sub.status, body: sub.json || sub.text }, null, 2));
      return;
    }
    const stats = curlJson(
      `https://ssl.bing.com/webmaster/api.svc/json/GetUserSites?apikey=${encodeURIComponent(apiKey)}`
    );
    console.log(JSON.stringify({ mode: "api", sites: stats.json || stats.text }, null, 2));
    return;
  }

  const out = await withTempTab("https://www.bing.com/webmasters", async (page) => {
    await sleep(3500);
    return await page.evalJs(`return {
      mode: "browser-cdp",
      url: location.href,
      title: document.title,
      needsLogin: location.pathname.includes("/about") || /Sign In/i.test((document.body?.innerText || "").slice(0, 400)),
      snippet: (document.body?.innerText || "").slice(0, 800),
    };`);
  });
  console.log(JSON.stringify(out, null, 2));
}

async function cmdIndexNow(urls) {
  const key = envOf("INDEXNOW_KEY");
  if (!key) {
    throw new Error(
      "INDEXNOW_KEY is not configured. Deploy public/<key>.txt on parthkhansali.tech and set INDEXNOW_KEY in .env.local."
    );
  }
  const host = new URL(SITE_ORIGIN).host;
  const keyLocation = `${SITE_ORIGIN}/${key}.txt`;
  const check = curlText(keyLocation);
  if (!check.includes(key)) {
    throw new Error(`Key verification file not live or mismatched at ${keyLocation}`);
  }
  const urlList = urls.length > 0 ? urls : [`${SITE_ORIGIN}/`, `${SITE_ORIGIN}/pomodoro/`];
  const res = curlJson("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: { host, key, keyLocation, urlList },
  });
  console.log(JSON.stringify({ status: res.status, submitted: urlList, response: res.text }, null, 2));
}

function cmdLiveAeo(targetUrl = `${SITE_ORIGIN}/pomodoro/`) {
  const fetchHead = (u) => {
    const out = curlText(u);
    const idx = out.lastIndexOf("\n");
    return { status: Number(out.slice(idx + 1).trim()), body: out.slice(0, idx) };
  };
  const robots = fetchHead(`${SITE_ORIGIN}/robots.txt`);
  const sitemap = fetchHead(`${SITE_ORIGIN}/sitemap.xml`);
  const llms = fetchHead(`${SITE_ORIGIN}/llms.txt`);
  const page = fetchHead(targetUrl);

  const canonicalMatch = page.body.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
  const ldJsonMatches = page.body.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>/gi) || [];
  const inSitemap = sitemap.body.includes(targetUrl) || sitemap.body.includes(targetUrl.replace(/\/$/, ""));

  console.log(
    JSON.stringify(
      {
        targetUrl,
        pageStatus: page.status,
        canonical: canonicalMatch ? canonicalMatch[1] : null,
        jsonLdBlocks: ldJsonMatches.length,
        inSitemapXml: inSitemap,
        robotsTxt: { status: robots.status, length: robots.body.length },
        sitemapXml: { status: sitemap.status, urlCount: (sitemap.body.match(/<loc>/g) || []).length },
        llmsTxt: { status: llms.status, length: llms.body.length },
      },
      null,
      2
    )
  );
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === "--help" || cmd === "-h") {
    console.log(`Usage: node scripts/seo/seo-ops.mjs <command> [args]
Commands:
  status                         Check Brave CDP auth & configured API keys
  gsc-sitemaps [submitUrl]       List or submit sitemaps in Google Search Console
  gsc-inspect <url> [--request-indexing]  Inspect URL and optionally request indexing
  gsc-performance                Fetch real Search Console queries, pages, and clicks
  verify-published               Audit live HTTP status, canonicals, and site links across published.json
  ga4-report [days]              Read Google Analytics 4 home/report summary
  pagespeed <url> [mobile|desktop]        Run PageSpeed Insights (API or web fallback)
  rich-results <url>             Run Google Rich Results Test on URL
  bing [urlToSubmit]             Check Bing Webmaster Tools or submit URL batch via API
  indexnow <url1> [url2...]      Submit updated URLs to IndexNow (requires key file)
  live-aeo [url]                 Audit live HTTP, canonical, JSON-LD, sitemap & llms.txt`);
    return;
  }

  if (cmd === "status") return await cmdStatus();
  if (cmd === "gsc-sitemaps") return await cmdGscSitemaps(rest[0]);
  if (cmd === "gsc-inspect") {
    const reqIdx = rest.includes("--request-indexing");
    const url = rest.find((a) => !a.startsWith("--"));
    return await cmdGscInspect(url, reqIdx);
  }
  if (cmd === "gsc-performance") return await cmdGscPerformance();
  if (cmd === "verify-published") return cmdVerifyPublished();
  if (cmd === "ga4-report") return await cmdGa4Report(Number(rest[0] || 7));
  if (cmd === "pagespeed") {
    const strategy = rest.includes("desktop") ? "desktop" : "mobile";
    const url = rest.find((a) => !a.startsWith("--") && a !== "mobile" && a !== "desktop");
    return await cmdPageSpeed(url || `${SITE_ORIGIN}/pomodoro/`, strategy);
  }
  if (cmd === "rich-results") return await cmdRichResults(rest[0] || `${SITE_ORIGIN}/pomodoro/`);
  if (cmd === "bing") return await cmdBing(rest[0]);
  if (cmd === "indexnow") return await cmdIndexNow(rest);
  if (cmd === "live-aeo") return cmdLiveAeo(rest[0] || `${SITE_ORIGIN}/pomodoro/`);

  throw new Error(`Unknown command: ${cmd}`);
}

main().catch((err) => {
  console.error("ERROR:", err.message || err);
  process.exit(1);
});
