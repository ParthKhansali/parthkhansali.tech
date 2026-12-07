import type {
  WidgetAppearance,
  WidgetKind,
  WidgetLayoutItem,
  WidgetRadiusPreset,
} from "@/types/studio";

export const DEFAULT_AMBIENT_APPEARANCE: WidgetAppearance = {
  bgOpacity: 0,
  bgBlurPx: 0,
  borderOpacity: 0,
  textOpacity: 1,
  radius: "rounded",
  tintColor: "",
};

export const DEFAULT_CARD_APPEARANCE: WidgetAppearance = {
  bgOpacity: 0.72,
  bgBlurPx: 18,
  borderOpacity: 0.14,
  textOpacity: 1,
  radius: "rounded",
  tintColor: "",
};

export function isCardDefaultKind(kind: WidgetKind): boolean {
  return kind === "tasks" || kind === "sound" || kind === "notes";
}

export function resolveWidgetAppearance(widget: WidgetLayoutItem): WidgetAppearance {
  const base = isCardDefaultKind(widget.kind)
    ? DEFAULT_CARD_APPEARANCE
    : DEFAULT_AMBIENT_APPEARANCE;
  return {
    ...base,
    ...widget.appearance,
  };
}

export const WIDGET_SURFACE_PRESETS: Array<{
  id: string;
  label: string;
  patch: Partial<WidgetAppearance>;
}> = [
  {
    id: "clear",
    label: "Clear",
    patch: { bgOpacity: 0, bgBlurPx: 0, borderOpacity: 0, radius: "rounded" },
  },
  {
    id: "frosted",
    label: "Frosted",
    patch: { bgOpacity: 0.34, bgBlurPx: 20, borderOpacity: 0.18, radius: "rounded" },
  },
  {
    id: "smoked",
    label: "Smoked",
    patch: { bgOpacity: 0.74, bgBlurPx: 16, borderOpacity: 0.14, radius: "rounded" },
  },
  {
    id: "outline",
    label: "Outline",
    patch: { bgOpacity: 0.08, bgBlurPx: 6, borderOpacity: 0.32, radius: "soft" },
  },
];

export const WIDGET_TINT_SWATCHES: Array<{ label: string; hex: string }> = [
  { label: "Default", hex: "" },
  { label: "Obsidian", hex: "#101114" },
  { label: "Espresso", hex: "#1c1512" },
  { label: "Forest", hex: "#0f1c16" },
  { label: "Indigo", hex: "#12172a" },
];

export const WIDGET_RADIUS_PX: Record<WidgetRadiusPreset, string> = {
  sharp: "10px",
  soft: "18px",
  rounded: "26px",
  pill: "36px",
};

export function hexToRgba(hex: string, alpha: number): string {
  const safeAlpha = Math.max(0, Math.min(1, alpha));
  const cleaned = hex.trim().replace("#", "");
  if (cleaned.length !== 6) {
    return `rgba(16, 17, 20, ${safeAlpha})`;
  }
  const r = Number.parseInt(cleaned.slice(0, 2), 16);
  const g = Number.parseInt(cleaned.slice(2, 4), 16);
  const b = Number.parseInt(cleaned.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) {
    return `rgba(16, 17, 20, ${safeAlpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`;
}
