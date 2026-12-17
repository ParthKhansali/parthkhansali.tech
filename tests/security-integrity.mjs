import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import ts from "typescript";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function parseEmulatorHost() {
  const raw = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
  const [host, portStr] = raw.split(":");
  return { host: host || "127.0.0.1", port: Number(portStr || 8080) };
}

function loadStudioHelpersFromSource() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pk-studio-helpers-"));
  const transpileFile = (srcRel, outName, rewriteImports = (s) => s) => {
    const srcText = fs.readFileSync(path.join(ROOT, srcRel), "utf8");
    const rewritten = rewriteImports(srcText);
    const out = ts.transpileModule(rewritten, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    });
    const outPath = path.join(tmpDir, outName);
    fs.writeFileSync(outPath, out.outputText, "utf8");
    return outPath;
  };

  const rewriteAll = (src) =>
    src
      .replaceAll("@/lib/studio/presets", "./presets.cjs")
      .replaceAll("@/lib/studio/hydration", "./hydration.cjs")
      .replaceAll("@/lib/studio/canvasCoords", "./canvasCoords.cjs")
      .replaceAll("@/lib/studio/widgetRegistry", "./widgetRegistry.cjs");

  transpileFile("src/lib/studio/hydration.ts", "hydration.cjs", rewriteAll);
  transpileFile("src/lib/studio/canvasCoords.ts", "canvasCoords.cjs", rewriteAll);
  transpileFile("src/lib/studio/widgetRegistry.ts", "widgetRegistry.cjs", rewriteAll);
  transpileFile("src/lib/studio/presets.ts", "presets.cjs", rewriteAll);
  const helpersPath = transpileFile(
    "src/lib/studio/useStudioStoreHelpers.ts",
    "helpers.cjs",
    rewriteAll
  );
  const req = createRequire(import.meta.url);
  return {
    presets: req(path.join(tmpDir, "presets.cjs")),
    helpers: req(helpersPath),
    cleanup: () => fs.rmSync(tmpDir, { recursive: true, force: true }),
  };
}

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL  ${name}`);
    console.error(err);
  }
}

async function main() {
  const { host, port } = parseEmulatorHost();
  const rules = fs.readFileSync(path.join(ROOT, "firestore.rules"), "utf8");

  const testEnv = await initializeTestEnvironment({
    projectId: "portfolio-2addd",
    firestore: { rules, host, port },
  });

  const userA = testEnv.authenticatedContext("uid_alice", {
    name: "Alice Learner",
    email: "alice@example.com",
    email_verified: true,
  });
  const userB = testEnv.authenticatedContext("uid_bob", {
    name: "Bob Student",
    email: "bob@example.com",
    email_verified: true,
  });
  const adminUser = testEnv.authenticatedContext("uid_parth_admin", {
    name: "Parth Khansali",
    email: "parthkhansali@gmail.com",
    email_verified: true,
  });
  const parthLiveUser = testEnv.authenticatedContext("uid_parth_413", {
    name: "Parth Khansali",
    email: "parthkhansali@gmail.com",
    email_verified: true,
  });
  const guest = testEnv.unauthenticatedContext();

  const dbA = userA.firestore();
  const dbB = userB.firestore();
  const dbAdmin = adminUser.firestore();
  const dbParthLive = parthLiveUser.firestore();
  const dbGuest = guest.firestore();

  const { presets, helpers, cleanup: cleanupTmp } = loadStudioHelpersFromSource();

  try {
    await testEnv.clearFirestore();

    // -----------------------------------------------------------------
    // P0: Community Statistics & Registration Deduplication
    // -----------------------------------------------------------------
    await test("P0 rejects arbitrary direct write to studio_metrics without registration/session binding", async () => {
      await assertFails(
        setDoc(doc(dbA, "studio_metrics", "shard_0"), {
          uniqueUsers: 999,
          totalSessions: 500,
          totalMinutes: 10000,
          lastEventKind: "registration",
          lastEventUid: "uid_alice",
          lastSessionDocId: null,
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(dbGuest, "studio_metrics", "shard_0"), {
          uniqueUsers: 1,
          totalSessions: 0,
          totalMinutes: 0,
          lastEventKind: "registration",
          lastEventUid: "anon",
          lastSessionDocId: null,
          updatedAt: serverTimestamp(),
        })
      );
    });

    await test("P0 allows atomic UID registration once and blocks duplicate replay", async () => {
      const batch1 = writeBatch(dbA);
      batch1.set(doc(dbA, "studio_registrations", "uid_alice"), {
        uid: "uid_alice",
        shardId: "shard_0",
        createdAt: serverTimestamp(),
      });
      batch1.set(doc(dbA, "studio_metrics", "shard_0"), {
        uniqueUsers: 1,
        totalSessions: 0,
        totalMinutes: 0,
        lastEventKind: "registration",
        lastEventUid: "uid_alice",
        lastSessionDocId: null,
        updatedAt: serverTimestamp(),
      });
      await assertSucceeds(batch1.commit());

      // Second registration replay by same UID on another shard must fail
      const batchReplay = writeBatch(dbA);
      batchReplay.set(doc(dbA, "studio_registrations", "uid_alice"), {
        uid: "uid_alice",
        shardId: "shard_1",
        createdAt: serverTimestamp(),
      });
      batchReplay.set(doc(dbA, "studio_metrics", "shard_1"), {
        uniqueUsers: 1,
        totalSessions: 0,
        totalMinutes: 0,
        lastEventKind: "registration",
        lastEventUid: "uid_alice",
        lastSessionDocId: null,
        updatedAt: serverTimestamp(),
      });
      await assertFails(batchReplay.commit());

      // Guest read of sharded community stats works within limit(4)
      const snap = await assertSucceeds(
        getDocs(query(collection(dbGuest, "studio_metrics"), limit(4)))
      );
      assert.equal(snap.size, 1);
      assert.equal(snap.docs[0].data().uniqueUsers, 1);
    });

    // -----------------------------------------------------------------
    // P0: Session Validation, Replay Protection, Daily Caps & Leaderboard
    // -----------------------------------------------------------------
    await test("P0 rejects unauthenticated leaderboard reads and arbitrary metric inflation", async () => {
      await assertFails(
        getDocs(
          query(
            collection(dbGuest, "studio_leaderboard"),
            orderBy("totalMinutes", "desc"),
            limit(10)
          )
        )
      );

      // Cheat attempt: update leaderboard directly without a newly created studio_sessions doc
      await assertFails(
        setDoc(doc(dbA, "studio_leaderboard", "uid_alice"), {
          uid: "uid_alice",
          displayName: "Alice Learner",
          avatar: null,
          totalMinutes: 5000,
          sessionsCount: 1,
          weeklyMinutes: 5000,
          weeklySessions: 1,
          weekKey: "2026-W50",
          dailyDateKey: "2026-12-08",
          dailyMinutes: 5000,
          dailySessions: 1,
          streakDays: 3,
          lastSessionDocId: "uid_alice_fake_999",
          lastSessionMinutes: 25,
          lastSubject: "Algorithms",
          lastMode: "pomodoro",
          updatedAt: serverTimestamp(),
        })
      );
    });

    await test("P0 rejects tampered session timestamps and mismatched creditedMinutes", async () => {
      const now = Date.now();
      const badBatchFuture = writeBatch(dbA);
      badBatchFuture.set(doc(dbA, "studio_sessions", "uid_alice_future001"), {
        uid: "uid_alice",
        sessionId: "future001",
        shardId: "shard_0",
        startedAtMs: now,
        endedAtMs: now + 3600_000,
        durationSeconds: 3600,
        creditedMinutes: 60,
        mode: "pomodoro",
        subject: "Physics",
        weekKey: "2026-W50",
        dateKey: "2026-12-08",
        createdAt: serverTimestamp(),
      });
      badBatchFuture.set(doc(dbA, "studio_metrics", "shard_0"), {
        uniqueUsers: 1,
        totalSessions: 1,
        totalMinutes: 60,
        lastEventKind: "session",
        lastEventUid: "uid_alice",
        lastSessionDocId: "uid_alice_future001",
        updatedAt: serverTimestamp(),
      });
      await assertFails(badBatchFuture.commit());

      // Claiming 120 creditedMinutes for 300 durationSeconds (5 min) must fail
      const badBatchRatio = writeBatch(dbA);
      badBatchRatio.set(doc(dbA, "studio_sessions", "uid_alice_ratio0001"), {
        uid: "uid_alice",
        sessionId: "ratio0001",
        shardId: "shard_0",
        startedAtMs: now - 300_000,
        endedAtMs: now,
        durationSeconds: 300,
        creditedMinutes: 120,
        mode: "pomodoro",
        subject: "Physics",
        weekKey: "2026-W50",
        dateKey: "2026-12-08",
        createdAt: serverTimestamp(),
      });
      badBatchRatio.set(doc(dbA, "studio_metrics", "shard_0"), {
        uniqueUsers: 1,
        totalSessions: 1,
        totalMinutes: 120,
        lastEventKind: "session",
        lastEventUid: "uid_alice",
        lastSessionDocId: "uid_alice_ratio0001",
        updatedAt: serverTimestamp(),
      });
      await assertFails(badBatchRatio.commit());
    });

    await test("P0 allows atomic verified session + metrics + opt-in leaderboard and blocks replay", async () => {
      const ended = Date.now();
      const started = ended - 1500_000;
      const batch = writeBatch(dbA);
      const sessDocId = "uid_alice_sess_0001";
      batch.set(doc(dbA, "studio_sessions", sessDocId), {
        uid: "uid_alice",
        sessionId: "sess_0001",
        shardId: "shard_0",
        startedAtMs: started,
        endedAtMs: ended,
        durationSeconds: 1500,
        creditedMinutes: 25,
        mode: "pomodoro",
        subject: "Distributed Systems",
        weekKey: "2026-W50",
        dateKey: "2026-12-08",
        createdAt: serverTimestamp(),
      });
      batch.set(doc(dbA, "studio_metrics", "shard_0"), {
        uniqueUsers: 1,
        totalSessions: 1,
        totalMinutes: 25,
        lastEventKind: "session",
        lastEventUid: "uid_alice",
        lastSessionDocId: sessDocId,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(dbA, "studio_leaderboard", "uid_alice"), {
        uid: "uid_alice",
        displayName: "Alice Learner",
        avatar: null,
        totalMinutes: 25,
        sessionsCount: 1,
        weeklyMinutes: 25,
        weeklySessions: 1,
        weekKey: "2026-W50",
        dailyDateKey: "2026-12-08",
        dailyMinutes: 25,
        dailySessions: 1,
        streakDays: 1,
        lastSessionDocId: sessDocId,
        lastSessionMinutes: 25,
        lastSubject: "Distributed Systems",
        lastMode: "pomodoro",
        updatedAt: serverTimestamp(),
      });
      await assertSucceeds(batch.commit());

      // Exact session replay using a fresh WriteBatch must fail against Firestore rules
      const replayBatch = writeBatch(dbA);
      replayBatch.set(doc(dbA, "studio_sessions", sessDocId), {
        uid: "uid_alice",
        sessionId: "sess_0001",
        shardId: "shard_0",
        startedAtMs: started,
        endedAtMs: ended,
        durationSeconds: 1500,
        creditedMinutes: 25,
        mode: "pomodoro",
        subject: "Distributed Systems",
        weekKey: "2026-W50",
        dateKey: "2026-12-08",
        createdAt: serverTimestamp(),
      });
      replayBatch.set(doc(dbA, "studio_metrics", "shard_0"), {
        uniqueUsers: 1,
        totalSessions: 2,
        totalMinutes: 50,
        lastEventKind: "session",
        lastEventUid: "uid_alice",
        lastSessionDocId: sessDocId,
        updatedAt: serverTimestamp(),
      });
      replayBatch.set(doc(dbA, "studio_leaderboard", "uid_alice"), {
        uid: "uid_alice",
        displayName: "Alice Learner",
        avatar: null,
        totalMinutes: 50,
        sessionsCount: 2,
        weeklyMinutes: 50,
        weeklySessions: 2,
        weekKey: "2026-W50",
        dailyDateKey: "2026-12-08",
        dailyMinutes: 50,
        dailySessions: 2,
        streakDays: 1,
        lastSessionDocId: sessDocId,
        lastSessionMinutes: 25,
        lastSubject: "Distributed Systems",
        lastMode: "pomodoro",
        updatedAt: serverTimestamp(),
      });
      await assertFails(replayBatch.commit());
    });

    await test("P0 enforces daily caps (1440m / 48 sessions) and weekly filter before sort+limit", async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const adminDb = ctx.firestore();
        const pastTs = Timestamp.fromMillis(Date.now() - 30_000);
        // Stale prior-week leader with huge score that MUST NOT displace current week entries
        await setDoc(doc(adminDb, "studio_leaderboard", "uid_stale_leader"), {
          uid: "uid_stale_leader",
          displayName: "Prior Week Champion",
          avatar: null,
          totalMinutes: 9000,
          sessionsCount: 90,
          weeklyMinutes: 4000,
          weeklySessions: 40,
          weekKey: "2026-W49",
          dailyDateKey: "2026-12-01",
          dailyMinutes: 120,
          dailySessions: 2,
          streakDays: 14,
          lastSessionDocId: "uid_stale_leader_old_1",
          lastSessionMinutes: 60,
          lastSubject: "Compiler Design",
          lastMode: "marathon",
          updatedAt: pastTs,
        });
        // Seed Bob near daily limit (1430 / 1440 minutes) with elapsed 30s cooldown
        await setDoc(doc(adminDb, "studio_leaderboard", "uid_bob"), {
          uid: "uid_bob",
          displayName: "Bob Student",
          avatar: null,
          totalMinutes: 1430,
          sessionsCount: 20,
          weeklyMinutes: 1430,
          weeklySessions: 20,
          weekKey: "2026-W50",
          dailyDateKey: "2026-12-08",
          dailyMinutes: 1430,
          dailySessions: 20,
          streakDays: 2,
          lastSessionDocId: "uid_bob_seed_0001",
          lastSessionMinutes: 60,
          lastSubject: "Linear Algebra",
          lastMode: "pomodoro",
          updatedAt: pastTs,
        });
      });

      // Bob adding 30 more minutes on 2026-12-08 exceeds 1440 dailyMinutes cap -> fail
      const ended = Date.now();
      const overCapBatch = writeBatch(dbB);
      overCapBatch.set(doc(dbB, "studio_sessions", "uid_bob_overcap01"), {
        uid: "uid_bob",
        sessionId: "overcap01",
        shardId: "shard_1",
        startedAtMs: ended - 1800_000,
        endedAtMs: ended,
        durationSeconds: 1800,
        creditedMinutes: 30,
        mode: "pomodoro",
        subject: "Linear Algebra",
        weekKey: "2026-W50",
        dateKey: "2026-12-08",
        createdAt: serverTimestamp(),
      });
      overCapBatch.set(doc(dbB, "studio_metrics", "shard_1"), {
        uniqueUsers: 0,
        totalSessions: 1,
        totalMinutes: 30,
        lastEventKind: "session",
        lastEventUid: "uid_bob",
        lastSessionDocId: "uid_bob_overcap01",
        updatedAt: serverTimestamp(),
      });
      overCapBatch.set(doc(dbB, "studio_leaderboard", "uid_bob"), {
        uid: "uid_bob",
        displayName: "Bob Student",
        avatar: null,
        totalMinutes: 1460,
        sessionsCount: 21,
        weeklyMinutes: 1460,
        weeklySessions: 21,
        weekKey: "2026-W50",
        dailyDateKey: "2026-12-08",
        dailyMinutes: 1460,
        dailySessions: 21,
        streakDays: 2,
        lastSessionDocId: "uid_bob_overcap01",
        lastSessionMinutes: 30,
        lastSubject: "Linear Algebra",
        lastMode: "pomodoro",
        updatedAt: serverTimestamp(),
      });
      await assertFails(overCapBatch.commit());

      // Attempting 49th session on same day fails dailySessions <= 48 cap
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await updateDoc(doc(ctx.firestore(), "studio_leaderboard", "uid_bob"), {
          dailyMinutes: 480,
          dailySessions: 48,
        });
      });
      const overSessBatch = writeBatch(dbB);
      overSessBatch.set(doc(dbB, "studio_sessions", "uid_bob_overcap02"), {
        uid: "uid_bob",
        sessionId: "overcap02",
        shardId: "shard_1",
        startedAtMs: ended - 600_000,
        endedAtMs: ended,
        durationSeconds: 600,
        creditedMinutes: 10,
        mode: "pomodoro",
        subject: "Linear Algebra",
        weekKey: "2026-W50",
        dateKey: "2026-12-08",
        createdAt: serverTimestamp(),
      });
      overSessBatch.set(doc(dbB, "studio_metrics", "shard_1"), {
        uniqueUsers: 0,
        totalSessions: 1,
        totalMinutes: 10,
        lastEventKind: "session",
        lastEventUid: "uid_bob",
        lastSessionDocId: "uid_bob_overcap02",
        updatedAt: serverTimestamp(),
      });
      overSessBatch.set(doc(dbB, "studio_leaderboard", "uid_bob"), {
        uid: "uid_bob",
        displayName: "Bob Student",
        avatar: null,
        totalMinutes: 1440,
        sessionsCount: 21,
        weeklyMinutes: 1440,
        weeklySessions: 21,
        weekKey: "2026-W50",
        dailyDateKey: "2026-12-08",
        dailyMinutes: 490,
        dailySessions: 49,
        streakDays: 2,
        lastSessionDocId: "uid_bob_overcap02",
        lastSessionMinutes: 10,
        lastSubject: "Linear Algebra",
        lastMode: "pomodoro",
        updatedAt: serverTimestamp(),
      });
      await assertFails(overSessBatch.commit());

      // Querying weekly cohort filters weekKey BEFORE sorting + limiting
      const weeklyQ = query(
        collection(dbA, "studio_leaderboard"),
        where("weekKey", "==", "2026-W50"),
        orderBy("weeklyMinutes", "desc"),
        limit(25)
      );
      const weeklySnap = await assertSucceeds(getDocs(weeklyQ));
      const weeklyUids = weeklySnap.docs.map((d) => d.id);
      assert.deepEqual(weeklyUids, ["uid_bob", "uid_alice"]);
      assert.ok(!weeklyUids.includes("uid_stale_leader"));
    });

    // -----------------------------------------------------------------
    // P0: Leaderboard Discord Card Cosmetic Updates & Tamper Prevention
    // -----------------------------------------------------------------
    await test("P0 allows owner cosmetic updates while blocking metric tampering, invalid enums, and cooldown bypass", async () => {
      const seedPastTs = Timestamp.fromMillis(Date.now() - 20_000);
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), "studio_leaderboard", "uid_alice"), {
          uid: "uid_alice",
          displayName: "Alice Learner",
          avatar: null,
          totalMinutes: 4200,
          sessionsCount: 28,
          weeklyMinutes: 1400,
          weeklySessions: 7,
          weekKey: "2026-W50",
          dailyDateKey: "2026-12-08",
          dailyMinutes: 240,
          dailySessions: 2,
          streakDays: 10,
          lastSessionDocId: "uid_alice_seed70h",
          lastSessionMinutes: 120,
          lastSubject: "Algorithms",
          lastMode: "pomodoro",
          updatedAt: seedPastTs,
        });
      });

      const baseDoc = {
        uid: "uid_alice",
        displayName: "Alice Learner",
        avatar: null,
        totalMinutes: 4200,
        sessionsCount: 28,
        weeklyMinutes: 1400,
        weeklySessions: 7,
        weekKey: "2026-W50",
        dailyDateKey: "2026-12-08",
        dailyMinutes: 240,
        dailySessions: 2,
        streakDays: 10,
        lastSessionDocId: "uid_alice_seed70h",
        lastSessionMinutes: 120,
        lastSubject: "Algorithms",
        lastMode: "pomodoro",
        updatedAt: serverTimestamp(),
      };

      // Owner cannot tamper metrics alongside cosmetic change
      await assertFails(
        setDoc(doc(dbA, "studio_leaderboard", "uid_alice"), {
          ...baseDoc,
          totalMinutes: 99999,
          activeSpiritId: "shark-cat",
          avatarFrameId: "shark-cat",
          bannerId: "shark-cat",
        })
      );

      // Owner cannot submit an invalid spirit/cosmetic enum
      await assertFails(
        setDoc(doc(dbA, "studio_leaderboard", "uid_alice"), {
          ...baseDoc,
          activeSpiritId: "hacked-dragon",
        })
      );

      // Non-owner cannot overwrite Alice's cosmetics
      await assertFails(
        setDoc(doc(dbB, "studio_leaderboard", "uid_alice"), {
          ...baseDoc,
          activeSpiritId: "shark-cat",
        })
      );

      // Valid owner cosmetic equip after >10s cooldown succeeds and persists
      await assertSucceeds(
        setDoc(doc(dbA, "studio_leaderboard", "uid_alice"), {
          ...baseDoc,
          activeSpiritId: "shark-cat",
          avatarFrameId: "shark-cat",
          bannerId: "shark-cat",
          profileEffectId: "none",
          spiritLevel: 8,
          unlockedSpiritCount: 8,
          hydrationStreakDays: 14,
        })
      );

      // Second immediate cosmetic write within 10s cooldown is blocked
      await assertFails(
        setDoc(doc(dbA, "studio_leaderboard", "uid_alice"), {
          ...baseDoc,
          activeSpiritId: "oak-dryad",
          avatarFrameId: "oak-dryad",
          bannerId: "oak-dryad",
          profileEffectId: "none",
          spiritLevel: 8,
          unlockedSpiritCount: 8,
          hydrationStreakDays: 14,
        })
      );

      const savedSnap = await assertSucceeds(getDoc(doc(dbB, "studio_leaderboard", "uid_alice")));
      assert.equal(savedSnap.data().activeSpiritId, "shark-cat");
      assert.equal(savedSnap.data().avatarFrameId, "shark-cat");
      assert.equal(savedSnap.data().bannerId, "shark-cat");
      assert.equal(savedSnap.data().totalMinutes, 4200);

      // Admin user ("Parth Khansali") can hold 70h (4200m) + full unlocks and update leaderboard cosmetics
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), "studio_leaderboard", "uid_parth_admin"), {
          uid: "uid_parth_admin",
          displayName: "Parth Khansali",
          avatar: null,
          totalMinutes: 4200,
          sessionsCount: 12,
          weeklyMinutes: 1400,
          weeklySessions: 4,
          weekKey: "2026-W50",
          dailyDateKey: "2026-12-17",
          dailyMinutes: 180,
          dailySessions: 2,
          streakDays: 21,
          lastSessionDocId: "uid_parth_admin_s70",
          lastSessionMinutes: 90,
          lastSubject: "Systems Design",
          lastMode: "pomodoro",
          activeSpiritId: "shark-cat",
          avatarFrameId: "shark-cat",
          bannerId: "shark-cat",
          profileEffectId: "none",
          spiritLevel: 12,
          unlockedSpiritCount: 8,
          hydrationStreakDays: 14,
          updatedAt: seedPastTs,
        });
      });

      const adminRead = await assertSucceeds(getDoc(doc(dbB, "studio_leaderboard", "uid_parth_admin")));
      assert.equal(adminRead.data().totalMinutes, 4200);
      assert.equal(adminRead.data().unlockedSpiritCount, 8);
      assert.equal(adminRead.data().activeSpiritId, "shark-cat");

      // Admin can switch equipped cosmetic set cleanly after 10s cooldown without altering focus metrics
      await assertSucceeds(
        setDoc(doc(dbAdmin, "studio_leaderboard", "uid_parth_admin"), {
          uid: "uid_parth_admin",
          displayName: "Parth Khansali",
          avatar: null,
          totalMinutes: 4200,
          sessionsCount: 12,
          weeklyMinutes: 1400,
          weeklySessions: 4,
          weekKey: "2026-W50",
          dailyDateKey: "2026-12-17",
          dailyMinutes: 180,
          dailySessions: 2,
          streakDays: 21,
          lastSessionDocId: "uid_parth_admin_s70",
          lastSessionMinutes: 90,
          lastSubject: "Systems Design",
          lastMode: "pomodoro",
          activeSpiritId: "ocean-whale",
          avatarFrameId: "ocean-whale",
          bannerId: "ocean-whale",
          profileEffectId: "none",
          spiritLevel: 12,
          unlockedSpiritCount: 8,
          hydrationStreakDays: 14,
          updatedAt: serverTimestamp(),
        })
      );

      // Unauthenticated users remain blocked from reading leaderboard
      await assertFails(getDoc(doc(dbGuest, "studio_leaderboard", "uid_alice")));
    });

    // -----------------------------------------------------------------
    // P0/P1: studio_profiles Access, Revision Conflict, Cooldown & Deletion
    // -----------------------------------------------------------------
    await test("P0/P1 enforces studio_profiles owner-only access, revision lock, and deletion", async () => {
      // List is blocked even for authenticated users
      await assertFails(getDocs(query(collection(dbA, "studio_profiles"), limit(5))));

      // Alice creates revision 1 with shareToLeaderboard: false (opt-in default)
      await assertSucceeds(
        setDoc(doc(dbA, "studio_profiles", "uid_alice"), {
          uid: "uid_alice",
          stateJson: JSON.stringify({
            logs: [{ id: "sess_0001", dateKey: "2026-12-08", startedAt: 1000, endedAt: 2500, durationSeconds: 1500, mode: "pomodoro", subject: "OS" }],
          }),
          sessionsCount: 1,
          totalFocusSeconds: 1500,
          shareToLeaderboard: false,
          revision: 1,
          updatedAt: serverTimestamp(),
        })
      );

      // Bob cannot read, overwrite, or delete Alice's profile
      await assertFails(getDoc(doc(dbB, "studio_profiles", "uid_alice")));
      await assertFails(deleteDoc(doc(dbB, "studio_profiles", "uid_alice")));

      // Immediate update (< 10s cooldown) OR wrong revision (revision: 1) must fail
      await assertFails(
        setDoc(doc(dbA, "studio_profiles", "uid_alice"), {
          uid: "uid_alice",
          stateJson: JSON.stringify({ logs: [{ id: "sess_0001" }, { id: "sess_0002" }] }),
          sessionsCount: 2,
          totalFocusSeconds: 3000,
          shareToLeaderboard: false,
          revision: 2,
          updatedAt: serverTimestamp(),
        })
      );

      // Simulate 20s elapsed and test transaction optimistic revision conflict (Device 2 merges Device 1)
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await updateDoc(doc(ctx.firestore(), "studio_profiles", "uid_alice"), {
          updatedAt: Timestamp.fromMillis(Date.now() - 20_000),
        });
      });

      // Stale write trying to reuse revision 1 fails
      await assertFails(
        setDoc(doc(dbA, "studio_profiles", "uid_alice"), {
          uid: "uid_alice",
          stateJson: JSON.stringify({ logs: [] }),
          sessionsCount: 0,
          totalFocusSeconds: 0,
          shareToLeaderboard: false,
          revision: 1,
          updatedAt: serverTimestamp(),
        })
      );

      // Valid optimistic transaction merges concurrent Device 1 + Device 2 logs cleanly (rev 1 -> 2)
      const dev2Local = {
        ...presets.INITIAL_STUDIO_STATE,
        logs: [{ id: "sess_dev2", dateKey: "2026-12-08", startedAt: 2000, endedAt: 3500, durationSeconds: 1500, mode: "pomodoro", subject: "DB" }],
      };
      await assertSucceeds(
        runTransaction(dbA, async (tx) => {
          const ref = doc(dbA, "studio_profiles", "uid_alice");
          const snap = await tx.get(ref);
          const remoteRev = snap.data().revision;
          const remoteParsed = helpers.safeParseState(snap.data().stateJson);
          const mergedRemoteAndLocal = helpers.mergeStudioStates(remoteParsed, dev2Local);
          assert.equal(mergedRemoteAndLocal.logs.length, 2);
          tx.set(ref, {
            uid: "uid_alice",
            stateJson: JSON.stringify(mergedRemoteAndLocal),
            sessionsCount: 2,
            totalFocusSeconds: 3000,
            shareToLeaderboard: false,
            revision: remoteRev + 1,
            updatedAt: serverTimestamp(),
          });
        })
      );
      const afterMergeSnap = await assertSucceeds(getDoc(doc(dbA, "studio_profiles", "uid_alice")));
      const afterMergeParsed = helpers.safeParseState(afterMergeSnap.data().stateJson);
      assert.deepEqual(afterMergeParsed.logs.map((l) => l.id), ["sess_0001", "sess_dev2"]);

      // Legacy document without `revision` upgrades cleanly to revision 1 after cooldown
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), "studio_profiles", "uid_bob"), {
          uid: "uid_bob",
          stateJson: JSON.stringify({ logs: [] }),
          sessionsCount: 0,
          totalFocusSeconds: 0,
          shareToLeaderboard: false,
          updatedAt: Timestamp.fromMillis(Date.now() - 20_000),
        });
      });
      await assertSucceeds(
        setDoc(doc(dbB, "studio_profiles", "uid_bob"), {
          uid: "uid_bob",
          stateJson: JSON.stringify({ logs: [{ id: "legacy_ok" }] }),
          sessionsCount: 1,
          totalFocusSeconds: 900,
          shareToLeaderboard: false,
          revision: 1,
          updatedAt: serverTimestamp(),
        })
      );

      // Privacy deletion: Alice deletes her own profile, leaderboard entry, and owned sessions; Bob cannot delete Alice's session
      await assertFails(deleteDoc(doc(dbB, "studio_sessions", "uid_alice_sess_0001")));
      await assertSucceeds(deleteDoc(doc(dbA, "studio_leaderboard", "uid_alice")));
      await assertSucceeds(deleteDoc(doc(dbA, "studio_profiles", "uid_alice")));
      await assertSucceeds(deleteDoc(doc(dbA, "studio_sessions", "uid_alice_sess_0001")));
    });

    // -----------------------------------------------------------------
    // P1: Lounge 1:1 Message Binding, Anti-Impersonation & Spam Protection
    // -----------------------------------------------------------------
    await test("P1 binds lounge_rate_limits 1:1 to lounge_messages, blocks spoofing/XSS, and enforces 20s cooldown", async () => {
      // Forging rate limit doc without corresponding message fails
      await assertFails(
        setDoc(doc(dbA, "lounge_rate_limits", "uid_alice"), {
          uid: "uid_alice",
          lastPostAt: serverTimestamp(),
          lastMessageId: "nonexistent_msg",
        })
      );

      // Mismatched batch (rate limit claims msg_other instead of msg_real) fails
      const mismatchBatch = writeBatch(dbA);
      mismatchBatch.set(doc(dbA, "lounge_messages", "msg_real"), {
        uid: "uid_alice",
        name: "Alice Learner",
        text: "Hello wall!",
        clientId: "client_1",
        avatar: null,
        createdAt: serverTimestamp(),
      });
      mismatchBatch.set(doc(dbA, "lounge_rate_limits", "uid_alice"), {
        uid: "uid_alice",
        lastPostAt: serverTimestamp(),
        lastMessageId: "msg_other",
      });
      await assertFails(mismatchBatch.commit());

      // Impersonating host name "Parth" as non-owner email fails; SVG drawing fails
      const spoofBatch = writeBatch(dbA);
      spoofBatch.set(doc(dbA, "lounge_messages", "msg_spoof"), {
        uid: "uid_alice",
        name: "Parth",
        text: "Fake admin post",
        clientId: "client_1",
        avatar: null,
        createdAt: serverTimestamp(),
      });
      spoofBatch.set(doc(dbA, "lounge_rate_limits", "uid_alice"), {
        uid: "uid_alice",
        lastPostAt: serverTimestamp(),
        lastMessageId: "msg_spoof",
      });
      await assertFails(spoofBatch.commit());

      const svgBatch = writeBatch(dbA);
      svgBatch.set(doc(dbA, "lounge_messages", "msg_svg"), {
        uid: "uid_alice",
        name: "Alice Learner",
        text: "sketch",
        clientId: "client_1",
        avatar: null,
        drawing: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
        createdAt: serverTimestamp(),
      });
      svgBatch.set(doc(dbA, "lounge_rate_limits", "uid_alice"), {
        uid: "uid_alice",
        lastPostAt: serverTimestamp(),
        lastMessageId: "msg_svg",
      });
      await assertFails(svgBatch.commit());

      // Valid 1:1 batch succeeds
      const okBatch = writeBatch(dbA);
      okBatch.set(doc(dbA, "lounge_messages", "msg_alice_1"), {
        uid: "uid_alice",
        name: "Alice Learner",
        text: "Minimalist timer works nicely!",
        clientId: "client_1",
        avatar: "https://lh3.googleusercontent.com/a/example",
        createdAt: serverTimestamp(),
      });
      okBatch.set(doc(dbA, "lounge_rate_limits", "uid_alice"), {
        uid: "uid_alice",
        lastPostAt: serverTimestamp(),
        lastMessageId: "msg_alice_1",
      });
      await assertSucceeds(okBatch.commit());

      // Rapid follow-up within 20s cooldown fails
      const burstBatch = writeBatch(dbA);
      burstBatch.set(doc(dbA, "lounge_messages", "msg_alice_2"), {
        uid: "uid_alice",
        name: "Alice Learner",
        text: "Spam burst!",
        clientId: "client_1",
        avatar: null,
        createdAt: serverTimestamp(),
      });
      burstBatch.set(doc(dbA, "lounge_rate_limits", "uid_alice"), {
        uid: "uid_alice",
        lastPostAt: serverTimestamp(),
        lastMessageId: "msg_alice_2",
      });
      await assertFails(burstBatch.commit());

      // Admin can post reserved name "Parth Khansali" when token matches verified email
      const adminBatch = writeBatch(dbAdmin);
      adminBatch.set(doc(dbAdmin, "lounge_messages", "msg_admin_1"), {
        uid: "uid_parth_admin",
        name: "Parth Khansali",
        text: "Welcome to the study wall.",
        clientId: "client_admin",
        avatar: null,
        createdAt: serverTimestamp(),
      });
      adminBatch.set(doc(dbAdmin, "lounge_rate_limits", "uid_parth_admin"), {
        uid: "uid_parth_admin",
        lastPostAt: serverTimestamp(),
        lastMessageId: "msg_admin_1",
      });
      await assertSucceeds(adminBatch.commit());

      // Unbounded lounge list (> 30) blocked, update/delete blocked
      await assertFails(getDocs(query(collection(dbGuest, "lounge_messages"), limit(100))));
      await assertFails(deleteDoc(doc(dbA, "lounge_messages", "msg_alice_1")));
    });

    // -----------------------------------------------------------------
    // P0: Paused 413m Session Clamping, 30-Day Backdate Window & Empty-to-#1 Leaderboard Flow
    // -----------------------------------------------------------------
    await test("P0 verifies paused 413m active-span clamping, 30d backdate boundary, and rank #1 leaderboard query", async () => {
      const now = Date.now();
      const tenDaysAgoEnd = now - 10 * 86400_000;
      const thirtyOneDaysAgoEnd = now - 31 * 86400_000;
      const durationSec = 413 * 60; // 24780s
      const dateStr10d = new Date(tenDaysAgoEnd).toISOString().slice(0, 10);

      // Helper shard read so counters increment accurately without clobbering earlier tests
      const shardSnap = await getDoc(doc(dbParthLive, "studio_metrics", "shard_2"));
      const cur = shardSnap.exists() ? shardSnap.data() : { uniqueUsers: 0, totalSessions: 0, totalMinutes: 0 };

      // 1) Raw un-clamped paused span (started 450m before endedAt for 413m active) fails rule check
      const pausedBatch = writeBatch(dbParthLive);
      pausedBatch.set(doc(dbParthLive, "studio_sessions", "uid_parth_413_rawpaused1"), {
        uid: "uid_parth_413",
        sessionId: "rawpaused1",
        shardId: "shard_2",
        startedAtMs: tenDaysAgoEnd - 450 * 60_000,
        endedAtMs: tenDaysAgoEnd,
        durationSeconds: durationSec,
        creditedMinutes: 413,
        mode: "stopwatch",
        subject: "Deep Architecture",
        weekKey: "2026-W49",
        dateKey: dateStr10d,
        createdAt: serverTimestamp(),
      });
      pausedBatch.set(doc(dbParthLive, "studio_metrics", "shard_2"), {
        uniqueUsers: cur.uniqueUsers || 0,
        totalSessions: (cur.totalSessions || 0) + 1,
        totalMinutes: (cur.totalMinutes || 0) + 413,
        lastEventKind: "session",
        lastEventUid: "uid_parth_413",
        lastSessionDocId: "uid_parth_413_rawpaused1",
        updatedAt: serverTimestamp(),
      });
      await assertFails(pausedBatch.commit());

      // 2) Sessions older than 30 days remain blocked
      const staleBatch = writeBatch(dbParthLive);
      staleBatch.set(doc(dbParthLive, "studio_sessions", "uid_parth_413_stale31d0"), {
        uid: "uid_parth_413",
        sessionId: "stale31d0",
        shardId: "shard_2",
        startedAtMs: thirtyOneDaysAgoEnd - durationSec * 1000,
        endedAtMs: thirtyOneDaysAgoEnd,
        durationSeconds: durationSec,
        creditedMinutes: 413,
        mode: "stopwatch",
        subject: "Deep Architecture",
        weekKey: "2026-W46",
        dateKey: new Date(thirtyOneDaysAgoEnd).toISOString().slice(0, 10),
        createdAt: serverTimestamp(),
      });
      staleBatch.set(doc(dbParthLive, "studio_metrics", "shard_2"), {
        uniqueUsers: cur.uniqueUsers || 0,
        totalSessions: (cur.totalSessions || 0) + 1,
        totalMinutes: (cur.totalMinutes || 0) + 413,
        lastEventKind: "session",
        lastEventUid: "uid_parth_413",
        lastSessionDocId: "uid_parth_413_stale31d0",
        updatedAt: serverTimestamp(),
      });
      await assertFails(staleBatch.commit());

      // 3) Clamped active-span 413m session (even 10 days backdated) succeeds & populates leaderboard
      const validBatch = writeBatch(dbParthLive);
      const sessDocId = "uid_parth_413_post413m01";
      validBatch.set(doc(dbParthLive, "studio_sessions", sessDocId), {
        uid: "uid_parth_413",
        sessionId: "post413m01",
        shardId: "shard_2",
        startedAtMs: tenDaysAgoEnd - durationSec * 1000,
        endedAtMs: tenDaysAgoEnd,
        durationSeconds: durationSec,
        creditedMinutes: 413,
        mode: "stopwatch",
        subject: "Deep Architecture",
        weekKey: "2026-W49",
        dateKey: dateStr10d,
        createdAt: serverTimestamp(),
      });
      validBatch.set(doc(dbParthLive, "studio_metrics", "shard_2"), {
        uniqueUsers: cur.uniqueUsers || 0,
        totalSessions: (cur.totalSessions || 0) + 1,
        totalMinutes: (cur.totalMinutes || 0) + 413,
        lastEventKind: "session",
        lastEventUid: "uid_parth_413",
        lastSessionDocId: sessDocId,
        updatedAt: serverTimestamp(),
      });
      validBatch.set(doc(dbParthLive, "studio_leaderboard", "uid_parth_413"), {
        uid: "uid_parth_413",
        displayName: "Parth Khansali",
        avatar: null,
        totalMinutes: 413,
        sessionsCount: 1,
        weeklyMinutes: 413,
        weeklySessions: 1,
        weekKey: "2026-W49",
        dailyDateKey: dateStr10d,
        dailyMinutes: 413,
        dailySessions: 1,
        streakDays: 3,
        lastSessionDocId: sessDocId,
        lastSessionMinutes: 413,
        lastSubject: "Deep Architecture",
        lastMode: "stopwatch",
        activeSpiritId: "bonsai-frog",
        avatarFrameId: "bonsai-frog",
        bannerId: "bonsai-frog",
        profileEffectId: "none",
        spiritLevel: 9,
        unlockedSpiritCount: 8,
        hydrationStreakDays: 7,
        updatedAt: serverTimestamp(),
      });
      await assertSucceeds(validBatch.commit());

      const boardAllTime = await assertSucceeds(
        getDocs(query(collection(dbB, "studio_leaderboard"), orderBy("totalMinutes", "desc"), limit(25)))
      );
      const postedEntry = boardAllTime.docs.find((d) => d.id === "uid_parth_413");
      assert.ok(postedEntry, "413m session must appear in All Time leaderboard query");
      assert.equal(postedEntry.data().totalMinutes, 413);
      assert.equal(postedEntry.data().activeSpiritId, "bonsai-frog");
    });

    // -----------------------------------------------------------------
    // P0/P2: Unit Verification of Sync Helpers, History Folding & Asset Defaults
    // -----------------------------------------------------------------
    await test("P0 unit merges logs by unique ID across devices without dropping shorter array or history > 420", () => {
      assert.equal(presets.INITIAL_STUDIO_STATE.background.sceneId, "sunset-selfie-cat");

      const dev1 = {
        ...presets.INITIAL_STUDIO_STATE,
        logs: [
          {
            id: "log-100-aaa",
            dateKey: "2026-12-07",
            startedAt: 1000,
            endedAt: 2000,
            durationSeconds: 1500,
            mode: "pomodoro",
            subject: "DSA",
          },
          {
            id: "log-200-bbb",
            dateKey: "2026-12-07",
            startedAt: 3000,
            endedAt: 4500,
            durationSeconds: 1500,
            mode: "pomodoro",
            subject: "OS",
          },
        ],
      };
      const dev2 = {
        ...presets.INITIAL_STUDIO_STATE,
        logs: [
          {
            id: "log-300-ccc",
            dateKey: "2026-12-08",
            startedAt: 5000,
            endedAt: 8600,
            durationSeconds: 3600,
            mode: "marathon",
            subject: "Networks",
            recallNote: "TCP congestion window",
          },
        ],
      };

      const merged = helpers.mergeStudioStates(dev1, dev2);
      assert.deepEqual(
        merged.logs.map((l) => l.id),
        ["log-100-aaa", "log-200-bbb", "log-300-ccc"]
      );

      // Account-specific key isolation & offline JSON restoration safety
      assert.equal(helpers.studioStorageKeyForUser(undefined), helpers.STUDIO_STORAGE_KEY);
      assert.equal(helpers.studioStorageKeyForUser("alice"), `${helpers.STUDIO_STORAGE_KEY}_uid_alice`);
      assert.notEqual(
        helpers.studioStorageKeyForUser("alice"),
        helpers.studioStorageKeyForUser("bob")
      );
      const corruptedFallback = helpers.safeParseState("{not valid json");
      assert.equal(corruptedFallback.background.sceneId, presets.INITIAL_STUDIO_STATE.background.sceneId);
      const offlineRestored = helpers.safeParseState(
        JSON.stringify({
          logs: dev2.logs,
          dailyArchive: { "2026-11-01": { seconds: 1800, sessions: 1 } },
        })
      );
      assert.equal(offlineRestored.logs.length, 1);
      assert.equal(offlineRestored.dailyArchive["2026-11-01"].seconds, 1800);

      // Folding 500 sessions past 420 preserves total duration & session count via dailyArchive
      const manyLogs = Array.from({ length: 500 }, (_, i) => ({
        id: `log-${i}`,
        dateKey: i < 80 ? "2026-11-01" : "2026-12-08",
        startedAt: i * 1000,
        endedAt: i * 1000 + 600,
        durationSeconds: 600,
        mode: "pomodoro",
        subject: "Math",
      }));
      const folded = helpers.foldExcessLogsIntoArchive(manyLogs, undefined, 420);
      assert.equal(folded.logs.length, 420);
      assert.equal(folded.dailyArchive["2026-11-01"].sessions, 80);
      assert.equal(folded.dailyArchive["2026-11-01"].seconds, 80 * 600);
    });
  } finally {
    cleanupTmp();
    await testEnv.cleanup();
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
