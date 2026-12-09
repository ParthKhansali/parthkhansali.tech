#!/usr/bin/env node
/**
 * External Content Publishing, Canonical Syndication & Community Compliance CLI
 * Zero external dependencies. Supports official APIs (DEV.to, Hashnode, Reddit public JSON rules)
 * plus persistent Brave CDP (~/.gemini/seo-brave-profile on port 9235).
 */

import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const require = createRequire(import.meta.url);

const BRAVE_PATH = "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser";
const CDP_PORT = Number(process.env.SEO_CDP_PORT || 9235);
const PROFILE_DIR =
  process.env.SEO_BRAVE_PROFILE ||
  path.join(os.homedir(), ".gemini", "seo-brave-profile");
const ROOT = process.cwd();
const SITE_ORIGIN = "https://www.parthkhansali.tech";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadLocalEnv() {
  const p = path.resolve(ROOT, ".env.local");
  if (!fs.existsSync(p)) return {};
  const out = {};
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq <= 0) continue;
    const k = t.slice(0, eq).trim();
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

const LOCAL_ENV = loadLocalEnv();
const envOf = (k) => process.env[k] || LOCAL_ENV[k] || "";

function curlJson(url, opts = {}) {
  const args = ["-sS", "--max-time", "30", "-w", "\n%{http_code}"];
  if (opts.method) args.push("-X", opts.method);
  for (const [k, v] of Object.entries(opts.headers || {})) {
    args.push("-H", `${k}: ${v}`);
  }
  if (opts.body !== undefined) {
    args.push("--data-raw", typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body));
  }
  args.push(url);
  const raw = execFileSync("curl", args, { encoding: "utf8" });
  const nl = raw.lastIndexOf("\n");
  const text = nl >= 0 ? raw.slice(0, nl) : raw;
  const status = Number(nl >= 0 ? raw.slice(nl + 1).trim() : 0);
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status, text, json };
}

async function fetchLocalJson(url) {
  process.env.NO_PROXY = "127.0.0.1,localhost";
  process.env.no_proxy = "127.0.0.1,localhost";
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return await r.json();
}

async function ensureBraveCdp() {
  fs.mkdirSync(PROFILE_DIR, { recursive: true });
  const cdpBase = `http://127.0.0.1:${CDP_PORT}`;
  try {
    const v = await fetchLocalJson(`${cdpBase}/json/version`);
    if (v?.webSocketDebuggerUrl) return v;
  } catch {}
  const child = spawn(
    BRAVE_PATH,
    [`--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${PROFILE_DIR}`, "--no-first-run", "about:blank"],
    { detached: true, stdio: "ignore" }
  );
  child.unref();
  for (let i = 0; i < 40; i++) {
    try {
      const v = await fetchLocalJson(`${cdpBase}/json/version`);
      if (v?.webSocketDebuggerUrl) return v;
    } catch {}
    await sleep(250);
  }
  throw new Error(`Could not reach Brave CDP on ${CDP_PORT}`);
}

