"use client";

import { useEffect, useState } from "react";
import { withBasePath } from "@/data/site";
import { IconClose } from "@/components/ui/Icons";
import { SlidingTabGroup } from "@/components/ui/SlidingTabGroup";
import { BlurIconSwap } from "@/components/ui/BlurIconSwap";

export const GPAY_UPI_ID = "parthkhansali@okaxis";

export interface UpiPreset {
  amount: number;
  label: string;
  item: string;
  popular?: boolean;
}

export const UPI_PRESETS: UpiPreset[] = [
  { amount: 10, label: "₹10", item: "Chai" },
  { amount: 30, label: "₹30", item: "Momos", popular: true },
  { amount: 50, label: "₹50", item: "Roll" },
  { amount: 100, label: "₹100", item: "Meal" },
];

export function buildUpiUri(amount: number | null, itemLabel?: string): string {
  const note = amount
    ? `${itemLabel || "Food"} for Parth (${amount} INR)`
    : "Buy Parth some food";
  const params = [
    `pa=${encodeURIComponent(GPAY_UPI_ID)}`,
    `pn=${encodeURIComponent("Parth Khansali")}`,
    ...(amount !== null && amount > 0 ? [`am=${amount.toFixed(2)}`] : []),
    "cu=INR",
    `tn=${encodeURIComponent(note)}`,
  ];
  return `upi://pay?${params.join("&")}`;
}

export const GPAY_UPI_URI = buildUpiUri(null);

interface GPayQrPanelProps {
  compact?: boolean;
  variant?: "portfolio" | "studio";
}

/**
 * Reusable UPI support card displaying Parth's Google Pay QR code, one-tap
 * ₹10/₹30/₹50/₹100 presets with dynamically generated scannable UPI QR codes,
 * copyable UPI ID, and mobile UPI intent deep-links.
 */
