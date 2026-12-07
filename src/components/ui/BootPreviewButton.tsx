"use client";

import { useEffect, useState } from "react";

/**
 * Unobtrusive colophon trigger letting visitors inspect the boot telemetry
 * screen on demand and surfaces when adaptive lite mode is active.
 */
export default function BootPreviewButton() {
  const [isLite, setIsLite] = useState(false);

  useEffect(() => {
    const sync = () => {
      setIsLite(document.documentElement.dataset.perf === "lite");
    };
    sync();
    window.addEventListener("pk-perf-change", sync);
    return () => window.removeEventListener("pk-perf-change", sync);
  }, []);

  return (
    <button
      type="button"
      className="pk-boot-replay-btn"
      onClick={() => window.dispatchEvent(new CustomEvent("pk-boot-preview"))}
      title="Run system boot telemetry check"
    >
      <span className="pk-boot__dot" aria-hidden="true" />
      <span>{isLite ? "Lite mode active · Boot check" : "System boot"}</span>
    </button>
  );
}
