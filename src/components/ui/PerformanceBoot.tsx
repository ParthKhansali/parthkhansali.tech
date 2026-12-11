"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

interface NetworkInfoLike extends EventTarget {
  effectiveType?: string;
  saveData?: boolean;
}

interface NavigatorWithDeviceInfo extends Navigator {
  connection?: NetworkInfoLike;
  mozConnection?: NetworkInfoLike;
  webkitConnection?: NetworkInfoLike;
  deviceMemory?: number;
}

declare global {
  interface Window {
    __pkHydrated?: boolean;
    __pkBootTimer?: number;
    __pkBootFailSafe?: number;
  }
}

/**
 * Synchronous head bootstrap: tags slow hardware/networks as `data-perf="lite"`
 * and reveals `#pk-boot` ONLY when hydration exceeds 450ms or explicit `?boot=1` / `#boot` preview,
 * leaving SSR first-paint, 3G mobile users, and crawlers unblocked.
 */
export const PERF_BOOTSTRAP_SCRIPT = `(function(){try{var d=document.documentElement,n=navigator,c=n.connection||n.mozConnection||n.webkitConnection,e=c&&c.effectiveType?c.effectiveType:"",sd=Boolean(c&&c.saveData),sn=sd||e==="slow-2g"||e==="2g"||e==="3g",lm=typeof n.deviceMemory==="number"&&n.deviceMemory<=2,lc=typeof n.hardwareConcurrency==="number"&&n.hardwareConcurrency<=2,rm=Boolean(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);if(sn||lm||lc||rm)d.dataset.perf="lite";var ua=(n.userAgent||"").toLowerCase(),bot=Boolean(n.webdriver)||/bot|crawl|spider|slurp|lighthouse|pagespeed|ptst|headlesschrome/.test(ua),q=location.search||"",h=location.hash||"",pv=/[?&]boot=1(?:&|$)/.test(q)||h==="#boot",slowElapsed=typeof performance!=="undefined"&&performance.now()>650;function showBoot(r){d.dataset.booting="true";d.dataset.bootReason=r;var el=document.getElementById("pk-boot");if(el)el.setAttribute("aria-hidden","false");}if(!bot&&(pv||slowElapsed)){showBoot(pv?"preview":"slow-load");}else if(!bot){window.__pkBootTimer=setTimeout(function(){if(!window.__pkHydrated&&document.readyState!=="complete"){showBoot("slow-load");}},450);}window.__pkBootFailSafe=setTimeout(function(){d.removeAttribute("data-booting");d.removeAttribute("data-boot-closing");var el=document.getElementById("pk-boot");if(el)el.setAttribute("aria-hidden","true");},4500);}catch(x){}})();`;

function computeDeviceProfile(): { isLite: boolean; badge: string } {
  const nav = navigator as NavigatorWithDeviceInfo;
  const conn = nav.connection ?? nav.mozConnection ?? nav.webkitConnection;
  const eff = conn?.effectiveType ?? "";
  const saveData = Boolean(conn?.saveData);
  const slowNet = saveData || eff === "slow-2g" || eff === "2g" || eff === "3g";
  const lowMem = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2;
  const lowCpu = typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isLite = slowNet || lowMem || lowCpu || reducedMotion;

  if (saveData) return { isLite, badge: "LITE · SAVE DATA" };
  if (slowNet && eff) return { isLite, badge: `LITE · ${eff.toUpperCase()}` };
  if (lowMem || lowCpu) return { isLite, badge: "LITE · LOW-POWER" };
  if (reducedMotion) return { isLite, badge: "REDUCED MOTION" };
  return { isLite, badge: "30.3165°N 78.0322°E" };
}

function setStepState(
  id: string,
  mode: "pending" | "active" | "done",
  label: string
) {
  const row = document.getElementById(id);
  if (!row) return;
  row.classList.toggle("is-active", mode === "active");
  row.classList.toggle("is-done", mode === "done");
  const val = row.querySelector<HTMLElement>("[data-step-state]");
  if (val) val.textContent = label;
}