async function connectWs(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.addEventListener("open", res);
    ws.addEventListener("error", rej);
  });
  let id = 1;
  const pending = new Map();
  ws.addEventListener("message", (ev) => {
    const m = JSON.parse(String(ev.data));
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      m.error ? p.rej(new Error(m.error.message)) : p.res(m.result);
    }
  });
  const call = (method, params = {}) =>
    new Promise((res, rej) => {
      const i = id++;
      pending.set(i, { res, rej });
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const evalJs = async (expression) => {
    const out = await call("Runtime.evaluate", {
      expression: `(async () => { ${expression} })()`,
      returnByValue: true,
      awaitPromise: true,
    });
    if (out.exceptionDetails) {
      throw new Error(out.exceptionDetails.exception?.description || out.exceptionDetails.text || "Eval error");
    }
    return out.result?.value;
  };
  return { call, evalJs, close: () => ws.close() };
}

function loadNoteMarkdown(slug) {
  const tsPath = path.join(ROOT, "src", "data", "notes.ts");
  const ts = fs.readFileSync(tsPath, "utf8");
  const idx = ts.indexOf(`slug: "${slug}"`);
  if (idx < 0) throw new Error(`Note slug "${slug}" not found in src/data/notes.ts`);
  // Transpile src/data/notes.ts cleanly via typescript compiler to extract exact structured object
  const tsc = require("typescript");
  const js = tsc.transpileModule(ts, { compilerOptions: { module: tsc.ModuleKind.CommonJS, target: tsc.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  const fn = new Function("exports", "module", js);
  fn(mod.exports, mod);
  const note = mod.exports.notes.find((n) => n.slug === slug);
  if (!note) throw new Error(`Note "${slug}" missing after transpile`);
  const canonicalUrl = `${SITE_ORIGIN}/notes/${note.slug}/`;
  const lines = [
    `# ${note.title}`,
    "",
    note.summary,
    "",
  ];
  for (const sec of note.sections || []) {
    lines.push(`## ${sec.heading}`, "");
    for (const p of sec.paragraphs || []) {
      lines.push(p, "");
    }
  }
  if (Array.isArray(note.faqs) && note.faqs.length > 0) {
    lines.push("## Frequently Asked Questions", "");
    for (const faq of note.faqs) {
      lines.push(`### ${faq.q}`, "", faq.a, "");
    }
  }
  lines.push(
    "---",
    "",
    `*Takeaway*: ${note.takeaway}`,
    "",
    `Originally published at [${canonicalUrl}](${canonicalUrl}). Source code & live project portfolio at [parthkhansali.tech](${SITE_ORIGIN}/).`,
    ""
  );
  return { note, canonicalUrl, markdown: lines.join("\n") };
}

async function cmdPublishDevto(slug, dryRun = false) {
  const { note, canonicalUrl, markdown } = loadNoteMarkdown(slug);
  const apiKey = envOf("DEVTO_API_KEY");
  const tags = note.tags
    .map((t) => t.toLowerCase().replace(/[^a-z0-9]/g, ""))
    .filter(Boolean)
    .slice(0, 4);

  if (dryRun) {
    console.log(JSON.stringify({ platform: "devto", dryRun: true, title: note.title, canonicalUrl, tags, hasApiKey: Boolean(apiKey) }, null, 2));
    return;
  }

  if (apiKey) {
    const res = curlJson("https://dev.to/api/articles", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": apiKey,
      },
      body: {
        article: {
          title: note.title,
          published: true,
          body_markdown: markdown,
          tags,
          canonical_url: canonicalUrl,
          description: note.summary.slice(0, 150),
        },
      },
    });
    if (res.status >= 400 || !res.json?.url) {
      throw new Error(`DEV.to API publish failed (${res.status}): ${res.text}`);
    }
    console.log(JSON.stringify({ mode: "api", platform: "devto", url: res.json.url, canonicalUrl }, null, 2));
    return;
  }

  // Fallback: publish cleanly through authenticated Brave CDP DEV.to session
  const version = await ensureBraveCdp();
  const browser = await connectWs(version.webSocketDebuggerUrl);
  const { targetId } = await browser.call("Target.createTarget", { url: "https://dev.to/new" });
  await sleep(3500);
  const list = await fetchLocalJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
  const tab = list.find((t) => t.id === targetId);
  if (!tab) throw new Error("DEV.to CDP tab missing");
  const page = await connectWs(tab.webSocketDebuggerUrl);
  await page.call("Page.enable");
  await page.call("Runtime.enable");

  const editorState = await page.evalJs(`return {
    url: location.href,
    hasTitle: Boolean(document.querySelector('#article-form-title, textarea[placeholder*="title" i]')),
    hasBody: Boolean(document.querySelector('#article_body_markdown, textarea[placeholder*="content" i]'))
  };`);
  if (!editorState.hasTitle || !editorState.hasBody) {
    page.close();
    browser.close();
    throw new Error(`DEV.to editor unavailable (${editorState.url}). Ensure DEV.to is signed in.`);
  }

  // Open Advanced Post Options so the canonical URL input mounts
  await page.evalJs(`
    const optBtn = document.querySelector("#post-options-btn") ||
      Array.from(document.querySelectorAll("button")).find((b) =>
        /advanced post options|canonical/i.test(b.getAttribute("aria-label") || b.textContent || "")
      );
    optBtn?.click();
  `);
  await sleep(800);

  const bodyMd = markdown.split("\n").slice(2).join("\n");
  const fillRes = await page.evalJs(`
    const setInput = (el, val) => {
      if (!el) return false;
      const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      if (setter) setter.call(el, val);
      else el.value = val;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    };
    const titleEl = document.querySelector('#article-form-title, textarea[placeholder*="title" i]');
    const bodyEl = document.querySelector('#article_body_markdown, textarea[placeholder*="content" i]');
    const canonEl = document.querySelector('#canonical-url, #canonical_url, #article_canonical_url, input[name*="canonical" i], input[placeholder*="original" i], input[aria-label*="canonical" i]');
    const out = {
      titleSet: setInput(titleEl, ${JSON.stringify(note.title)}),
      bodySet: setInput(bodyEl, ${JSON.stringify(bodyMd)}),
      canonSet: setInput(canonEl, ${JSON.stringify(canonicalUrl)}),
      canonVal: canonEl?.value || ""
    };
    document.querySelector('button[aria-label*="Close Advanced" i], #post-options-done-btn')?.click();
    return out;
  `);

  const tagsPt = await page.evalJs(`
    const tagInp = document.querySelector('#tag-input, input[placeholder*="tag" i]');
    if (!tagInp) return null;
    tagInp.scrollIntoView({ block: "center" });
    tagInp.focus();
    const r = tagInp.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return null;
    return { x: r.left + 20, y: r.top + r.height / 2 };
  `);
  if (tagsPt) {
    for (const t of tags) {
      await page.call("Input.dispatchMouseEvent", { type: "mousePressed", x: tagsPt.x, y: tagsPt.y, button: "left", clickCount: 1 });
      await page.call("Input.dispatchMouseEvent", { type: "mouseReleased", x: tagsPt.x, y: tagsPt.y, button: "left", clickCount: 1 });
      await page.call("Input.insertText", { text: t + " " });
      await sleep(250);
    }
  }

  let out = { mode: "browser-cdp", platform: "devto", canonicalUrl, ...fillRes, publishedUrl: null };
  if (fillRes.canonVal.includes("parthkhansali.tech")) {
    await page.evalJs(`
      const pubBtn = Array.from(document.querySelectorAll("button")).find((b) => /^Publish$/i.test((b.textContent || "").trim()));
      pubBtn?.click();
    `);
    await sleep(5500);
    const after = await page.evalJs(`return {
      url: location.href,
      canonicalLink: document.querySelector('link[rel="canonical"]')?.href || null,
      title: document.title
    };`);
    out = { ...out, ...after, publishedUrl: after.url };
  }
  page.close();
  browser.close();
  console.log(JSON.stringify(out, null, 2));
}

async function cmdPublishHashnode(slug, dryRun = false) {
  const { note, canonicalUrl, markdown } = loadNoteMarkdown(slug);
  const token = envOf("HASHNODE_TOKEN");
  const pubId = envOf("HASHNODE_PUBLICATION_ID");

  if (dryRun) {
    console.log(JSON.stringify({ platform: "hashnode", dryRun: true, title: note.title, canonicalUrl, hasToken: Boolean(token), hasPublicationId: Boolean(pubId) }, null, 2));
    return;
  }
  if (!token || !pubId) {
    throw new Error("HASHNODE_TOKEN and HASHNODE_PUBLICATION_ID required in .env.local (generate free PAT at https://hashnode.com/settings/developer).");
  }

  const query = `mutation PublishPost($input: PublishPostInput!) {
    publishPost(input: $input) {
      post { id title url canonicalUrl }
    }
  }`;
  const res = curlJson("https://gql.hashnode.com", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token,
    },
    body: {
      query,
      variables: {
        input: {
          title: note.title,
          publicationId: pubId,
          contentMarkdown: markdown,
          originalArticleURL: canonicalUrl,
          tags: note.tags.slice(0, 5).map((name) => ({
            name,
            slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
          })),
        },
      },
    },
  });
  const post = res.json?.data?.publishPost?.post;
  if (!post?.url) {
    throw new Error(`Hashnode publish failed (${res.status}): ${res.text}`);
  }
  console.log(JSON.stringify({ mode: "api", platform: "hashnode", url: post.url, canonicalUrl }, null, 2));
}

