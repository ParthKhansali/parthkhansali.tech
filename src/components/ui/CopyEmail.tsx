"use client";

import { useEffect, useRef, useState } from "react";

export default function CopyEmail({ email }: { email: string }) {
  const [message, setMessage] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setMessage("Copied ✓");
    } catch {
      setMessage("Select the address to copy it manually.");
    }
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(""), 3200);
  }

  return (
    <div className="connect__note">
      <span>{email}</span>
      <button className="link" type="button" onClick={copy} aria-label="Copy email address">
        <span role="status">{message || "Copy"}</span>
      </button>
    </div>
  );
}
