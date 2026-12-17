"use client";

import { useEffect, useRef, useState } from "react";
import { BlurIconSwap } from "@/components/ui/BlurIconSwap";

export default function CopyEmail({ email }: { email: string }) {
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setMessage("Copied ✓");
    } catch {
      setCopied(false);
      setMessage("Select the address to copy it manually.");
    }
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setMessage("");
      setCopied(false);
    }, 3200);
  }

  return (
    <div className="connect__note">
      <span>{email}</span>
      <button
        className={`link kx-fitts-hit ${copied ? "kx-pulse-once" : ""}`}
        type="button"
        style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}
        data-magnetic="4"
        onClick={copy}
        aria-label="Copy email address"
      >
        <BlurIconSwap
          active={copied}
          activeIcon={
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          }
          inactiveIcon={
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          }
        />
        <span role="status">{message || "Copy"}</span>
      </button>
    </div>
  );
}
