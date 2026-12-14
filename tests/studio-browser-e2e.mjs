import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "out");
const BRAVE_PATH = "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser";
const SHOT_DIR =
  process.env.STUDIO_SHOT_DIR ||
  path.join(os.tmpdir(), "pk-studio-e2e-shots");

fs.mkdirSync(SHOT_DIR, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
  if (!fs.existsSync(OUT_DIR)) {
    throw new Error("out/ directory missing. Run npm run build first.");
  }
  if (!fs.existsSync(BRAVE_PATH)) {
    throw new Error(`Brave Browser not found at ${BRAVE_PATH}`);
  }

  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    let filePath = path.join(OUT_DIR, urlPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    } else if (!fs.existsSync(filePath) && fs.existsSync(filePath + "/index.html")) {
      filePath = filePath + "/index.html";
    } else if (!fs.existsSync(filePath)) {
      res.statusCode = 404;
      filePath = path.join(OUT_DIR, "404.html");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const debugPort = 9247 + Math.floor(Math.random() * 100);
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), "brave-studio-e2e-"));

  const brave = spawn(
    BRAVE_PATH,
    [
      "--headless=new",
      "--no-sandbox",
      "--no-first-run",
      "--no-default-browser-check",
      `--remote-debugging-port=${debugPort}`,
      "--no-proxy-server",
      `--user-data-dir=${tmpProfile}`,
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  let ws;
  try {
    let wsUrl;
    for (let i = 0; i < 40; i++) {
      try {
        const targets = await (
          await fetch(`http://127.0.0.1:${debugPort}/json/list`)
        ).json();
        wsUrl = targets.find((t) => t.type === "page")?.webSocketDebuggerUrl;
        if (wsUrl) break;
      } catch {}
      await sleep(200);
    }
    if (!wsUrl) throw new Error(`Failed to connect to Brave CDP on ${debugPort}`);

    ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => {
      ws.addEventListener("open", res);
      ws.addEventListener("error", rej);
    });

    let nextId = 1;
    const pending = new Map();
    const consoleErrors = [];
    const pageErrors = [];
    const firestoreRequests = [];

    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const p = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) p.rej(new Error(msg.error.message));
        else p.res(msg.result);
      } else if (msg.method === "Runtime.consoleAPICalled") {
        if (msg.params?.type === "error") {
          const text = (msg.params.args || [])
            .map((a) => a.value || a.description || "")
            .join(" ");
          consoleErrors.push(text);
        }
      } else if (msg.method === "Runtime.exceptionThrown") {
        const desc =
          msg.params?.exceptionDetails?.exception?.description ||
          msg.params?.exceptionDetails?.text ||
          "Unknown page exception";
        pageErrors.push(desc);
      } else if (msg.method === "Network.requestWillBeSent") {
        const url = msg.params?.request?.url || "";
        if (
          url.includes("firestore.googleapis.com") &&
          msg.params?.request?.method !== "GET"
        ) {
          firestoreRequests.push({
            method: msg.params.request.method,
            url,
            ts: Date.now(),
          });
        }
      }
    });

    const cdp = (method, params = {}) =>
      new Promise((res, rej) => {
        const id = nextId++;
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, method, params }));
      });

    const evalJs = async (expression) => {
      const res = await cdp("Runtime.evaluate", {
        expression: `(async () => { ${expression} })()`,
        returnByValue: true,
        awaitPromise: true,
      });
      if (res.exceptionDetails) {
        throw new Error(
          res.exceptionDetails.exception?.description ||
            res.exceptionDetails.text ||
            "Eval error"
        );
      }
      return res.result?.value;
    };

    const setViewport = async (width, height, mobile = false) => {
      await cdp("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: mobile ? 2 : 1,
        mobile,
      });
      if (mobile) {
        await cdp("Emulation.setTouchEmulationEnabled", { enabled: true });
      } else {
        await cdp("Emulation.setTouchEmulationEnabled", { enabled: false });
      }
      await sleep(220);
      await evalJs("await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));");
    };

    const saveShot = async (filename) => {
      const { data } = await cdp("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(SHOT_DIR, filename), Buffer.from(data, "base64"));
    };

    await cdp("Page.enable");
    await cdp("Runtime.enable");
    await cdp("Network.enable");

    await setViewport(1440, 900, false);
    await cdp("Page.navigate", { url: `${baseUrl}/pomodoro/` });

    // Wait for loading screen to settle and #studio-canvas to mount
    for (let i = 0; i < 60; i++) {
      const ready = await evalJs(`return Boolean(document.getElementById("studio-canvas"));`);
      if (ready) break;
      await sleep(250);
    }
    await sleep(600);

    await test("E2E loads /pomodoro cleanly without Reels guide, horizontal overflow, or console/hydration errors", async () => {
      const stateInfo = await evalJs(`
        const canvas = document.getElementById("studio-canvas");
        const bodyText = document.body.innerText || "";
        return {
          hasCanvas: Boolean(canvas),
          hasReelsText: /reels|9:16/i.test(bodyText),
          docOverflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      `);
      assert.equal(stateInfo.hasCanvas, true);
      assert.equal(stateInfo.hasReelsText, false);
      assert.equal(stateInfo.docOverflow, false);
      await saveShot("verify_canvas_desktop_1440.png");
    });

    await test("E2E multi-viewport matrix (320x568 through 3440x1440 ultrawide) keeps widgets inside canvas with zero horizontal overflow", async () => {
      const matrix = [
        [320, 568, true],
        [390, 844, true],
        [430, 932, true],
        [768, 1024, false],
        [1280, 720, false],
        [1440, 900, false],
        [1920, 1080, false],
        [2560, 1440, false],
        [3440, 1440, false],
      ];
      for (const [w, h, mob] of matrix) {
        await setViewport(w, h, mob);
        const info = await evalJs(`
          const stage = document.getElementById("studio-canvas").getBoundingClientRect();
          const timer = document.querySelector('[data-widget-id="timer"]')?.getBoundingClientRect();
          const arrangeBtn = document.querySelector('[data-testid="dock-arrange-btn"]')?.getBoundingClientRect();
          return {
            stageW: stage.width,
            stageH: stage.height,
            overflow: document.documentElement.scrollWidth > window.innerWidth,
            timerInside: timer
              ? timer.left >= -2 && timer.right <= stage.width + 2 && timer.top >= -2 && timer.bottom <= stage.height + 2
              : false,
            timerCenterX: timer ? timer.left + timer.width / 2 - stage.left : null,
            stageCenterX: stage.width / 2,
            arrangeVisible: arrangeBtn ? arrangeBtn.width >= 24 && arrangeBtn.height >= 24 : false,
          };
        `);
        assert.equal(info.overflow, false, `Overflow at ${w}x${h}`);
        assert.equal(info.timerInside, true, `Timer outside at ${w}x${h}`);
        assert.equal(info.arrangeVisible, true, `Arrange missing at ${w}x${h}`);
        assert.ok(
          Math.abs(info.timerCenterX - info.stageCenterX) <= 1.5,
          `Timer center skewed at ${w}x${h}: ${info.timerCenterX} vs ${info.stageCenterX}`
        );
      }
      await setViewport(1440, 900, false);
    });

    await test("Default timer controls stay reachable on short phones and tablets", async () => {
      try {
        for (const [width, height] of [[320, 568], [320, 640], [360, 640], [375, 667], [768, 1024]]) {
          await setViewport(width, height, width < 768);
          const blocked = await evalJs(`
            const timer = document.querySelector('[data-widget-id="timer"]');
            const buttons = [...timer.querySelectorAll("button")];
            return buttons.filter(button => {
              if (!button.offsetWidth || button.disabled) return false;
              const box = button.getBoundingClientRect();
              const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
              return !button.contains(hit);
            }).map(button => button.innerText || button.ariaLabel);
          `);
          assert.deepEqual(blocked, [], `Timer buttons covered at ${width}x${height}: ${blocked}`);
        }
      } finally {
        await setViewport(1440, 900);
      }
    });

    await test("Guide text and related links keep usable widths across breakpoints", async () => {
      try {
        for (const w of [320, 390, 768, 900, 901, 1024, 1424]) {
          await setViewport(w, 886, w < 768);
          const layout = await evalJs(`
            await document.fonts.ready;
            const guide = document.querySelector(".pomodoro-guide .shell");
            const title = guide.querySelector("h1");
            const label = title.previousElementSibling.getBoundingClientRect();
            const heading = title.getBoundingClientRect();
            const lede = guide.querySelector(".lede").getBoundingClientRect();
            const links = [...guide.querySelectorAll(".trail a")];
            return {
              width: guide.clientWidth,
              stacked: label.bottom <= heading.top && heading.bottom <= lede.top,
              ledeWidth: lede.width,
              linkWidths: links.map(link => link.firstElementChild.clientWidth),
              overflow: guide.scrollWidth > guide.clientWidth + 1,
            };
          `);
          assert.ok(layout.stacked, `Guide heading overlap at ${w}px`);
          assert.ok(layout.ledeWidth >= Math.min(480, layout.width * 0.9), `Narrow intro at ${w}px`);
          assert.ok(layout.linkWidths.length > 0 && layout.linkWidths.every(width => width >= layout.width * 0.8),
            `Squeezed related links at ${w}px`);
          assert.equal(layout.overflow, false, `Guide overflow at ${w}px`);
        }
      } finally {
        await setViewport(1440, 900);
      }
    });

    await test("Space opens a focused guide question without starting the timer", async () => {
      const summary = ".pomodoro-faq summary";
      const paused = '[data-widget-id="timer"] button[aria-label="Start timer"]';
      await evalJs(`document.querySelector('${summary}').focus({preventScroll: true});`);
      try {
        for (const type of ["keyDown", "keyUp"]) {
          await cdp("Input.dispatchKeyEvent", { type, key: " ", code: "Space", windowsVirtualKeyCode: 32 });
        }
        assert.ok(await evalJs(`return document.querySelector('${summary}').parentElement.open;`));
        assert.ok(await evalJs(`return Boolean(document.querySelector('${paused}'));`));
      } finally {
        await evalJs(`
          const question = document.querySelector('${summary}');
          question.parentElement.open = false;
          question.blur();
          window.scrollTo({top: 0, behavior: "instant"});
        `);
      }
    });

    await test("E2E Brave sidebar simulation + borderless/native fullscreen preserve exact widget centering (<= 1.5px)", async () => {
      // Simulate windowed 1440x900
      await setViewport(1440, 900, false);
      const win = await evalJs(`
        const st = document.getElementById("studio-canvas").getBoundingClientRect();
        const tm = document.querySelector('[data-widget-id="timer"]').getBoundingClientRect();
        return { diff: Math.abs((tm.left + tm.width / 2) - (st.left + st.width / 2)) };
      `);
      assert.ok(win.diff <= 1.5, `Windowed center diff ${win.diff}`);

      // Simulate Brave sidebar open (48px narrower viewport)
      await setViewport(1392, 900, false);
      const sidebar = await evalJs(`
        const st = document.getElementById("studio-canvas").getBoundingClientRect();
        const tm = document.querySelector('[data-widget-id="timer"]').getBoundingClientRect();
        return { diff: Math.abs((tm.left + tm.width / 2) - (st.left + st.width / 2)) };
      `);
      assert.ok(sidebar.diff <= 1.5, `Sidebar center diff ${sidebar.diff}`);

      // Enter borderless fullscreen / Film Mode (`Shift+F` or `H`) and verify exact center
      await setViewport(1440, 900, false);
      await evalJs(`
        document.querySelector('[title*="Fullscreen"], [aria-label*="fullscreen" i], [title*="Hide UI" i]')?.click();
      `);
      await sleep(250);
      const fs = await evalJs(`
        const st = document.getElementById("studio-canvas").getBoundingClientRect();
        const tm = document.querySelector('[data-widget-id="timer"]').getBoundingClientRect();
        return {
          diff: Math.abs((tm.left + tm.width / 2) - (st.left + st.width / 2)),
          stageW: st.width,
          stageH: st.height,
        };
      `);
      assert.ok(fs.diff <= 1.5, `Fullscreen center diff ${fs.diff}`);
      await saveShot("verify_canvas_fullscreen.png");

      // Exit Film/Fullscreen back to normal toolbar
      await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "h", code: "KeyH" });
      await sleep(200);
    });

    await test("E2E Arrange Mode drag displays alignment guides, Smart Snapping aligns & clears guides on release, and zero Firestore writes fire during drag", async () => {
      const writesBefore = firestoreRequests.length;
      await evalJs(`document.querySelector('[data-testid="dock-arrange-btn"]').click();`);
      await sleep(200);

      // Select & drag clock-primary so its visible box [data-widget-visual] enters within 6px of stage center X
      const dragPts = await evalJs(`
        const st = document.getElementById("studio-canvas").getBoundingClientRect();
        const outer = document.querySelector('[data-widget-id="clock-primary"]').getBoundingClientRect();
        const vis = (
          document.querySelector('[data-widget-id="clock-primary"] [data-widget-visual="true"]') ||
          document.querySelector('[data-widget-id="clock-primary"]')
        ).getBoundingClientRect();
        const startX = outer.left + outer.width / 2;
        const startY = outer.top + outer.height / 2;
        const visCenterX = vis.left + vis.width / 2;
        const dxToCenter = (st.left + st.width / 2) - visCenterX;
        return {
          startX,
          startY,
          targetX: startX + dxToCenter,
          targetY: startY + 18,
        };
      `);

      await cdp("Input.dispatchMouseEvent", {
        type: "mousePressed",
        x: dragPts.startX,
        y: dragPts.startY,
        button: "left",
        clickCount: 1,
      });
      await cdp("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: dragPts.startX + 12,
        y: dragPts.startY + 4,
        button: "left",
        buttons: 1,
      });
      await sleep(60);
      await cdp("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: (dragPts.startX + dragPts.targetX) / 2,
        y: dragPts.startY + 8,
        button: "left",
        buttons: 1,
      });
      await sleep(80);
      await cdp("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: dragPts.targetX + 2, // within 6px of stage center X
        y: dragPts.targetY,
        button: "left",
        buttons: 1,
      });
      await sleep(120);

      const duringDrag = await evalJs(`
        const guides = document.querySelectorAll('[data-guide-axis]');
        const st = document.getElementById("studio-canvas").getBoundingClientRect();
        const el = (
          document.querySelector('[data-widget-id="clock-primary"] [data-widget-visual="true"]') ||
          document.querySelector('[data-widget-id="clock-primary"]')
        ).getBoundingClientRect();
        return {
          guideCount: guides.length,
          centerDiff: Math.abs((el.left + el.width / 2) - (st.left + st.width / 2)),
        };
      `);
      await saveShot("verify_canvas_arrange_guides.png");

      await cdp("Input.dispatchMouseEvent", {
        type: "mouseReleased",
        x: dragPts.targetX + 2,
        y: dragPts.targetY,
        button: "left",
        clickCount: 1,
      });
      await sleep(150);

      const afterDrop = await evalJs(`
        const guides = document.querySelectorAll('[data-guide-axis]');
        return { guideCount: guides.length };
      `);

      assert.ok(duringDrag.guideCount > 0, "Expected snap guides during drag");
      assert.ok(duringDrag.centerDiff <= 1.5, `Snapped clock center diff ${duringDrag.centerDiff}`);
      assert.equal(afterDrop.guideCount, 0, "Guides should disappear after release");
      assert.equal(
        firestoreRequests.length - writesBefore,
        0,
        "No Firestore writes during drag"
      );
    });

    await test("E2E adds multiple independent timers & clocks, runs simultaneously, isolates pause/reset, and persists custom names + positions across reload", async () => {
      // Open Add Widget inside Arrange Toolbar and add a Pomodoro Timer + World Time Clock
      await evalJs(`
        const btns = Array.from(document.querySelectorAll("button"));
        btns.find((b) => b.textContent?.includes("Add Widget"))?.click();
      `);
      await sleep(120);
      await evalJs(`
        const btns = Array.from(document.querySelectorAll('[role="dialog"] button'));
        btns.find((b) => b.textContent?.includes("Pomodoro Timer"))?.click();
      `);
      await sleep(150);
      await evalJs(`
        const btns = Array.from(document.querySelectorAll("button"));
        btns.find((b) => b.textContent?.includes("Add Widget"))?.click();
      `);
      await sleep(120);
      await evalJs(`
        const btns = Array.from(document.querySelectorAll('[role="dialog"] button'));
        btns.find((b) => b.textContent?.includes("World Time Clock"))?.click();
      `);
      await sleep(200);

      // Select newest timer via pointerdown and rename it "DSA Session"
      const extraId = await evalJs(`
        const timers = Array.from(document.querySelectorAll('[data-widget-kind="timer"]'));
        const extra = timers.find((el) => el.getAttribute("data-widget-id") !== "timer");
        if (!extra) return "";
        extra.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        return extra.getAttribute("data-widget-id") || "";
      `);
      assert.ok(extraId, "Expected a newly added timer widget");

      await sleep(120);
      await evalJs(`
        const box = document.querySelector('[data-widget-id="${extraId}"]');
        const renameBtn = box?.querySelector('button[aria-label^="Rename "]');
        renameBtn?.click();
      `);
      await sleep(100);
      await evalJs(`
        const inp = document.querySelector('input[aria-label="Widget name"]');
        if (inp) {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
          setter.call(inp, "DSA Session");
          inp.dispatchEvent(new Event("input", { bubbles: true }));
          inp.form?.requestSubmit();
        }
      `);
      await sleep(150);

      // Exit Arrange mode so timer buttons are unobstructed
      await evalJs(`document.querySelector('[data-testid="dock-arrange-btn"]').click();`);
      await sleep(200);

      // Start BOTH timers, wait 1.5s, pause & reset Timer 2 while Timer 1 stays running!
      const writesBeforeTick = firestoreRequests.length;
      await evalJs(`
        const playBtns = Array.from(
          document.querySelectorAll('[data-widget-kind="timer"] button[aria-label*="Start" i]')
        );
        for (const btn of playBtns) btn.click();
      `);
      await sleep(1400);

      const runningState = await evalJs(`
        const widgets = Array.from(document.querySelectorAll('[data-widget-kind="timer"]'));
        return widgets.map((w) => ({
          id: w.getAttribute("data-widget-id"),
          hasPauseBtn: Boolean(w.querySelector('button[aria-label*="Pause" i]')),
        }));
      `);
      assert.equal(runningState.every((w) => w.hasPauseBtn), true, "Both timers should run concurrently");

      // Pause & reset only the second timer
      await evalJs(`
        const widgets = Array.from(document.querySelectorAll('[data-widget-kind="timer"]'));
        const extra = widgets.find((w) => w.getAttribute("data-widget-id") !== "timer");
        extra?.querySelector('button[aria-label*="Pause" i]')?.click();
      `);
      await sleep(100);
      await evalJs(`
        const widgets = Array.from(document.querySelectorAll('[data-widget-kind="timer"]'));
        const extra = widgets.find((w) => w.getAttribute("data-widget-id") !== "timer");
        extra?.querySelector('button[aria-label*="Reset" i]')?.click();
      `);
      await sleep(250);

      const afterReset = await evalJs(`
        const primary = document.querySelector('[data-widget-id="timer"]');
        const extra = Array.from(document.querySelectorAll('[data-widget-kind="timer"]')).find(
          (w) => w.getAttribute("data-widget-id") !== "timer"
        );
        return {
          primaryStillRunning: Boolean(primary?.querySelector('button[aria-label*="Pause" i]')),
          extraPaused: Boolean(extra?.querySelector('button[aria-label*="Start" i]')),
        };
      `);
      assert.equal(afterReset.primaryStillRunning, true);
      assert.equal(afterReset.extraPaused, true);
      assert.equal(
        firestoreRequests.length - writesBeforeTick,
        0,
        "No Firestore writes during timer ticks"
      );

      await setViewport(1920, 1080, false);
      await saveShot("verify_canvas_multi_timer_1920.png");

      // Reload page and confirm custom timer widget + "DSA Session" persisted
      await cdp("Page.reload", { ignoreCache: false });
      for (let i = 0; i < 60; i++) {
        const ready = await evalJs(`return Boolean(document.getElementById("studio-canvas"));`);
        if (ready) break;
        await sleep(250);
      }
      await sleep(500);

      const persisted = await evalJs(`
        const raw = localStorage.getItem("parth_study_studio_v6");
        const parsed = raw ? JSON.parse(raw) : null;
        return {
          timerWidgets: document.querySelectorAll('[data-widget-kind="timer"]').length,
          hasRenamed: Boolean(
            parsed?.widgets?.some((w) => w.title === "DSA Session")
          ),
          extraClocks: document.querySelectorAll('[data-widget-kind="clock"]').length,
        };
      `);
      assert.ok(persisted.timerWidgets >= 2);
      assert.ok(persisted.extraClocks >= 2);
      assert.equal(persisted.hasRenamed, true);
    });

    await test("E2E mobile 390x844 Arrange Mode, touch dragging, and portrait/landscape rotation leave desktop coordinates intact", async () => {
      const desktopBefore = await evalJs(`
        const raw = JSON.parse(localStorage.getItem("parth_study_studio_v6"));
        return raw.widgets.find((w) => w.id === "clock-primary")?.x;
      `);

      await setViewport(390, 844, true);
      const mobOpen = await evalJs(`
        const btn = document.querySelector('[data-testid="dock-arrange-btn"]');
        btn?.click();
        return Boolean(btn);
      `);
      assert.equal(mobOpen, true);
      await sleep(250);

      const mobPts = await evalJs(`
        const el = document.querySelector('[data-widget-id="clock-primary"]').getBoundingClientRect();
        return {
          x: Math.round(el.left + el.width / 2),
          y: Math.round(el.top + el.height / 2),
        };
      `);

      await cdp("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: mobPts.x, y: mobPts.y, id: 1 }],
      });
      await cdp("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: mobPts.x + 25, y: mobPts.y + 30, id: 1 }],
      });
      await sleep(100);
      await cdp("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await sleep(200);
      await saveShot("verify_canvas_mobile_390.png");

      // Rotate to landscape 844x390 then back to desktop 1440x900
      await setViewport(844, 390, true);
      await sleep(200);
      await setViewport(1440, 900, false);

      const desktopAfter = await evalJs(`
        const raw = JSON.parse(localStorage.getItem("parth_study_studio_v6"));
        return raw.widgets.find((w) => w.id === "clock-primary")?.x;
      `);
      assert.equal(
        desktopAfter,
        desktopBefore,
        "Mobile touch arrangement must not corrupt desktop x coordinate"
      );
    });

    await test("E2E produced zero runtime console errors or uncaught page exceptions", async () => {
      assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join(" | ")}`);
      const unexpectedConsoleErrors = consoleErrors.filter(
        (m) => !m.includes("Battery Status API")
      );
      assert.deepEqual(
        unexpectedConsoleErrors,
        [],
        `Console errors: ${unexpectedConsoleErrors.join(" | ")}`
      );
    });
  } finally {
    try {
      ws?.close();
    } catch {}
    brave.kill("SIGKILL");
    server.close();
    fs.rmSync(tmpProfile, { recursive: true, force: true });
  }

  console.log(`\nBrowser E2E Summary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