function updateBootDom(opts: {
  title?: string;
  target?: string;
  status?: string;
  mode?: string;
  progress?: number | null;
  stage?: 1 | 2 | 3;
}) {
  if (opts.title) {
    const el = document.getElementById("pk-boot-title");
    if (el) el.textContent = opts.title;
  }
  if (opts.target) {
    const el = document.getElementById("pk-boot-target");
    if (el) el.textContent = opts.target;
  }
  if (opts.status) {
    const el = document.getElementById("pk-boot-status");
    if (el) el.textContent = opts.status;
  }
  if (opts.mode) {
    const el = document.getElementById("pk-boot-mode");
    if (el) el.textContent = opts.mode;
  }
  const bar = document.getElementById("pk-boot-progress") as HTMLProgressElement | null;
  const pctEl = document.getElementById("pk-boot-pct");
  const leftEl = document.getElementById("pk-boot-left");
  if (opts.progress !== undefined) {
    if (opts.progress === null) {
      bar?.removeAttribute("value");
    } else {
      const pct = Math.max(0, Math.min(100, Math.round(opts.progress)));
      const left = 100 - pct;
      if (bar) bar.value = pct;
      if (pctEl) pctEl.textContent = `${pct}% loaded`;
      if (leftEl) leftEl.textContent = `${left}% left`;
    }
  }
  if (opts.stage === 1) {
    setStepState("pk-step-1", "done", "READY");
    setStepState("pk-step-2", "active", "SYNCING");
    setStepState("pk-step-3", "pending", "QUEUED");
  } else if (opts.stage === 2) {
    setStepState("pk-step-1", "done", "READY");
    setStepState("pk-step-2", "done", "READY");
    setStepState("pk-step-3", "active", "MOUNTING");
  } else if (opts.stage === 3) {
    setStepState("pk-step-1", "done", "READY");
    setStepState("pk-step-2", "done", "READY");
    setStepState("pk-step-3", "done", "ONLINE");
  }
}

