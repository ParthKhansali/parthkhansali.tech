import type { WidgetKind, WidgetLayoutItem } from "@/types/studio";

export const DESKTOP_REF_WIDTH = 1440;
export const DESKTOP_REF_HEIGHT = 900;
export const MOBILE_BREAKPOINT_PX = 768;

export interface StageDimensions {
  width: number;
  height: number;
}

export interface RenderedWidgetBox {
  left: number;
  top: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  right: number;
  bottom: number;
  visible: boolean;
  x: number;
  y: number;
}

export function isMobileStage(stage: StageDimensions): boolean {
  return stage.width < MOBILE_BREAKPOINT_PX;
}

export function getWidgetMinDimensions(kind: WidgetKind): {
  minW: number;
  minH: number;
} {
  if (kind === "timer") return { minW: 220, minH: 200 };
  if (kind === "hydration") return { minW: 176, minH: 210 };
  if (
    kind === "clock" ||
    kind === "quote" ||
    kind === "study-anchor" ||
    kind === "battery"
  ) {
    return { minW: 140, minH: 54 };
  }
  return { minW: 160, minH: 110 };
}

/**
 * Derive a sensible non-overlapping responsive layout on mobile viewports (<768px)
 * when a widget has not yet been customized specifically for mobile.
 * Never mutates the saved desktop coordinates.
 */
export function resolveMobileFallbackBox(
  widget: WidgetLayoutItem,
  stage: StageDimensions
): { x: number; y: number; width: number; height: number; visible: boolean } {
  const safeW = Math.max(280, stage.width);
  const safeH = Math.max(480, stage.height);
  const maxCardW = Math.max(220, safeW - 24);
  // Reserve dedicated top bar (back + centered clock + right water spirit) and bottom unified mobile dock.
  const topBarBottom = 72;
  const dockReserve = 86;
  const quoteHeight = 44;
  const controls = 56;
  const availH = Math.max(320, safeH - topBarBottom - dockReserve);
  const fitsQuote = availH >= 430;
  const quoteTop = safeH - dockReserve - quoteHeight;
  const timerLimit = fitsQuote ? quoteTop - 8 : safeH - dockReserve - 6;
  const minTimer = 264;
  const timerHeight = Math.max(
    minTimer,
    Math.min(368, Math.round(availH * 0.68), timerLimit - topBarBottom - controls)
  );
  const usableTimerSpace = Math.max(0, timerLimit - topBarBottom - timerHeight - controls);
  const timerTop = topBarBottom + Math.round(usableTimerSpace * 0.48);

  // Battery widget is desktop-only; phones already show battery in the OS status bar.
  if (widget.kind === "battery") {
    return {
      x: 0.5,
      y: 0.1,
      width: 200,
      height: 48,
      visible: false,
    };
  }
  if (widget.kind === "timer" && widget.id === "timer") {
    return {
      x: 0.5,
      y: (timerTop + timerHeight / 2) / safeH,
      width: Math.min(400, maxCardW),
      height: timerHeight,
      visible: widget.visible,
    };
  }
  if (widget.kind === "clock" && widget.id === "clock-primary") {
    // Tuck clock neatly in the top-center between the back button and right-edge water spirit.
    const slotW = Math.max(150, Math.min(200, safeW - 148));
    return {
      x: 0.5,
      y: 36 / safeH,
      width: slotW,
      height: 52,
      visible: widget.visible,
    };
  }
  if (widget.kind === "quote" && widget.id === "quote") {
    return {
      x: 0.5,
      y: (quoteTop + quoteHeight / 2) / safeH,
      width: Math.min(340, maxCardW),
      height: quoteHeight,
      visible: widget.visible && fitsQuote,
    };
  }
  if (widget.kind === "hydration" && widget.id === "hydration") {
    // Mobile uses the right-edge water spirit shortcut unless the user explicitly places the bottle.
    return {
      x: 0.5,
      y: 0.5,
      width: Math.min(220, maxCardW),
      height: Math.min(268, Math.max(200, safeH - 190)),
      visible: false,
    };
  }
  const scaledW = Math.min(widget.width, maxCardW);
  const scaledH = Math.min(widget.height, Math.max(96, safeH - 180));
  return {
    x: 0.5,
    y: Math.max(0.24, Math.min(0.68, widget.y)),
    width: scaledW,
    height: scaledH,
    visible: widget.visible,
  };
}

