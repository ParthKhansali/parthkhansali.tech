"use client";

import { CompanionScene } from "@/components/studio/companions/CompanionScene";
import type { CompanionId } from "@/types/studio";

interface SplashProps {
  companionId?: CompanionId;
  customUrl?: string | null;
  message?: string;
  submessage?: string;
}

export function StudioLoadingScreen({
  companionId = "cat",
  customUrl = null,
  message = "Getting your desk ready",
  submessage = "Loading fonts and saved local media...",
}: SplashProps) {
  return (
    <div
      className="studio-root flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center"
      role="status"
      aria-live="polite"
    >
      <CompanionScene
        companionId={companionId}
        state="loading"
        size={96}
        customUrl={customUrl}
      />
      <div className="max-w-md space-y-2">
        <h1 className="studio-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {message}
        </h1>
        <p className="text-sm opacity-75">{submessage}</p>
      </div>
      <progress
        aria-label="Loading study studio"
        className="h-1.5 w-44 overflow-hidden rounded-full accent-[var(--st-accent)]"
      />
    </div>
  );
}

interface ErrorScreenProps {
  companionId?: CompanionId;
  customUrl?: string | null;
  title?: string;
  detail?: string;
  onRetry?: () => void;
  onResetVault?: () => void;
}

export function StudioErrorScreen({
  companionId = "cat",
  customUrl = null,
  title = "The timer hit a snag",
  detail = "Your timer data is still safe in this browser. Try reloading or restoring defaults.",
  onRetry,
  onResetVault,
}: ErrorScreenProps) {
  return (
    <div
      className="studio-root flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center"
      role="alert"
    >
      <CompanionScene
        companionId={companionId}
        state="error"
        size={96}
        customUrl={customUrl}
      />
      <div className="max-w-md space-y-2">
        <h1 className="studio-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="text-sm leading-relaxed opacity-80">{detail}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="studio-btn studio-btn-primary"
          >
            Try Again
          </button>
        )}
        {onResetVault && (
          <button
            type="button"
            onClick={onResetVault}
            className="studio-btn"
          >
            Restore Default Layout
          </button>
        )}
      </div>
    </div>
  );
}

interface EmptyStateProps {
  companionId: CompanionId;
  customUrl?: string | null;
  title: string;
  hint: string;
}

export function CompanionEmptyState({
  companionId,
  customUrl,
  title,
  hint,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-5 text-center">
      <CompanionScene
        companionId={companionId}
        state="empty"
        size={64}
        customUrl={customUrl}
      />
      <p className="text-xs font-semibold">{title}</p>
      <p className="max-w-[22ch] text-[11px] leading-snug opacity-70">{hint}</p>
    </div>
  );
}
