"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { BlurIconSwap } from "@/components/ui/BlurIconSwap";
import { playInterfaceSound, releaseInterfaceSound } from "@/lib/interfaceSound";

interface SoundToggleProps {
  className?: string;
}

const STORAGE_KEY = "pk-interface-sound";

const INTERACTIVE_SELECTOR =
  'a[href], button, summary, [role="button"], [role="link"], [role="tab"], [role="menuitem"], input[type="button"], input[type="submit"], input[type="reset"]';
const EXCLUDED_SELECTOR = ".studio-root, .crt-station-wrapper";

function subscribe(changed: () => void) {
  window.addEventListener("storage", changed);
  window.addEventListener("pk-sound", changed);
  return () => {
    window.removeEventListener("storage", changed);
    window.removeEventListener("pk-sound", changed);
  };
}

function preference() {
  try { return localStorage.getItem(STORAGE_KEY) === "on"; }
  catch { return false; }
}

function handleDelegatedClick(event: MouseEvent) {
  if (!event.isTrusted) return;
  if (!(event.target instanceof Element)) return;
  if (event.target.closest(EXCLUDED_SELECTOR)) return;

  const interactive = event.target.closest(INTERACTIVE_SELECTOR);
  if (!interactive) return;
  if (interactive.hasAttribute("data-sound-toggle")) return;
  if (interactive.matches(':disabled, [disabled], [aria-disabled="true"]')) return;

  const isNavigation = interactive.matches('a[href], [role="link"]');
  playInterfaceSound(isNavigation ? "navigate" : "tap");
}

function onVisibilityChange() {
  if (document.hidden) releaseInterfaceSound();
}

export default function SoundToggle({ className = "" }: SoundToggleProps) {
  const stored = useSyncExternalStore(subscribe, preference, () => false);
  const [session, setSession] = useState<boolean>();
  const enabled = session ?? stored;

  useEffect(() => {
    if (!enabled) return;
    document.addEventListener("click", handleDelegatedClick, true);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("click", handleDelegatedClick, true);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      releaseInterfaceSound();
    };
  }, [enabled]);

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!event.nativeEvent.isTrusted) return;
    const next = !enabled;
    try {
      localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
      window.dispatchEvent(new Event("pk-sound"));
    } catch {
      setSession(next);
    }
    if (next) playInterfaceSound("on");
  };

  const label = enabled ? "Mute interface click sounds" : "Enable interface click sounds";

  return (
    <button
      type="button"
      data-sound-toggle="true"
      onClick={handleToggle}
      className={`sound-toggle-btn kx-toggle kx-fitts-hit ${enabled ? "is-enabled" : "is-muted"} ${className}`.trim()}
      aria-label={label}
      aria-pressed={enabled}
      title={label}
    >
      <BlurIconSwap
        active={enabled}
        activeIcon={
          <svg
            className="sound-toggle-svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        }
        inactiveIcon={
          <svg
            className="sound-toggle-svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <line x1="22" y1="9" x2="16" y2="15" />
            <line x1="16" y1="9" x2="22" y2="15" />
          </svg>
        }
      />
    </button>
  );
}