/**
 * Resolve stored coordinates into the active viewport's raw { x, y, width, height, visible }
 * without writing viewport adaptations back to persisted state.
 */
export function resolveActiveGeometry(
  widget: WidgetLayoutItem,
  stage: StageDimensions
): { x: number; y: number; width: number; height: number; visible: boolean } {
  if (isMobileStage(stage)) {
    if (widget.mobile) {
      return {
        x: widget.mobile.x,
        y: widget.mobile.y,
        width: widget.mobile.width,
        height: widget.mobile.height,
        visible: widget.mobile.visible ?? widget.visible,
      };
    }
    return resolveMobileFallbackBox(widget, stage);
  }
  // Keep the initial side widgets on screen on tablets. Reserve space for the
  // back button next to the clock and never rewrite saved coordinates.
  let x = widget.x;
  const y = widget.y;
  let visible = widget.visible;
  if (widget.id === "quote" && x === 0.815 && widget.width === 390) {
    x = Math.min(x, 1 - (widget.width / 2 + 12) / stage.width);
  } else if (widget.id === "clock-primary" && x === 0.138 && widget.width === 240) {
    x = Math.max(x, (widget.width / 2 + 64) / stage.width);
  } else if (widget.id === "battery" && x === 0.138 && widget.width === 260) {
    x = Math.max(x, (widget.width / 2 + 12) / stage.width);
  } else if (
    widget.id === "hydration" &&
    Math.abs(x - 0.885) < 0.001 &&
    Math.abs(y - 0.5) < 0.001
  ) {
    // Keep stock Water Bottle out of the center timer ring on narrow laptops/tablets; dock capsule stays visible.
    if (stage.width < 1140) {
      visible = false;
    } else {
      x = Math.min(x, 1 - (widget.width / 2 + 14) / stage.width);
    }
  }
  return {
    x,
    y,
    width: widget.width,
    height: widget.height,
    visible,
  };
}

/**
 * Clamp rendered CSS pixel box cleanly inside usable stage boundaries so widgets never
 * clip past the left, right, top, or bottom edges on any monitor or zoom change.
 */
export function clampRenderedBox(
  left: number,
  top: number,
  width: number,
  height: number,
  stage: StageDimensions
): { left: number; top: number } {
  const maxLeft = Math.max(0, stage.width - width);
  const maxTop = Math.max(0, stage.height - height);
  return {
    left: Math.max(0, Math.min(left, maxLeft)),
    top: Math.max(0, Math.min(top, maxTop)),
  };
}

/**
 * Convert normalized center `(x, y)` (where `0.5, 0.5` is exact canvas center)
 * into rendered CSS pixel box coordinates relative to `#studio-canvas`.
 * Always symmetrical: `x = 0.5` places widget center at `stage.width / 2` regardless
 * of widget width, browser chrome, sidebars, fullscreen state, or monitor aspect ratio.
 */
export function normalizedCenterToPixels(
  widget: WidgetLayoutItem,
  stage: StageDimensions
): RenderedWidgetBox {
  const safeStageW = Math.max(300, stage.width);
  const safeStageH = Math.max(360, stage.height);
  const safeStage = { width: safeStageW, height: safeStageH };
  const active = resolveActiveGeometry(widget, safeStage);
  const { minW, minH } = getWidgetMinDimensions(widget.kind);

  const width = Math.max(
    Math.min(minW, safeStageW - 12),
    Math.min(active.width, safeStageW - 12)
  );
  const height = Math.max(
    Math.min(minH, safeStageH - 12),
    Math.min(active.height, safeStageH - 12)
  );

  const unclampedLeft = active.x * safeStageW - width / 2;
  const unclampedTop = active.y * safeStageH - height / 2;
  const clamped = clampRenderedBox(unclampedLeft, unclampedTop, width, height, safeStage);

  return {
    left: clamped.left,
    top: clamped.top,
    width,
    height,
    centerX: clamped.left + width / 2,
    centerY: clamped.top + height / 2,
    right: clamped.left + width,
    bottom: clamped.top + height,
    visible: active.visible,
    x: active.x,
    y: active.y,
  };
}

