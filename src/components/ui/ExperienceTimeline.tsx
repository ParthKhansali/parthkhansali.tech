"use client";

import { useEffect, useRef, useState } from "react";

export interface ExperienceItem {
  title: string;
  org: string;
  period: string;
  detail: string;
  tags: string[];
  tone?: string;
}

interface ExperienceTimelineProps {
  items: ExperienceItem[];
}

export default function ExperienceTimeline({ items }: ExperienceTimelineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const progressLineRef = useRef<HTMLDivElement>(null);
  const progressHeadRef = useRef<HTMLSpanElement>(null);
  const [activeDots, setActiveDots] = useState<boolean[]>(() => items.map(() => false));
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const activeDotsRef = useRef<boolean[]>(items.map(() => false));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let animId = 0;
    let isVisible = true;
    let targetProgress = 0;
    let currentProgress = 0;
    let cachedHeight = container.offsetHeight || 1;
    let cachedDotTops = items.map((_, idx) => dotRefs.current[idx]?.offsetTop ?? 0);

    const isLowPower = () =>
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.perf === "lite";

    const measureLayout = () => {
      cachedHeight = container.offsetHeight || 1;
      cachedDotTops = items.map((_, idx) => dotRefs.current[idx]?.offsetTop ?? 0);
    };

    const applyProgress = (value: number) => {
      if (progressLineRef.current) {
        progressLineRef.current.style.transform = `scaleY(${value})`;
      }
      if (progressHeadRef.current) {
        progressHeadRef.current.style.top = `${(value * 100).toFixed(2)}%`;
        progressHeadRef.current.style.opacity = value > 0.015 ? "1" : "0";
      }

      const currentY = value * cachedHeight;
      let changed = false;
      const next = cachedDotTops.map((dotTop, idx) => {
        const reached = currentY >= dotTop - 12;
        if (reached !== activeDotsRef.current[idx]) changed = true;
        return reached;
      });

      if (changed) {
        activeDotsRef.current = next;
        setActiveDots(next);
      }
    };

    const calculateTarget = () => {
      const rect = container.getBoundingClientRect();
      const startPoint = window.innerHeight * 0.65;
      const scrolledDistance = startPoint - rect.top;
      targetProgress = Math.min(1, Math.max(0, scrolledDistance / cachedHeight));
    };

    const tick = () => {
      animId = 0;
      if (isLowPower()) {
        currentProgress = targetProgress;
        applyProgress(currentProgress);
        return;
      }

      const delta = targetProgress - currentProgress;
      if (Math.abs(delta) < 0.001) {
        currentProgress = targetProgress;
        applyProgress(currentProgress);
        return;
      }

      currentProgress += delta * 0.14;
      applyProgress(currentProgress);

      if (isVisible && !document.hidden) {
        animId = requestAnimationFrame(tick);
      }
    };

    const scheduleTick = () => {
      if (!animId && isVisible && !document.hidden) {
        animId = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      calculateTarget();
      scheduleTick();
    };

    const onResize = () => {
      measureLayout();
      calculateTarget();
      scheduleTick();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) {
          calculateTarget();
          scheduleTick();
        } else if (animId) {
          cancelAnimationFrame(animId);
          animId = 0;
        }
      },
      { rootMargin: "160px 0px" }
    );
    observer.observe(container);

    measureLayout();
    calculateTarget();
    applyProgress(isLowPower() ? targetProgress : 0);
    if (targetProgress > 0) scheduleTick();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pk-perf-change", onScroll);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pk-perf-change", onScroll);
    };
  }, [items]);

  return (
    <div ref={containerRef} className="timeline-wrapper">
      {/* Scroll-driven progression line track */}
      <div className="timeline-track" aria-hidden="true">
        <div
          ref={progressLineRef}
          className="timeline-progress"
          style={{ transformOrigin: "top center", transform: "scaleY(0)" }}
        />
        <span
          ref={progressHeadRef}
          className="timeline-progress__head"
          style={{ opacity: 0 }}
        />
      </div>

      <ol className="timeline">
        {items.map((item, idx) => {
          const isReached = activeDots[idx];
          return (
            <li key={`${item.title}-${item.period}`} className="timeline__item">
              <span
                ref={(el) => {
                  dotRefs.current[idx] = el;
                }}
                className={`timeline__dot ${isReached ? "is-reached" : ""}`}
                aria-hidden="true"
              />

              <div className="timeline__card card">
                <div className="timeline__meta">
                  <span className="timeline__period">{item.period}</span>
                  <span className="timeline__sep" aria-hidden="true">·</span>
                  <span className="timeline__org">{item.org}</span>
                </div>

                <h3 className="timeline__title">{item.title}</h3>
                <p className="timeline__detail">{item.detail}</p>

                <div className="chip-list">
                  {item.tags.map((tag) => (
                    <span key={tag} className="chip">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
