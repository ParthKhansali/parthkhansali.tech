"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export interface SlidingTabItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  badge?: React.ReactNode;
  dataAttr?: Record<string, string>;
}

interface SlidingTabGroupProps<T extends string> {
  items: ReadonlyArray<SlidingTabItem<T>>;
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  className?: string;
  pillClassName?: string;
  buttonClassName?: string;
  activeButtonClassName?: string;
  inactiveButtonClassName?: string;
  role?: "tablist" | "group";
}

/**
 * Accessible segmented tab strip with a measured sliding highlight pill (`tab pill glide`)
 * that tracks active selection cleanly across font loads and viewport resizes.
 */
export function SlidingTabGroup<T extends string>({
  items,
  activeId,
  onChange,
  ariaLabel,
  className = "",
  pillClassName = "",
  buttonClassName = "",
  activeButtonClassName = "",
  inactiveButtonClassName = "",
  role = "tablist",
}: SlidingTabGroupProps<T>) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Partial<Record<T, HTMLButtonElement | null>>>({});
  const [glide, setGlide] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measure = useCallback(() => {
    const track = trackRef.current;
    const btn = btnRefs.current[activeId];
    if (!track || !btn) {
      setGlide((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    const nextLeft = btn.offsetLeft;
    const nextWidth = btn.offsetWidth;
    setGlide((prev) =>
      Math.abs(prev.left - nextLeft) < 0.5 &&
      Math.abs(prev.width - nextWidth) < 0.5 &&
      prev.ready
        ? prev
        : { left: nextLeft, width: nextWidth, ready: nextWidth > 0 }
    );
  }, [activeId]);

  useLayoutEffect(() => {
    measure();
  }, [measure, items.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => measure());
      ro.observe(track);
      for (const item of items) {
        const b = btnRefs.current[item.id];
        if (b) ro.observe(b);
      }
    }
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure).catch(() => undefined);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure, items]);

  return (
    <div
      ref={trackRef}
      role={role}
      aria-label={ariaLabel}
      className={`kx-glide-track ${className}`}
    >
      <span
        aria-hidden="true"
        className={`kx-glide-pill ${pillClassName}`}
        style={{
          transform: `translate3d(${Math.round(glide.left)}px, 0, 0)`,
          width: `${Math.round(glide.width)}px`,
          opacity: glide.ready ? 1 : 0,
        }}
      />
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              btnRefs.current[item.id] = el;
            }}
            type="button"
            role={role === "tablist" ? "tab" : undefined}
            aria-selected={role === "tablist" ? isActive : undefined}
            aria-pressed={role === "group" ? isActive : undefined}
            onClick={() => onChange(item.id)}
            className={`kx-glide-tab ${buttonClassName} ${
              isActive ? activeButtonClassName : inactiveButtonClassName
            }`}
            {...(item.dataAttr ?? {})}
          >
            {item.label}
            {item.badge}
          </button>
        );
      })}
    </div>
  );
}