/**
 * Convert rendered CSS top-left pixel coordinates back into normalized canvas center `(x, y)`.
 */
export function pixelsToNormalizedCenter(
  left: number,
  top: number,
  width: number,
  height: number,
  stage: StageDimensions
): { x: number; y: number } {
  const safeW = Math.max(300, stage.width);
  const safeH = Math.max(360, stage.height);
  return {
    x: Number(((left + width / 2) / safeW).toFixed(5)),
    y: Number(((top + height / 2) / safeH).toFixed(5)),
  };
}

/**
 * Migrate legacy v1 top-left percentage (`xPct, yPct`) layouts into v2 center-normalized `(x, y)`
 * without shifting existing users' curated placements unexpectedly.
 */
export function migrateLegacyWidgetCoords(raw: Partial<WidgetLayoutItem> & { id: string }): {
  x: number;
  y: number;
} {
  if (
    typeof raw.x === "number" &&
    Number.isFinite(raw.x) &&
    typeof raw.y === "number" &&
    Number.isFinite(raw.y)
  ) {
    return { x: raw.x, y: raw.y };
  }
  const w = typeof raw.width === "number" && raw.width > 0 ? raw.width : 300;
  const h = typeof raw.height === "number" && raw.height > 0 ? raw.height : 120;
  const xPct = typeof raw.xPct === "number" && Number.isFinite(raw.xPct) ? raw.xPct : 50;
  const yPct = typeof raw.yPct === "number" && Number.isFinite(raw.yPct) ? raw.yPct : 50;
  const cx = (xPct / 100) * DESKTOP_REF_WIDTH + w / 2;
  const cy = (yPct / 100) * DESKTOP_REF_HEIGHT + h / 2;
  return {
    x: Number((cx / DESKTOP_REF_WIDTH).toFixed(5)),
    y: Number((cy / DESKTOP_REF_HEIGHT).toFixed(5)),
  };
}

/** Check whether two boxes intersect with an optional padding gap. */
function rectsOverlap(
  a: { left: number; top: number; right: number; bottom: number },
  b: { left: number; top: number; right: number; bottom: number },
  gap = 14
): boolean {
  return !(
    a.right + gap <= b.left ||
    b.right + gap <= a.left ||
    a.bottom + gap <= b.top ||
    b.bottom + gap <= a.top
  );
}

/**
 * Find clean open coordinates on the active stage when creating or duplicating a widget,
 * avoiding direct stacking on top of existing visible widgets.
 */