export function GPaySupportCard({
  compact = false,
  variant = "portfolio",
}: GPayQrPanelProps) {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [presetQrDataUrl, setPresetQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedPreset = UPI_PRESETS.find((p) => p.amount === selectedAmount) ?? null;
  const activeUpiUri = buildUpiUri(selectedAmount, selectedPreset?.item);

  useEffect(() => {
    if (selectedAmount === null) return undefined;
    let active = true;
    import("qrcode")
      .then((QRCode) =>
        QRCode.toDataURL(activeUpiUri, {
          width: 240,
          margin: 1,
          errorCorrectionLevel: "M",
          color: { dark: "#111418", light: "#ffffff" },
        })
      )
      .then((url) => {
        if (active) setPresetQrDataUrl(url);
      })
      .catch(() => {
        if (active) setPresetQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [activeUpiUri, selectedAmount]);

  const handleCopyUpi = () => {
    if (navigator?.clipboard) {
      navigator.clipboard
        .writeText(GPAY_UPI_ID)
        .then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2400);
        })
        .catch(() => {});
    }
  };

  const isStudio = variant === "studio";
  const showingPresetQr = selectedAmount !== null && Boolean(presetQrDataUrl);

  return (
    <div
      className={
        isStudio
          ? "rounded-2xl border border-[var(--st-border)] bg-black/25 p-5"
          : "card support-food-card"
      }
    >
      <div
        className={
          compact
            ? "flex flex-col items-center gap-4 text-center"
            : "support-food-layout"
        }
      >
        <div className="support-food-qr-wrap">
          {showingPresetQr && presetQrDataUrl ? (
            <div className="support-food-preset-qr">
              <div className="support-food-preset-qr__head">
                <span>PARTH KHANSALI</span>
                <span className="support-food-preset-qr__amt">₹{selectedAmount}</span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={presetQrDataUrl}
                alt={`UPI QR code for ₹${selectedAmount} (${selectedPreset?.item}) to ${GPAY_UPI_ID}`}
                width={200}
                height={200}
                className="support-food-qr-img is-square"
              />
              <p className="support-food-preset-qr__vpa">UPI ID: {GPAY_UPI_ID}</p>
            </div>
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={withBasePath("/gpay-qr.png")}
              alt="Google Pay UPI QR code for Parth Khansali (parthkhansali@okaxis)"
              width={compact ? 210 : 230}
              height={compact ? 290 : 318}
              loading="lazy"
              decoding="async"
              className="support-food-qr-img"
            />
          )}
        </div>

        <div className={compact ? "w-full space-y-3" : "support-food-copy"}>
          <p className={isStudio ? "text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--st-secondary)]" : "eyebrow"}>
            Fuel the builds
          </p>
          <h3 className={isStudio ? "studio-display text-xl font-semibold text-[var(--st-ink)]" : "support-food-title"}>
            Buy me some food
          </h3>
          <p className={isStudio ? "text-xs leading-relaxed text-[var(--st-ink-muted)]" : "body-copy support-food-desc"}>
            Late-night shipping runs on chai and momos. Pick a quick amount to lock it into the QR &amp; UPI link, or scan the open GPay card for any amount.
          </p>

          <SlidingTabGroup<string>
            role="group"
            ariaLabel="Quick UPI amount presets"
            activeId={selectedAmount === null ? "any" : String(selectedAmount)}
            onChange={(id) => setSelectedAmount(id === "any" ? null : Number(id))}
            className={
              isStudio
                ? `max-w-full overflow-x-auto border border-[var(--st-border)] bg-[var(--st-surface-paper)] ${
                    compact ? "mx-auto" : ""
                  }`
                : "support-food-presets kx-glide-track--portfolio"
            }
            pillClassName={isStudio ? "" : "support-food-preset-pill"}
            buttonClassName={
              isStudio
                ? "px-2.5 py-1 text-[11px] font-medium whitespace-nowrap rounded-full"
                : "support-food-preset"
            }
            activeButtonClassName={
              isStudio
                ? "!text-[var(--st-on-accent)] font-semibold"
                : "is-active"
            }
            items={[
              { id: "any", label: "Any" },
              ...UPI_PRESETS.map((preset) => ({
                id: String(preset.amount),
                label: preset.popular ? `${preset.label} ★` : preset.label,
              })),
            ]}
          />

          <div
            className={
              isStudio
                ? `flex flex-wrap items-center gap-2 pt-1 ${compact ? "justify-center" : ""}`
                : "support-food-actions"
            }
          >
            <a
              href={activeUpiUri}
              data-magnetic="4"
              className={
                isStudio
                  ? "studio-btn studio-btn-primary text-xs"
                  : "btn btn--primary btn--small"
              }
            >
              {selectedAmount ? `Pay ₹${selectedAmount} via UPI App ↗` : "Open UPI App ↗"}
            </a>
            <button
              type="button"
              onClick={handleCopyUpi}
              data-magnetic="3"
              className={`kx-progress-btn ${copied ? "is-done kx-pulse-once" : ""} ${
                isStudio ? "studio-btn text-xs" : "btn btn--small"
              }`}
            >
              <BlurIconSwap
                active={copied}
                activeIcon={
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                }
                inactiveIcon={
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                }
              />
              <span>{copied ? `Copied ${GPAY_UPI_ID}` : `Copy: ${GPAY_UPI_ID}`}</span>
            </button>
          </div>
          <p className={isStudio ? "text-[11px] text-[var(--st-ink-muted)]" : "card-meta"} style={{ marginTop: "0.4rem" }}>
            Works with Google Pay, PhonePe, Paytm, BHIM, and any Indian UPI app (0% fees).
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Footer & portfolio-wide modal trigger so visitors can open the GPay QR
 * card cleanly without adding clutter to the main page fold.
 */
export function GPaySupportTrigger({
  label = "Buy me food (GPay)",
  className = "footer-link pk-boot-replay-btn",
}: {
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className}
      >
        {label}
      </button>

      {open && (
        <div
          className="awrs-modal-backdrop"
          onClick={() => setOpen(false)}
          role="presentation"
        >
          <div
            className="card support-food-modal kx-mask-reveal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Support Parth Khansali via Google Pay UPI"
          >
            <div className="support-food-modal__head">
              <span className="wall-modal-tag">UPI // PARTHKHANSALI@OKAXIS</span>
              <button
                type="button"
                className="awrs-icon-btn awrs-close-btn kx-fitts-hit"
                onClick={() => setOpen(false)}
                aria-label="Close support dialog"
                title="Close (Esc)"
              >
                <IconClose size={15} />
              </button>
            </div>
            <div className="kx-stage">
              <GPaySupportCard compact variant="portfolio" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