async function cmdMediumImport(slug, dryRun = false) {
  const { canonicalUrl, note } = loadNoteMarkdown(slug);
  if (dryRun) {
    console.log(JSON.stringify({ platform: "medium", dryRun: true, importUrl: "https://medium.com/p/import", canonicalUrl, title: note.title }, null, 2));
    return;
  }
  const version = await ensureBraveCdp();
  const browser = await connectWs(version.webSocketDebuggerUrl);
  const { targetId } = await browser.call("Target.createTarget", { url: "https://medium.com/p/import" });
  await sleep(3500);
  const list = await fetchLocalJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
  const tab = list.find((t) => t.id === targetId);
  const page = await connectWs(tab.webSocketDebuggerUrl);
  await page.call("Runtime.enable");
  const st = await page.evalJs(`return { url: location.href, title: document.title, hasSignIn: /Sign in/i.test(document.body?.innerText || "") };`);
  page.close();
  browser.close();
  console.log(JSON.stringify({ mode: "browser-cdp", platform: "medium", canonicalUrl, ...st }, null, 2));
}

function cmdRedditCheck(subredditRaw) {
  const sub = String(subredditRaw || "").replace(/^r\//, "").trim();
  if (!sub) throw new Error("Usage: reddit-check <subreddit>");
  const rulesRes = curlJson(`https://www.reddit.com/r/${encodeURIComponent(sub)}/about/rules.json`, {
    headers: { "User-Agent": "parthkhansali-growth-checker/1.0 (https://www.parthkhansali.tech)" },
  });
  const aboutRes = curlJson(`https://www.reddit.com/r/${encodeURIComponent(sub)}/about.json`, {
    headers: { "User-Agent": "parthkhansali-growth-checker/1.0 (https://www.parthkhansali.tech)" },
  });
  if (rulesRes.status >= 400 || !rulesRes.json || !Array.isArray(rulesRes.json.rules)) {
    console.log(
      JSON.stringify(
        {
          subreddit: `r/${sub}`,
          status: "blocked_or_auth_required",
          httpStatus: rulesRes.status,
          note: "Reddit blocked unauthenticated JSON inspection. Sign in to Reddit via Brave or inspect rules visually before posting.",
        },
        null,
        2
      )
    );
    return;
  }
  const rules = rulesRes.json.rules.map((r) => ({
    name: r.short_name,
    kind: r.kind,
    description: (r.description || "").slice(0, 220),
  }));
  const promoFlagged = rules.some((r) => /self[- ]?promo|spam|advertis|no links/i.test(`${r.name} ${r.description}`));
  console.log(
    JSON.stringify(
      {
        subreddit: `r/${sub}`,
        status: "ok",
        subscribers: aboutRes.json?.data?.subscribers || null,
        submissionType: aboutRes.json?.data?.submission_type || null,
        selfPromotionRulesDetected: promoFlagged,
        rulesCount: rules.length,
        rules,
        policyReminder: "Automated mass posting prohibited. Disclose authorship clearly and submit genuine human value.",
      },
      null,
      2
    )
  );
}

async function cmdOpenLoginTabs(platformList) {
  const urls = {
    devto: "https://dev.to/enter",
    hashnode: "https://hashnode.com/onboard",
    medium: "https://medium.com/m/signin",
    linkedin: "https://www.linkedin.com/login/",
    bing: "https://www.bing.com/webmasters/about",
    reddit: "https://www.reddit.com/login/",
    x: "https://x.com/i/flow/login",
    producthunt: "https://www.producthunt.com/login",
  };
  const version = await ensureBraveCdp();
  const browser = await connectWs(version.webSocketDebuggerUrl);
  const opened = [];
  for (const p of platformList) {
    const u = urls[p];
    if (!u) continue;
    await browser.call("Target.createTarget", { url: u });
    opened.push({ platform: p, url: u });
    await sleep(300);
  }
  browser.close();
  console.log(JSON.stringify({ opened }, null, 2));
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const dryRun = rest.includes("--dry-run");
  const arg = rest.find((a) => !a.startsWith("--"));
  if (!cmd || cmd === "--help") {
    console.log(`Usage: node scripts/seo/publish-ops.mjs <command> [args]
Commands:
  export-md <note-slug>          Render article Markdown + canonical citation
  devto <note-slug> [--dry-run]  Publish note to DEV.to with canonical_url
  hashnode <note-slug> [--dry-run] Publish note to Hashnode with originalArticleURL
  medium-import <note-slug>      Check/open Medium story importer for canonical import
  reddit-check <subreddit>       Fetch subreddit rules before drafting any submission
  open-logins <p1> [p2...]       Open login tabs in persistent Brave SEO profile`);
    return;
  }
  if (cmd === "export-md") {
    const out = loadNoteMarkdown(arg);
    console.log(out.markdown);
    return;
  }
  if (cmd === "devto") return await cmdPublishDevto(arg, dryRun);
  if (cmd === "hashnode") return await cmdPublishHashnode(arg, dryRun);
  if (cmd === "medium-import") return await cmdMediumImport(arg, dryRun);
  if (cmd === "reddit-check") return cmdRedditCheck(arg);
  if (cmd === "open-logins") return await cmdOpenLoginTabs(rest);
  throw new Error(`Unknown command: ${cmd}`);
}

main().catch((err) => {
  console.error("ERROR:", err.message || err);
  process.exit(1);
});
