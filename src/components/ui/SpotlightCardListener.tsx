"use client";

import { useEffect } from "react";

// Match only surfaces that actually consume these CSS properties.
const surfaces = "[data-magnetic], .card, .skill-tile, .project-card, .award-card, .stat-card, .misc-card, .timeline__card";

export default function SpotlightCardListener() {
  useEffect(() => {
    const motion = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let active: HTMLElement | null = null;
    let frame = 0;
    let x = 0;
    let y = 0;

    function paint() {
      frame = 0;
      if (!active?.isConnected) return release();
      const rect = active.getBoundingClientRect();
      if (active.dataset.magnetic !== undefined) {
        const strength = Number(active.dataset.magnetic);
        active.style.setProperty("--mx", `${strength * (2 * (x - rect.left) / rect.width - 1)}px`);
        active.style.setProperty("--my", `${strength * (2 * (y - rect.top) / rect.height - 1)}px`);
      } else {
        active.style.setProperty("--spotlight-x", `${x - rect.left}px`);
        active.style.setProperty("--spotlight-y", `${y - rect.top}px`);
      }
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    }

    function release() {
      if (!active) return;
      cancelAnimationFrame(frame);
      frame = 0;
      active.removeEventListener("pointermove", move);
      active.removeEventListener("pointerleave", release);
      active.removeEventListener("pointercancel", release);
      const prefix = active.hasAttribute("data-magnetic") ? "--m" : "--spotlight-";
      active.style.removeProperty(prefix + "x");
      active.style.removeProperty(prefix + "y");
      active = null;
    }

    // No pointermove work over plain page content or the Study Studio canvas.
    function enter(event: PointerEvent) {
      if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
      const next = event.target.closest<HTMLElement>(surfaces);
      if (next === active) return;
      release();
      if (!next || (next.closest(".studio-root") && next.dataset.magnetic === undefined)) return;
      active = next;
      active.addEventListener("pointermove", move, { passive: true });
      active.addEventListener("pointerleave", release);
      active.addEventListener("pointercancel", release);
      move(event);
    }

    function sync() {
      if (motion.matches && document.documentElement.dataset.perf !== "lite") {
        document.addEventListener("pointerover", enter, { passive: true });
      } else {
        document.removeEventListener("pointerover", enter);
        release();
      }
    }

    sync();
    motion.addEventListener("change", sync);
    window.addEventListener("pk-perf-change", sync);
    window.addEventListener("blur", release);
    return () => {
      motion.removeEventListener("change", sync);
      window.removeEventListener("pk-perf-change", sync);
      window.removeEventListener("blur", release);
      document.removeEventListener("pointerover", enter);
      release();
    };
  }, []);

  return null;
}
