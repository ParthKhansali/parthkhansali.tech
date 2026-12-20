import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function loadStudioModules() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pk-studio-canvas-"));
  const transpile = (srcRel, outName) => {
    const src = fs
      .readFileSync(path.join(ROOT, srcRel), "utf8")
      .replaceAll("@/lib/studio/presets", "./presets.cjs")
      .replaceAll("@/lib/studio/hydration", "./hydration.cjs")
      .replaceAll("@/lib/studio/canvasCoords", "./canvasCoords.cjs")
      .replaceAll("@/lib/studio/snappingEngine", "./snappingEngine.cjs")
      .replaceAll("@/lib/studio/studyAccounting", "./studyAccounting.cjs")
      .replaceAll("@/lib/studio/widgetRegistry", "./widgetRegistry.cjs")
      .replaceAll("@/lib/studio/useStudioStoreHelpers", "./helpers.cjs");
    const out = ts.transpileModule(src, {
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

  const hydrationPath = transpile("src/lib/studio/hydration.ts", "hydration.cjs");
  const canvasCoordsPath = transpile("src/lib/studio/canvasCoords.ts", "canvasCoords.cjs");
  const snappingEnginePath = transpile("src/lib/studio/snappingEngine.ts", "snappingEngine.cjs");
  const studyAccountingPath = transpile("src/lib/studio/studyAccounting.ts", "studyAccounting.cjs");
  const widgetRegistryPath = transpile("src/lib/studio/widgetRegistry.ts", "widgetRegistry.cjs");
  const presetsPath = transpile("src/lib/studio/presets.ts", "presets.cjs");
  const helpersPath = transpile("src/lib/studio/useStudioStoreHelpers.ts", "helpers.cjs");
  const heartbeatPath = transpile("src/lib/studio/timerHeartbeat.ts", "timerHeartbeat.cjs");

  const req = createRequire(import.meta.url);
  const hydration = req(hydrationPath);
  const canvasCoords = req(canvasCoordsPath);
  const snappingEngine = req(snappingEnginePath);
  const studyAccounting = req(studyAccountingPath);
  const widgetRegistry = req(widgetRegistryPath);
  const presets = req(presetsPath);
  const helpers = req(helpersPath);
  const timerHeartbeat = req(heartbeatPath);

  return {
    hydration,
    presets,
    canvasCoords,
    snappingEngine,
    studyAccounting,
    widgetRegistry,
    helpers,
    timerHeartbeat,
    cleanup: () => fs.rmSync(tmpDir, { recursive: true, force: true }),
  };
}

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL  ${name}`);
    console.error(err);
  }
}

const mods = loadStudioModules();

try {
  const {
    hydration,
    presets,
    canvasCoords,
    snappingEngine,
    studyAccounting,
    widgetRegistry,
    helpers,
    timerHeartbeat,
  } = mods;

  test("normalized center x=0.5 remains exact canvas center across windowed, sidebar, fullscreen, and ultrawide", () => {
    const viewports = [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 430, height: 932 },
      { width: 768, height: 1024 },
      { width: 1280, height: 720 },
      { width: 1392, height: 900 }, // Brave windowed with ~48px sidebar
      { width: 1440, height: 900 }, // Fullscreen 1440x900
      { width: 1920, height: 1080 },
      { width: 2560, height: 1440 },
      { width: 3440, height: 1440 },
    ];
    const centeredWidget = {
      id: "clock-center-test",
      kind: "clock",
      title: "Center Clock",
      visible: true,
      x: 0.5,
      y: 0.5,
      width: 240,
      height: 88,
      zIndex: 25,
      sizePreset: "M",
      locked: false,
    };

    for (const stage of viewports) {
      const box = canvasCoords.normalizedCenterToPixels(centeredWidget, stage);
      const canvasCenterX = stage.width / 2;
      const canvasCenterY = stage.height / 2;
      assert.ok(
        Math.abs(box.centerX - canvasCenterX) <= 0.5,
        `X mismatch at ${stage.width}x${stage.height}: ${box.centerX} vs ${canvasCenterX}`
      );
      assert.ok(
        Math.abs(box.centerY - canvasCenterY) <= 0.5,
        `Y mismatch at ${stage.width}x${stage.height}: ${box.centerY} vs ${canvasCenterY}`
      );
    }
  });

  test("v1 top-left percentage widgets migrate accurately into v2 normalized center coordinates without Reels flag", () => {
    const legacy = {
      layoutVersion: 1,
      showReelsGuide: true,
      snapToGrid: true,
      widgets: [
        {
          id: "clock-primary",
          kind: "clock",
          title: "Live Clock",
          visible: true,
          xPct: 5,
          yPct: 8,
          width: 220,
          height: 82,
          zIndex: 22,
          sizePreset: "M",
          locked: false,
        },
        {
          id: "timer",
          kind: "timer",
          title: "Focus Timer",
          visible: true,
          xPct: 35,
          yPct: 24,
          width: 440,
          height: 410,
          zIndex: 30,
          sizePreset: "M",
          locked: false,
        },
      ],
    };
    const migrated = helpers.safeParseState(JSON.stringify(legacy));
    assert.equal("showReelsGuide" in migrated, false);
    assert.equal(migrated.layoutVersion, 2);
    const clock = migrated.widgets.find((w) => w.id === "clock-primary");
    assert.ok(clock);
    const expectedCx = (0.05 * 1440 + 110) / 1440;
    const expectedCy = (0.08 * 900 + 41) / 900;
    assert.ok(Math.abs(clock.x - expectedCx) < 0.001);
    assert.ok(Math.abs(clock.y - expectedCy) < 0.001);
    assert.ok(migrated.timers.timer);
  });

  test("smart snapping snaps independently on X/Y, respects hysteresis (6px enter / 10px release), visible insets, siblings, and Alt bypass", () => {
    const stage = { width: 1200, height: 800 };
    const draggedBox = {
      id: "a",
      left: 0,
      top: 0,
      width: 220,
      height: 100,
      insets: { left: 10, top: 8, right: 10, bottom: 8 }, // visible 200x84 inside 220x100
    };
    const sibling = {
      id: "b",
      left: 100,
      top: 400,
      width: 200,
      height: 80,
      insets: snappingEngine.ZERO_INSETS,
    };

    // Visible center X aligns with canvas center (600) when outer left + 110 = 600 => rawLeft = 490
    const resSnapCenter = snappingEngine.computeSmartSnap({
      draggedBox,
      rawLeft: 494, // 4px away from canvas center -> within 6px enter threshold
      rawTop: 150, // far from any horizontal guide
      siblings: [sibling],
      stage,
      enabled: true,
      bypassSnap: false,
      sessionState: { lockX: null, lockY: null },
    });
    assert.equal(resSnapCenter.snappedX, true);
    assert.equal(resSnapCenter.snappedY, false);
    assert.equal(resSnapCenter.left, 490);
    assert.ok(resSnapCenter.guides.some((g) => g.axis === "x" && g.kind === "canvas-center"));

    // Hysteresis: moving 8px away (>6px enter, <=10px release) retains X lock
    const resHeld = snappingEngine.computeSmartSnap({
      draggedBox,
      rawLeft: 498,
      rawTop: 150,
      siblings: [sibling],
      stage,
      enabled: true,
      bypassSnap: false,
      sessionState: resSnapCenter.nextState,
    });
    assert.equal(resHeld.snappedX, true);
    assert.equal(resHeld.left, 490);

    // Moving 12px away (>10px release) releases X lock cleanly
    const resReleased = snappingEngine.computeSmartSnap({
      draggedBox,
      rawLeft: 502,
      rawTop: 150,
      siblings: [sibling],
      stage,
      enabled: true,
      bypassSnap: false,
      sessionState: resHeld.nextState,
    });
    assert.equal(resReleased.snappedX, false);
    assert.equal(resReleased.left, 502);

    // Visible left aligns to sibling left (100) => rawLeft + insetLeft(10) = 100 => rawLeft = 90
    const resSibling = snappingEngine.computeSmartSnap({
      draggedBox,
      rawLeft: 93, // 3px away from 90
      rawTop: 220,
      siblings: [sibling],
      stage,
      enabled: true,
      bypassSnap: false,
      sessionState: { lockX: null, lockY: null },
    });
    assert.equal(resSibling.snappedX, true);
    assert.equal(resSibling.left, 90);
    assert.ok(resSibling.guides.some((g) => g.axis === "x" && g.kind === "sibling"));

    // Alt bypass disables snap even when right over center
    const resBypass = snappingEngine.computeSmartSnap({
      draggedBox,
      rawLeft: 491,
      rawTop: 351,
      siblings: [sibling],
      stage,
      enabled: true,
      bypassSnap: true,
      sessionState: { lockX: null, lockY: null },
    });
    assert.equal(resBypass.snappedX, false);
    assert.equal(resBypass.snappedY, false);
    assert.equal(resBypass.guides.length, 0);
  });

  test("smart spacing detects equal horizontal gaps between three widgets", () => {
    const stage = { width: 1200, height: 800 };
    const sib1 = {
      id: "s1",
      left: 60,
      top: 200,
      width: 120,
      height: 100,
      insets: snappingEngine.ZERO_INSETS,
    }; // right = 180
    const sib2 = {
      id: "s2",
      left: 240,
      top: 200,
      width: 120,
      height: 100,
      insets: snappingEngine.ZERO_INSETS,
    }; // gap = 60, right = 360
    const dragged = {
      id: "s3",
      left: 0,
      top: 0,
      width: 120,
      height: 100,
      insets: snappingEngine.ZERO_INSETS,
    };
    // Placing dragged at left = 420 gives equal 60px gap after sib2 (360 + 60 = 420, center=480)
    const res = snappingEngine.computeSmartSnap({
      draggedBox: dragged,
      rawLeft: 423,
      rawTop: 200,
      siblings: [sib1, sib2],
      stage,
      enabled: true,
      bypassSnap: false,
      sessionState: { lockX: null, lockY: null },
    });
    assert.equal(res.snappedX, true);
    assert.equal(res.left, 420);
    assert.ok(res.spacingGuides.some((sg) => sg.axis === "x" && sg.gapPx === 60));
  });

  test("default mobile quote leaves space for wrapped timer controls and dock", () => {
    const widget = (id) => presets.DEFAULT_WIDGETS.find((w) => w.id === id);
    for (const [width, height] of [
      [320, 520], [320, 568], [320, 640], [360, 640], [375, 667], [360, 800], [390, 844], [430, 932],
    ]) {
      const stage = { width, height };
      const box = (id) => canvasCoords.normalizedCenterToPixels(widget(id), stage);
      const timer = box("timer");
      const quote = box("quote");
      assert.equal(quote.visible, height >= 640);
      const controlsBottom = timer.bottom + 48;
      assert.ok(controlsBottom <= (quote.visible ? quote.top : height - 64));
      if (quote.visible) assert.ok(quote.bottom <= height - 64);
      for (const id of ["battery", "clock-primary"]) {
        assert.ok(box(id).bottom <= timer.top);
      }
    }
  });

  test("stock widgets fit tablet widths without overriding saved placements", () => {
    const quote = presets.DEFAULT_WIDGETS.find((w) => w.id === "quote");
    for (const width of [768, 834, 1024, 1424]) {
      const stage = { width, height: 1024 };
      const box = canvasCoords.normalizedCenterToPixels(quote, stage);
      assert.ok(box.right <= width - 12);
      for (const id of ["clock-primary", "battery"]) {
        const widget = presets.DEFAULT_WIDGETS.find((w) => w.id === id);
        assert.ok(canvasCoords.normalizedCenterToPixels(widget, stage).left >= 11.99);
      }
      if (width === 1424) assert.equal(box.centerX, quote.x * width);
      const custom = canvasCoords.normalizedCenterToPixels({ ...quote, x: 0.86 }, stage);
      assert.ok(custom.left >= 0 && custom.right <= width);
    }
    const mobile = { x: 0.4, y: 0.3, width: 200, height: 60, visible: true };
    const stage = { width: 320, height: 568 };
    assert.deepEqual(canvasCoords.resolveActiveGeometry({ ...quote, mobile }, stage), mobile);
  });

  test("desktop coordinates stay untouched during mobile fallback and mobile customization", () => {
    const desktopWidget = {
      id: "timer",
      kind: "timer",
      title: "Focus Timer",
      visible: true,
      x: 0.25,
      y: 0.4,
      width: 420,
      height: 400,
      zIndex: 30,
      sizePreset: "M",
      locked: false,
    };
    const mobileResolved = canvasCoords.normalizedCenterToPixels(desktopWidget, {
      width: 390,
      height: 844,
    });
    // Responsive fallback centers mobile timer without altering desktop widget.x = 0.25
    assert.ok(Math.abs(mobileResolved.centerX - 195) <= 1);
    assert.equal(desktopWidget.x, 0.25);

    // Adding a mobile override leaves desktop x/y intact
    const withMobileOverride = {
      ...desktopWidget,
      mobile: { x: 0.5, y: 0.65, width: 320, height: 340, visible: true },
    };
    const deskAfter = canvasCoords.normalizedCenterToPixels(withMobileOverride, {
      width: 1440,
      height: 900,
    });
    assert.ok(Math.abs(deskAfter.centerX - 0.25 * 1440) <= 1);
  });

  test("off-screen widget detection and recovery restores out-of-bounds widgets cleanly", () => {
    const stage = { width: 1280, height: 720 };
    const widgets = [
      {
        id: "lost-note",
        kind: "notes",
        title: "Lost Note",
        visible: true,
        x: 1.8, // completely outside right edge
        y: -0.4, // above top edge
        width: 280,
        height: 180,
        zIndex: 25,
        sizePreset: "M",
        locked: false,
      },
    ];
    assert.equal(canvasCoords.hasOffscreenWidgets(widgets, stage), true);
    const recovered = canvasCoords.recoverOffscreenWidgets(widgets, stage);
    assert.equal(canvasCoords.hasOffscreenWidgets(recovered, stage), false);
    assert.ok(recovered[0].x >= 0.05 && recovered[0].x <= 0.95);
    assert.ok(recovered[0].y >= 0.05 && recovered[0].y <= 0.95);
  });

  test("extractUncoveredIntervals prevents overlapping concurrent timers from multiplying study or leaderboard credit", () => {
    const existing = [
      { startedAt: 1_000_000, endedAt: 2_500_000 }, // 1500s (25m)
    ];
    // Duplicate / exact overlapping 25m session produces zero extra intervals
    const exactOverlap = studyAccounting.extractUncoveredIntervals(
      1_000_000,
      2_500_000,
      existing
    );
    assert.equal(exactOverlap.length, 0);

    // Partial overlap (extends 600s before and 900s after) credits ONLY the 600s + 900s non-overlapping parts
    const split = studyAccounting.extractUncoveredIntervals(
      400_000,
      3_400_000,
      existing
    );
    assert.deepEqual(split, [
      { startedAt: 400_000, endedAt: 1_000_000, durationSeconds: 600 },
      { startedAt: 2_500_000, endedAt: 3_400_000, durationSeconds: 900 },
    ]);
  });

  test("multi-widget creation produces unique IDs, avoids overlapping existing widgets, and excludes sleep countdowns from study tracking", () => {
    const sleepBp = widgetRegistry.WIDGET_BLUEPRINTS.find(
      (b) => b.templateId === "timer-sleep"
    );
    const pomoBp = widgetRegistry.WIDGET_BLUEPRINTS.find(
      (b) => b.templateId === "timer-pomodoro"
    );
    assert.ok(sleepBp && pomoBp);
    assert.equal(sleepBp.timerPreset.countsTowardStudy, false);
    assert.equal(pomoBp.timerPreset.countsTowardStudy, true);

    const stage = { width: 1280, height: 800 };
    const created1 = widgetRegistry.createWidgetFromBlueprint(
      pomoBp,
      presets.DEFAULT_WIDGETS,
      presets.DEFAULT_TIMER_SETTINGS,
      stage
    );
    const created2 = widgetRegistry.createWidgetFromBlueprint(
      pomoBp,
      [...presets.DEFAULT_WIDGETS, created1.widget],
      presets.DEFAULT_TIMER_SETTINGS,
      stage
    );
    assert.notEqual(created1.widget.id, created2.widget.id);
    assert.ok(created1.timerInstance && created2.timerInstance);
    // Neither should spawn dead-on top of the primary timer center
    const primary = presets.DEFAULT_WIDGETS.find((w) => w.id === "timer");
    const dist1 = Math.hypot(created1.widget.x - primary.x, created1.widget.y - primary.y);
    const dist2 = Math.hypot(
      created2.widget.x - created1.widget.x,
      created2.widget.y - created1.widget.y
    );
    assert.ok(dist1 > 0.05);
    assert.ok(dist2 > 0.05);
  });

  test("timerHeartbeat keeps quick reloads, background tabs, and short freezes (<2h) running while pausing closed/3-day-sleep timers", () => {
    const startMs = 1_700_000_000_000;
    const makeRunningState = (mode = "stopwatch", targetMs = 0) => {
      const base = structuredClone(presets.INITIAL_STUDIO_STATE);
      base.timers.timer = {
        ...base.timers.timer,
        subject: "DSA Sprint",
        settings: { ...base.timers.timer.settings, mode },
        runtime: {
          phase: "focus",
          running: true,
          startedAtMs: startMs,
          accumulatedElapsedMs: 10 * 60_000, // 10m already elapsed before startMs
          targetDurationMs: targetMs,
          pomodoroCycle: 1,
          lastCheckpointHour: 0,
        },
      };
      base.runtime = base.timers.timer.runtime;
      return base;
    };

    // 1. Quick page reload (closed 30s ago) -> keeps running smoothly
    const quickReload = timerHeartbeat.reconcileTimersWithHeartbeat(
      makeRunningState("stopwatch"),
      { lastAliveAtMs: startMs + 5 * 60_000, closedAtMs: startMs + 5 * 60_000 + 2_000, frozenAtMs: null },
      startMs + 5 * 60_000 + 32_000,
      "boot"
    );
    assert.equal(quickReload.changed, false);
    assert.equal(quickReload.state.timers.timer.runtime.running, true);

    // 2. Short browser Memory Saver freeze (<2h) -> keeps running cleanly for background studying
    const shortFreeze = timerHeartbeat.reconcileTimersWithHeartbeat(
      makeRunningState("stopwatch"),
      { lastAliveAtMs: startMs + 15 * 60_000, closedAtMs: null, frozenAtMs: startMs + 15 * 60_000 },
      startMs + 60 * 60_000,
      "boot"
    );
    assert.equal(shortFreeze.changed, false);
    assert.equal(shortFreeze.state.timers.timer.runtime.running, true);

    // 3. Closed browser/tab after 20m studied, reopened 3 days later -> pauses cleanly at 30m (10m+20m), NOT 72h!
    const closedAt = startMs + 20 * 60_000;
    const threeDaysLater = closedAt + 3 * 24 * 3600_000;
    const recoveredClosed = timerHeartbeat.reconcileTimersWithHeartbeat(
      makeRunningState("stopwatch"),
      { lastAliveAtMs: closedAt - 5_000, closedAtMs: closedAt, frozenAtMs: null },
      threeDaysLater,
      "boot"
    );
    assert.equal(recoveredClosed.changed, true);
    assert.equal(recoveredClosed.state.timers.timer.runtime.running, false);
    assert.equal(recoveredClosed.state.timers.timer.runtime.accumulatedElapsedMs, 30 * 60_000);
    assert.equal(recoveredClosed.notice?.reason, "closed");
    assert.equal(recoveredClosed.notice?.timers[0]?.elapsedMs, 30 * 60_000);

    // 4. In-session laptop lid closed for 4 days -> wake check pauses at lastTickAliveMs cleanly
    const sleptAt = startMs + 40 * 60_000;
    const fourDaysLater = sleptAt + 4 * 24 * 3600_000;
    const recoveredSleep = timerHeartbeat.reconcileTimersWithHeartbeat(
      makeRunningState("pomodoro", 50 * 60_000),
      null,
      fourDaysLater,
      "wake",
      sleptAt
    );
    assert.equal(recoveredSleep.changed, true);
    assert.equal(recoveredSleep.state.timers.timer.runtime.running, false);
    assert.equal(recoveredSleep.state.timers.timer.runtime.accumulatedElapsedMs, 50 * 60_000);
    assert.equal(recoveredSleep.notice?.reason, "sleep");

    // 5. Legacy pre-heartbeat state left running for 3 days -> safely paused
    const legacy = timerHeartbeat.reconcileTimersWithHeartbeat(
      makeRunningState("stopwatch"),
      null,
      startMs + 72 * 3600_000,
      "boot"
    );
    assert.equal(legacy.changed, true);
    assert.equal(legacy.state.timers.timer.runtime.running, false);

    // 6. Heartbeat keys remain isolated per workspace/UID
    assert.notEqual(
      timerHeartbeat.heartbeatKeyForStorageKey("parth_study_studio_v6"),
      timerHeartbeat.heartbeatKeyForStorageKey("parth_study_studio_v6_uid_abc")
    );
  });

  test("hydration engine logs sips, supports downward drag corrections, resets focus counter, and folds archives cleanly", () => {
    const today = "2026-12-17";
    let h = { ...hydration.DEFAULT_HYDRATION_STATE, focusSecondsSinceLastSip: 2700, dailyGoalMl: 2500, vesselSizeMl: 500 };
    h = hydration.applyHydrationDelta(h, 500, today, "quick-sip", 1000);
    assert.equal(h.focusSecondsSinceLastSip, 0);
    let m = hydration.computeHydrationMetrics(h, today);
    assert.equal(m.todayMl, 500);
    assert.equal(m.completedBottles, 1);
    assert.equal(m.progressPct, 20);

    // Drag scrub upward to 1250ml, then downward correction to 1000ml
    h = hydration.setTodayHydrationTargetMl(h, 1250, today, "bottle-drag", 2000).nextState;
    assert.equal(hydration.getTodayHydrationMl(h, today), 1250);
    h = hydration.setTodayHydrationTargetMl(h, 1000, today, "bottle-drag", 3000).nextState;
    assert.equal(hydration.getTodayHydrationMl(h, today), 1000);

    // Vitality responds cleanly to low levels & downward adjustments (dehydrated shrink) vs goal completion (blooming + spirit unlock)
    assert.equal(hydration.computeHydrationVitality(15, false), "dehydrated");
    assert.equal(hydration.computeHydrationVitality(75, true), "dehydrated");
    assert.equal(hydration.computeHydrationVitality(100, false), "blooming");

    // Hitting 100% of daily goal records today's goal date and unlocks Shark Cat immediately
    assert.deepEqual(hydration.computeHydrationMetrics(h, today).unlockedSpiritIds, ["oak-dryad"]);
    h = hydration.setTodayHydrationTargetMl(h, 2500, today, "bottle-drag", 4000).nextState;
    m = hydration.computeHydrationMetrics(h, today);
    assert.equal(m.vitality, "blooming");
    assert.ok(m.unlockedSpiritIds.includes("shark-cat"));

    // Logging past 100% remains unclamped (up to 6000ml) while daily Dew XP caps at 150% per day
    h = hydration.setTodayHydrationTargetMl(h, 4500, today, "bottle-drag", 6000).nextState;
    m = hydration.computeHydrationMetrics(h, today);
    assert.equal(m.todayMl, 4500);
    assert.equal(m.rawPct, 180);
    assert.equal(m.progressPct, 100);
    assert.equal(m.todayXp, 150);
    assert.ok(m.spiritLevel >= 2);
    assert.ok(m.unlockedSpiritIds.includes("shark-cat"));

    // Reducing water back down below 100% on the same day removes today's goal lock and sanitizes locked cosmetics
    h = { ...h, avatarFrameId: "shark-cat", bannerId: "shark-cat", profileEffectId: "shark-cat" };
    h = hydration.setTodayHydrationTargetMl(h, 2000, today, "bottle-drag", 7000).nextState;
    m = hydration.computeHydrationMetrics(h, today);
    assert.equal(m.unlockedSpiritIds.includes("shark-cat"), false);
    assert.equal(m.avatarFrameId, "none");
    assert.equal(m.bannerId, "none");
    assert.equal(m.profileEffectId, "none");

    // Local midnight date rollover resets today's water to 0ml while archiving completed goals and streaks
    h = hydration.setTodayHydrationTargetMl(h, 2500, today, "bottle-drag", 8000).nextState;
    const tomorrow = "2026-12-18";
    const tomorrowMetrics = hydration.computeHydrationMetrics(h, tomorrow);
    assert.equal(tomorrowMetrics.todayMl, 0);
    assert.equal(tomorrowMetrics.progressPct, 0);
    assert.equal(tomorrowMetrics.totalGoalsCompleted, 1);
    assert.equal(tomorrowMetrics.hydrationStreakDays, 1);
    assert.ok(tomorrowMetrics.unlockedSpiritIds.includes("shark-cat"));

    // First-load keeps canvas minimal (stock hydration bottle starts hidden until user pins it),
    // and once pinned avoids colliding with phones/tablets (<1140px) while appearing on desktop (>=1280px).
    const stockBottle = presets.DEFAULT_WIDGETS.find((w) => w.id === "hydration");
    assert.ok(stockBottle);
    assert.equal(stockBottle.visible, false);
    const pinnedBottle = { ...stockBottle, visible: true };
    assert.equal(canvasCoords.normalizedCenterToPixels(pinnedBottle, { width: 390, height: 844 }).visible, false);
    assert.equal(canvasCoords.normalizedCenterToPixels(pinnedBottle, { width: 768, height: 1024 }).visible, false);
    assert.equal(canvasCoords.normalizedCenterToPixels(pinnedBottle, { width: 1280, height: 720 }).visible, true);

    // Admin unlockAll preserves all 8 spirits & equipped cosmetics even across hydration dips
    const adminEquipped = hydration.reconcileHydrationGoalProgress(
      {
        ...hydration.DEFAULT_HYDRATION_STATE,
        activeSpiritId: "shark-cat",
        avatarFrameId: "shark-cat",
        bannerId: "ocean-whale",
      },
      today,
      { unlockAll: true }
    );
    const adminMetrics = hydration.computeHydrationMetrics(adminEquipped, today, { unlockAll: true });
    assert.equal(adminMetrics.unlockedSpiritIds.length, 8);
    assert.equal(adminMetrics.activeSpirit.id, "shark-cat");
    assert.equal(adminMetrics.avatarFrameId, "shark-cat");
    assert.equal(adminMetrics.bannerId, "ocean-whale");

    // Watercolor spirits remain separate from roaming desktop companions and legacy saves migrate to cat
    assert.equal(presets.COMPANION_ROSTER.some((c) => c.id === "shark-cat"), false);
    const migratedDesktopPet = helpers.safeParseState(JSON.stringify({ companionId: "shark-cat", activeCompanions: ["shark-cat", "dog"] }));
    assert.equal(migratedDesktopPet.companionId, "cat");
    assert.deepEqual(migratedDesktopPet.activeCompanions, ["dog"]);
  });
} finally {
  mods.cleanup();
}

console.log(`\nCanvas Unit Summary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