export default function PerformanceBoot() {
  const pathname = usePathname();
  const prevPathRef = useRef(pathname);
  const routeTimerRef = useRef<number | null>(null);
  const routeSafetyRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const progressTickRef = useRef<number | null>(null);

  useEffect(() => {
    window.__pkHydrated = true;
    if (window.__pkBootTimer) {
      window.clearTimeout(window.__pkBootTimer);
      window.__pkBootTimer = undefined;
    }
    if (window.__pkBootFailSafe) {
      window.clearTimeout(window.__pkBootFailSafe);
      window.__pkBootFailSafe = undefined;
    }

    if (progressTickRef.current) {
      window.clearInterval(progressTickRef.current);
      progressTickRef.current = null;
    }

    const root = document.documentElement;
    const syncDevicePerf = () => {
      const { isLite, badge } = computeDeviceProfile();
      if (isLite) root.dataset.perf = "lite";
      else root.removeAttribute("data-perf");
      updateBootDom({ mode: badge });
      window.dispatchEvent(new CustomEvent("pk-perf-change", { detail: { isLite } }));
      return { isLite, badge };
    };

    const { isLite, badge } = syncDevicePerf();

    const stopProgressTicker = () => {
      if (progressTickRef.current) {
        window.clearInterval(progressTickRef.current);
        progressTickRef.current = null;
      }
    };

    const clearBootOverlay = (immediate = false) => {
      stopProgressTicker();
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);

      if (!root.hasAttribute("data-booting")) return;

      const bootEl = document.getElementById("pk-boot");
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (immediate || reduced) {
        root.removeAttribute("data-booting");
        root.removeAttribute("data-boot-closing");
        bootEl?.setAttribute("aria-hidden", "true");
        return;
      }

      root.dataset.bootClosing = "true";
      root.removeAttribute("data-booting");
      closeTimerRef.current = window.setTimeout(() => {
        root.removeAttribute("data-boot-closing");
        bootEl?.setAttribute("aria-hidden", "true");
      }, 280);
    };

    const runBootSequence = (opts: {
      title: string;
      target: string;
      minHoldMs: number;
      maxHoldMs: number;
      statusWorking: string;
      statusDone: string;
      waitForLoad?: boolean;
    }) => {
      stopProgressTicker();
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);

      root.removeAttribute("data-boot-closing");
      root.dataset.booting = "true";
      document.getElementById("pk-boot")?.setAttribute("aria-hidden", "false");

      const startAt = performance.now();
      let currentPct = document.readyState === "interactive" ? 36 : 18;
      updateBootDom({
        title: opts.title,
        target: opts.target,
        status: opts.statusWorking,
        mode: badge,
        progress: currentPct,
        stage: 1,
      });

      progressTickRef.current = window.setInterval(() => {
        const readyFloor =
          document.readyState === "complete"
            ? 88
            : document.readyState === "interactive"
            ? 56
            : 28;
        const fontsReadyBonus = document.fonts?.status === "loaded" ? 14 : 0;
        const cap = Math.min(94, Math.max(readyFloor + fontsReadyBonus, currentPct + 8));
        currentPct = Math.min(94, currentPct + Math.max(1.5, (cap - currentPct) * 0.22));
        const stage: 1 | 2 = currentPct >= 52 ? 2 : 1;
        updateBootDom({
          progress: currentPct,
          stage,
          status:
            stage === 2 && isLite
              ? "Adaptive lite profile applied for smoother rendering."
              : stage === 2
              ? "Hydrating fonts & interactive islands..."
              : opts.statusWorking,
        });
      }, 65);

      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        stopProgressTicker();

        const elapsed = performance.now() - startAt;
        const remainingHold = Math.max(0, opts.minHoldMs - elapsed);

        updateBootDom({
          progress: 100,
          stage: 3,
          status: opts.statusDone,
        });

        settleTimerRef.current = window.setTimeout(() => {
          clearBootOverlay(false);
        }, remainingHold + 180);
      };

      const maxGuard = window.setTimeout(finish, opts.maxHoldMs);

      if (opts.waitForLoad && document.readyState !== "complete") {
        const onLoad = () => {
          window.removeEventListener("load", onLoad);
          window.clearTimeout(maxGuard);
          finish();
        };
        window.addEventListener("load", onLoad, { once: true });
      } else {
        window.setTimeout(() => {
          window.clearTimeout(maxGuard);
          finish();
        }, opts.minHoldMs);
      }
    };

    // If initial SSR boot overlay opened for slow load, slow network, or ?boot=1 preview
    if (root.hasAttribute("data-booting")) {
      const reason = root.dataset.bootReason;
      const isPreview = reason === "preview";
      runBootSequence({
        title: isPreview ? "Node Diagnostics // Preview" : "Synchronizing workspace",
        target: `parthkhansali.tech${window.location.pathname}`,
        minHoldMs: isPreview ? 1100 : 320,
        maxHoldMs: isPreview ? 1600 : 2200,
        statusWorking: isLite
          ? "Constrained device detected: streamlining animations & canvas..."
          : "Hydrating client runtime & assets...",
        statusDone: "Workspace online.",
        waitForLoad: !isPreview,
      });

      // Clean preview flag from URL silently without forcing navigation
      if (isPreview && window.location.search.includes("boot=1")) {
        try {
          const url = new URL(window.location.href);
          url.searchParams.delete("boot");
          window.history.replaceState(null, "", url.pathname + url.search + url.hash);
        } catch {}
      }
    }

    // Track slow client-side route transitions across static chunks
    const startRouteIndicator = (targetPath: string) => {
      const navBar = document.getElementById("pk-nav-progress");
      navBar?.classList.add("is-active");
      root.dataset.navigating = "true";

      if (routeTimerRef.current) window.clearTimeout(routeTimerRef.current);
      if (routeSafetyRef.current) window.clearTimeout(routeSafetyRef.current);

      routeTimerRef.current = window.setTimeout(() => {
        stopProgressTicker();
        root.removeAttribute("data-boot-closing");
        root.dataset.booting = "true";
        document.getElementById("pk-boot")?.setAttribute("aria-hidden", "false");
        let routePct = 24;
        updateBootDom({
          title: "Loading route",
          target: `parthkhansali.tech${targetPath}`,
          status: "Fetching page module over current connection...",
          mode: computeDeviceProfile().badge,
          progress: routePct,
          stage: 2,
        });
        progressTickRef.current = window.setInterval(() => {
          routePct = Math.min(92, routePct + Math.max(1.2, (92 - routePct) * 0.14));
          updateBootDom({ progress: routePct });
        }, 70);
      }, 360);

      // Fail-safe so offline/aborted chunk requests can never leave UI stuck
      routeSafetyRef.current = window.setTimeout(() => {
        root.removeAttribute("data-navigating");
        navBar?.classList.remove("is-active");
        clearBootOverlay(false);
      }, 6000);
    };

    const onDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const anchor = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      try {
        const dest = new URL(anchor.href, window.location.href);
        if (dest.origin !== window.location.origin) return;
        const normDest = dest.pathname.endsWith("/") ? dest.pathname : `${dest.pathname}/`;
        const normCurr = window.location.pathname.endsWith("/")
          ? window.location.pathname
          : `${window.location.pathname}/`;
        if (normDest === normCurr) return;
        startRouteIndicator(normDest);
      } catch {}
    };

    const onSkipClick = () => {
      if (routeTimerRef.current) {
        window.clearTimeout(routeTimerRef.current);
        routeTimerRef.current = null;
      }
      clearBootOverlay(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && root.hasAttribute("data-booting")) {
        onSkipClick();
      }
    };

    const onPreviewBoot = () => {
      const liveProfile = syncDevicePerf();
      runBootSequence({
        title: "System Boot // Telemetry",
        target: `parthkhansali.tech${window.location.pathname}`,
        minHoldMs: 1150,
        maxHoldMs: 1600,
        statusWorking: liveProfile.isLite
          ? "Lite profile active: lower frame rate & shadow blur off."
          : "Checking static shell, fonts, and client islands...",
        statusDone: "All systems verified.",
      });
    };

    const skipBtn = document.getElementById("pk-boot-skip");
    skipBtn?.addEventListener("click", onSkipClick);
    document.addEventListener("click", onDocumentClick, { capture: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pk-boot-preview", onPreviewBoot);

    const nav = navigator as NavigatorWithDeviceInfo;
    const conn = nav.connection ?? nav.mozConnection ?? nav.webkitConnection;
    conn?.addEventListener?.("change", syncDevicePerf);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener?.("change", syncDevicePerf);

    return () => {
      skipBtn?.removeEventListener("click", onSkipClick);
      document.removeEventListener("click", onDocumentClick, { capture: true });
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pk-boot-preview", onPreviewBoot);
      conn?.removeEventListener?.("change", syncDevicePerf);
      mq.removeEventListener?.("change", syncDevicePerf);
      if (routeTimerRef.current) window.clearTimeout(routeTimerRef.current);
      if (routeSafetyRef.current) window.clearTimeout(routeSafetyRef.current);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      stopProgressTicker();
    };
  }, []);

  // Resolve active route-transition progress once Next.js commits the new pathname
  useEffect(() => {
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    if (routeTimerRef.current) {
      window.clearTimeout(routeTimerRef.current);
      routeTimerRef.current = null;
    }
    if (routeSafetyRef.current) {
      window.clearTimeout(routeSafetyRef.current);
      routeSafetyRef.current = null;
    }

    if (progressTickRef.current) {
      window.clearInterval(progressTickRef.current);
      progressTickRef.current = null;
    }

    const root = document.documentElement;
    root.removeAttribute("data-navigating");
    const navBar = document.getElementById("pk-nav-progress");
    navBar?.classList.remove("is-active");

    if (root.hasAttribute("data-booting")) {
      updateBootDom({
        progress: 100,
        stage: 3,
        status: "Route ready.",
      });
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      root.dataset.bootClosing = "true";
      root.removeAttribute("data-booting");
      closeTimerRef.current = window.setTimeout(() => {
        root.removeAttribute("data-boot-closing");
      }, 240);
    }
  }, [pathname]);

  return null;
}
