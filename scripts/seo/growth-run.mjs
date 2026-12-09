#!/usr/bin/env node
/**
 * Central Autonomous Growth Orchestrator
 * Safe, single-instance lockfile guarded, pause-switch aware, ₹0 cost.
 *
 * Usage:
 *   node scripts/seo/growth-run.mjs [--monitor | --execute | --dry-run | --pause | --resume]
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const GROWTH_DIR = path.join(ROOT, "growth");
const QUEUE_PATH = path.join(GROWTH_DIR, "queue.json");
const PUBLISHED_PATH = path.join(GROWTH_DIR, "published.json");
const AUDIT_LOG_PATH = path.join(GROWTH_DIR, "audit-log.jsonl");
const LOCK_PATH = path.join(GROWTH_DIR, ".lock");

function appendAudit(entry) {
  fs.mkdirSync(GROWTH_DIR, { recursive: true });
  fs.appendFileSync(
    AUDIT_LOG_PATH,
    JSON.stringify({ ts: new Date().toISOString(), ...entry }) + "\n",
    "utf8"
  );
}

function acquireLock() {
  fs.mkdirSync(GROWTH_DIR, { recursive: true });
  if (fs.existsSync(LOCK_PATH)) {
    try {
      const existing = JSON.parse(fs.readFileSync(LOCK_PATH, "utf8"));
      if (existing?.pid) {
        try {
          process.kill(existing.pid, 0);
          throw new Error(`Another growth run (PID ${existing.pid}) is active.`);
        } catch (err) {
          if (err.code !== "ESRCH") throw err;
        }
      }
    } catch (e) {
      if (e.message.includes("Another growth run")) throw e;
    }
  }
  fs.writeFileSync(LOCK_PATH, JSON.stringify({ pid: process.pid, startedAt: Date.now() }), "utf8");
}

function releaseLock() {
  try {
    fs.unlinkSync(LOCK_PATH);
  } catch {}
}

function runScript(relPath, args) {
  return execFileSync("node", [path.join(ROOT, relPath), ...args], {
    encoding: "utf8",
    timeout: 90_000,
  });
}

function main() {
  const args = process.argv.slice(2);
  const queue = JSON.parse(fs.readFileSync(QUEUE_PATH, "utf8"));

  if (args.includes("--pause")) {
    queue.paused = true;
    fs.writeFileSync(QUEUE_PATH, JSON.stringify(queue, null, 2) + "\n", "utf8");
    appendAudit({ action: "pause", status: "paused" });
    console.log("Autonomous growth runs PAUSED (`growth/queue.json` paused=true).");
    return;
  }

  if (args.includes("--resume")) {
    queue.paused = false;
    fs.writeFileSync(QUEUE_PATH, JSON.stringify(queue, null, 2) + "\n", "utf8");
    appendAudit({ action: "resume", status: "active" });
    console.log("Autonomous growth runs RESUMED (`growth/queue.json` paused=false).");
    return;
  }

  if (queue.paused) {
    appendAudit({ action: "scheduled_check", status: "skipped_paused" });
    console.log("SKIPPED: Growth automation is paused (`growth/queue.json` paused=true). Run with --resume to re-enable.");
    return;
  }

  acquireLock();
  try {
    const dryRun = args.includes("--dry-run");
    const executeMode = args.includes("--execute");

    // 1. Always audit live SEO/AEO health first (₹0 curl check)
    const aeoRaw = runScript("scripts/seo/seo-ops.mjs", [
      "live-aeo",
      "https://www.parthkhansali.tech/pomodoro/",
    ]);
    const aeo = JSON.parse(aeoRaw);

    // 2. Check channel / auth readiness safely (never crashes if Brave isn't open unless needed)
    let statusObj = null;
    try {
      const statusRaw = runScript("scripts/seo/seo-ops.mjs", ["status"]);
      statusObj = JSON.parse(statusRaw);
    } catch (e) {
      statusObj = { error: e.message };
    }

    const published = JSON.parse(fs.readFileSync(PUBLISHED_PATH, "utf8"));
    const brandDocs = [
      "KNOWLEDGE_BASE.md",
      "PERSONAL_BRAND.md",
      "VOICE_AND_STYLE.md",
      "PLATFORM_STRATEGY.md",
      "PUBLISHING_CHECKLIST.md",
    ];
    const missingBrandDocs = brandDocs.filter(
      (f) => !fs.existsSync(path.join(GROWTH_DIR, f))
    );
    const pendingItems = (queue.items || [])
      .filter((it) => it.status !== "published")
      .sort((a, b) => (b.priority || 0) - (a.priority || 0));

    let actionTaken = "monitor_only";
    const notes = [];

    if (executeMode && pendingItems.length > 0 && !dryRun) {
      const top = pendingItems[0];
      notes.push(`Top opportunity: ${top.id} (${top.title})`);
      if (top.status === "queued_for_syndication" && statusObj?.apisConfigured?.DEVTO_API_KEY) {
        // Additional API-driven publishing handled cleanly when keys exist
        actionTaken = "ready_for_api_publish";
      } else {
        actionTaken = "queued_verified";
      }
    }

    const summary = {
      paused: queue.paused,
      dryRun,
      mode: executeMode ? "execute" : "monitor",
      brandSystemReady: missingBrandDocs.length === 0,
      missingBrandDocs,
      liveAeo: aeo,
      apisConfigured: statusObj?.apisConfigured || null,
      browserSessions: statusObj?.browserSessions || null,
      pendingQueueCount: pendingItems.length,
      nextPriorityItem: pendingItems[0] || null,
      publishedCount: (published.entries || []).length,
      actionTaken,
      notes,
    };

    appendAudit({
      action: executeMode ? "growth_execute" : "growth_monitor",
      status: "ok",
      pendingCount: pendingItems.length,
      nextId: pendingItems[0]?.id || null,
    });

    console.log(JSON.stringify(summary, null, 2));
  } finally {
    releaseLock();
  }
}

main();