export function findSmartWidgetPlacement(
  width: number,
  height: number,
  existingWidgets: WidgetLayoutItem[],
  stage: StageDimensions,
  anchorNear?: { x: number; y: number }
): { x: number; y: number } {
  const safeW = Math.max(300, stage.width);
  const safeH = Math.max(360, stage.height);
  const w = Math.min(width, safeW - 24);
  const h = Math.min(height, safeH - 96);

  const visibleBoxes = existingWidgets
    .filter((item) => item.visible)
    .map((item) => normalizedCenterToPixels(item, { width: safeW, height: safeH }))
    .filter((b) => b.visible);

  const candidates: Array<{ x: number; y: number }> = [];
  if (anchorNear) {
    const stepX = Math.max(0.06, Math.min(0.24, (w + 28) / safeW));
    const stepY = Math.max(0.06, Math.min(0.24, (h + 24) / safeH));
    candidates.push(
      { x: anchorNear.x + stepX, y: anchorNear.y },
      { x: anchorNear.x - stepX, y: anchorNear.y },
      { x: anchorNear.x, y: anchorNear.y + stepY },
      { x: anchorNear.x, y: anchorNear.y - stepY },
      { x: anchorNear.x + 0.04, y: anchorNear.y + 0.04 }
    );
  }

  candidates.push(
    { x: 0.82, y: 0.28 },
    { x: 0.18, y: 0.28 },
    { x: 0.82, y: 0.68 },
    { x: 0.18, y: 0.68 },
    { x: 0.5, y: 0.18 },
    { x: 0.5, y: 0.78 },
    { x: 0.28, y: 0.5 },
    { x: 0.72, y: 0.5 },
    { x: 0.5, y: 0.5 }
  );

  // Additional grid sweep if desktop/mobile canvas is busy
  for (const ry of [0.22, 0.42, 0.62, 0.78]) {
    for (const rx of [0.16, 0.38, 0.62, 0.84]) {
      candidates.push({ x: rx, y: ry });
    }
  }

  const minCx = w / 2 + 12;
  const maxCx = Math.max(minCx, safeW - w / 2 - 12);
  const minCy = h / 2 + 16;
  const maxCy = Math.max(minCy, safeH - h / 2 - 78);

  for (const cand of candidates) {
    const cx = Math.max(minCx, Math.min(maxCx, cand.x * safeW));
    const cy = Math.max(minCy, Math.min(maxCy, cand.y * safeH));
    const box = {
      left: cx - w / 2,
      top: cy - h / 2,
      right: cx + w / 2,
      bottom: cy + h / 2,
    };
    const collides = visibleBoxes.some((vb) => rectsOverlap(box, vb, 12));
    if (!collides) {
      return {
        x: Number((cx / safeW).toFixed(5)),
        y: Number((cy / safeH).toFixed(5)),
      };
    }
  }

  // Fallback stepped cascade inside safe margins so repeated adds never stack on identical pixels
  const ringStep = (visibleBoxes.length % 5) + 1;
  const dirX = visibleBoxes.length % 2 === 0 ? 1 : -1;
  const dirY = visibleBoxes.length % 3 === 0 ? -1 : 1;
  const rawX = (anchorNear?.x ?? 0.5) + dirX * 0.055 * ringStep;
  const rawY = (anchorNear?.y ?? 0.45) + dirY * 0.045 * ringStep;
  const fallbackCx = Math.max(minCx, Math.min(maxCx, rawX * safeW));
  const fallbackCy = Math.max(minCy, Math.min(maxCy, rawY * safeH));
  return {
    x: Number((fallbackCx / safeW).toFixed(5)),
    y: Number((fallbackCy / safeH).toFixed(5)),
  };
}

/** Check if any visible widget lies mostly outside the current canvas stage. */
export function hasOffscreenWidgets(
  widgets: WidgetLayoutItem[],
  stage: StageDimensions
): boolean {
  if (stage.width < 100 || stage.height < 100) return false;
  return widgets.some((w) => {
    const active = resolveActiveGeometry(w, stage);
    if (!active.visible) return false;
    const rawCx = active.x * stage.width;
    const rawCy = active.y * stage.height;
    return (
      rawCx < 12 ||
      rawCx > stage.width - 12 ||
      rawCy < 12 ||
      rawCy > stage.height - 12
    );
  });
}

/** Pull any off-screen widgets cleanly inside the active viewport bounds. */
export function recoverOffscreenWidgets(
  widgets: WidgetLayoutItem[],
  stage: StageDimensions
): WidgetLayoutItem[] {
  const mobile = isMobileStage(stage);
  return widgets.map((w) => {
    const active = resolveActiveGeometry(w, stage);
    if (!active.visible) return w;
    const box = normalizedCenterToPixels(w, stage);
    const rawCx = active.x * stage.width;
    const rawCy = active.y * stage.height;
    const minCx = box.width / 2 + 12;
    const maxCx = Math.max(minCx, stage.width - box.width / 2 - 12);
    const minCy = box.height / 2 + 16;
    const maxCy = Math.max(minCy, stage.height - box.height / 2 - 72);
    if (
      rawCx >= minCx - 4 &&
      rawCx <= maxCx + 4 &&
      rawCy >= minCy - 4 &&
      rawCy <= maxCy + 4
    ) {
      return w;
    }
    const clampedCx = Math.max(minCx, Math.min(maxCx, rawCx));
    const clampedCy = Math.max(minCy, Math.min(maxCy, rawCy));
    const nx = Number((clampedCx / stage.width).toFixed(5));
    const ny = Number((clampedCy / stage.height).toFixed(5));
    if (mobile) {
      return {
        ...w,
        mobile: {
          x: nx,
          y: ny,
          width: box.width,
          height: box.height,
          visible: box.visible,
        },
      };
    }
    return { ...w, x: nx, y: ny };
  });
}
