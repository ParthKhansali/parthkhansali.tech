"use client";

import { useEffect, useRef } from "react";

export default function ProjectCursorBadge() {
  const badgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const badge = badgeRef.current;
    if (!badge) return;

    const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isFinePointer || reducedMotion || document.documentElement.dataset.perf === "lite") {
      return;
    }

    let animId = 0;
    let targetX = -200;
    let targetY = -200;
    let currentX = -200;
    let currentY = -200;
    let isVisible = false;
    let hasMoved = false;

    const updatePosition = () => {
      animId = 0;
      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.22;
      currentY += dy * 0.22;

      badge.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${
        isVisible ? 1 : 0.5
      })`;

      if (Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3) {
        animId = requestAnimationFrame(updatePosition);
      }
    };

    const scheduleFrame = () => {
      if (!animId && document.documentElement.dataset.perf !== "lite") {
        animId = requestAnimationFrame(updatePosition);
      }
    };

    const onMove = (e: MouseEvent | PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;

      if (!hasMoved) {
        currentX = targetX;
        currentY = targetY;
        hasMoved = true;
      }

      const target = e.target as HTMLElement | null;
      const isProjectTarget = Boolean(
        target?.closest(
          ".project-card, [data-project-tile], .showcase-item, .showcase__tile, .work-card, .showcase-gehu, .showcase-orvess, .showcase-meghavyuha"
        )
      );

      if (isProjectTarget !== isVisible) {
        isVisible = isProjectTarget;
        badge.classList.toggle("is-visible", isVisible);
      }

      if (isVisible) {
        scheduleFrame();
      }
    };

    const onLeave = () => {
      if (!isVisible) return;
      isVisible = false;
      badge.classList.remove("is-visible");
      scheduleFrame();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("mouseleave", onLeave);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div ref={badgeRef} className="project-cursor-badge" aria-hidden="true">
      <div className="project-cursor-badge__ring">
        {/* Rotating Text Ring */}
        <div className="project-cursor-badge__text-spinner">
          <svg
            className="project-cursor-badge__text-svg"
            viewBox="0 0 100 100"
            width="100%"
            height="100%"
          >
            <path
              id="badgeCirclePath"
              d="M 50, 50 m -36, 0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
              fill="none"
            />
            <text className="project-cursor-badge__text">
              <textPath
                href="#badgeCirclePath"
                startOffset="0%"
                textLength="224"
                lengthAdjust="spacing"
              >
                OPEN TO EXPLORE • VIEW PROJECT •
              </textPath>
            </text>
          </svg>
        </div>

        {/* Inner static dark core with glowing emerald eye */}
        <div className="project-cursor-badge__center">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" fill="currentColor" />
          </svg>
        </div>
      </div>
    </div>
  );
}
