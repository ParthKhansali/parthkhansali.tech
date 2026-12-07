"use client";

import {
  resolveWidgetAppearance,
  WIDGET_SURFACE_PRESETS,
  WIDGET_TINT_SWATCHES,
} from "@/lib/studio/widgetAppearance";
import type {
  WidgetAppearance,
  WidgetLayoutItem,
  WidgetRadiusPreset,
} from "@/types/studio";

interface WidgetAppearanceEditorProps {
  widget: WidgetLayoutItem;
  onChange: (patch: Partial<WidgetAppearance>) => void;
  onReset: () => void;
  onApplyToAll?: (next: WidgetAppearance) => void;
}

export function WidgetAppearanceEditor({
  widget,
  onChange,
  onReset,
  onApplyToAll,
}: WidgetAppearanceEditorProps) {
  const curr = resolveWidgetAppearance(widget);
  const patch = (nextPatch: Partial<WidgetAppearance>) => onChange(nextPatch);

  return (
    <div className="space-y-2.5 text-[11px]">
      {/* Quick Surface Presets */}
      <div className="grid grid-cols-4 gap-1">
        {WIDGET_SURFACE_PRESETS.map((preset) => {
          const isMatch =
            Math.abs(curr.bgOpacity - (preset.patch.bgOpacity ?? 0)) < 0.04 &&
            Math.abs(curr.borderOpacity - (preset.patch.borderOpacity ?? 0)) < 0.04;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => patch(preset.patch)}
              className={`rounded-lg px-2 py-1 text-[10px] font-medium transition-colors ${
                isMatch
                  ? "bg-[var(--st-accent)] font-semibold text-[var(--st-on-accent)]"
                  : "border border-white/15 bg-black/30 hover:bg-white/10"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Sliders: Background Transparency, Backdrop Blur, Border Opacity, Text Opacity */}
      <div className="space-y-1.5">
        <label className="flex items-center justify-between gap-2">
          <span className="opacity-80">Background</span>
          <div className="flex items-center gap-2">
            <input
              type="range"
              aria-label={`${widget.title} background opacity`}
              min={0}
              max={0.95}
              step={0.03}
              value={curr.bgOpacity}
              onChange={(e) => patch({ bgOpacity: Number(e.target.value) })}
              className="w-24 accent-[var(--st-accent)]"
            />
            <span className="studio-digit w-8 text-right opacity-75">
              {Math.round(curr.bgOpacity * 100)}%
            </span>
          </div>
        </label>

        <label className="flex items-center justify-between gap-2">
          <span className="opacity-80">Blur</span>
          <div className="flex items-center gap-2">
            <input
              type="range"
              aria-label={`${widget.title} backdrop blur`}
              min={0}
              max={28}
              step={2}
              value={curr.bgBlurPx}
              onChange={(e) => patch({ bgBlurPx: Number(e.target.value) })}
              className="w-24 accent-[var(--st-accent)]"
            />
            <span className="studio-digit w-8 text-right opacity-75">
              {curr.bgBlurPx}px
            </span>
          </div>
        </label>

        <label className="flex items-center justify-between gap-2">
          <span className="opacity-80">Border</span>
          <div className="flex items-center gap-2">
            <input
              type="range"
              aria-label={`${widget.title} border opacity`}
              min={0}
              max={0.45}
              step={0.03}
              value={curr.borderOpacity}
              onChange={(e) => patch({ borderOpacity: Number(e.target.value) })}
              className="w-24 accent-[var(--st-accent)]"
            />
            <span className="studio-digit w-8 text-right opacity-75">
              {Math.round(curr.borderOpacity * 100)}%
            </span>
          </div>
        </label>

        <label className="flex items-center justify-between gap-2">
          <span className="opacity-80">Content</span>
          <div className="flex items-center gap-2">
            <input
              type="range"
              aria-label={`${widget.title} content opacity`}
              min={0.45}
              max={1}
              step={0.05}
              value={curr.textOpacity}
              onChange={(e) => patch({ textOpacity: Number(e.target.value) })}
              className="w-24 accent-[var(--st-accent)]"
            />
            <span className="studio-digit w-8 text-right opacity-75">
              {Math.round(curr.textOpacity * 100)}%
            </span>
          </div>
        </label>
      </div>

      {/* Corners + Backdrop Tint Swatches */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
        <div className="flex items-center gap-1">
          {(["sharp", "soft", "rounded", "pill"] as WidgetRadiusPreset[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => patch({ radius: r })}
              className={`rounded-md px-1.5 py-0.5 text-[10px] capitalize ${
                curr.radius === r
                  ? "bg-white/25 font-semibold text-white"
                  : "opacity-65 hover:bg-white/10 hover:opacity-100"
              }`}
            >
              {r === "rounded" ? "round" : r}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5" role="group" aria-label="Surface tint">
          {WIDGET_TINT_SWATCHES.map((sw) => {
            const active = curr.tintColor === sw.hex;
            return (
              <button
                key={sw.label}
                type="button"
                title={sw.label}
                aria-label={`${sw.label} surface tint`}
                aria-pressed={active}
                onClick={() => patch({ tintColor: sw.hex })}
                style={{
                  backgroundColor: sw.hex || "#1c1d22",
                }}
                className={`h-4 w-4 rounded-full border transition-transform ${
                  active
                    ? "scale-110 border-[var(--st-accent)] ring-1 ring-[var(--st-accent)]"
                    : "border-white/30 hover:scale-105"
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
        <button
          type="button"
          onClick={onReset}
          className="text-[10px] opacity-75 hover:underline hover:opacity-100"
        >
          Reset Look
        </button>
        {onApplyToAll && (
          <button
            type="button"
            onClick={() => onApplyToAll(curr)}
            className="rounded-full bg-white/12 px-2.5 py-0.5 text-[10px] font-medium hover:bg-white/20"
          >
            Apply to All Widgets
          </button>
        )}
      </div>
    </div>
  );
}
