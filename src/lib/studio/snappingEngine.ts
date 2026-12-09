import type { StageDimensions } from "@/lib/studio/canvasCoords";

export const SNAP_ENTER_PX = 6;
export const SNAP_EXIT_PX = 10;

export interface VisibleInsets {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface SnapTargetBox {
  id: string;
  /** Render box left/top relative to `#studio-canvas`. */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Visible boundary insets from the box border to actual visible content/card edge. */
  insets: VisibleInsets;
}

export interface AxisSnapLock {
  anchor: "start" | "center" | "end" | "spacing";
  targetCoord: number;
  guideLine: number;
  kind: AlignmentGuide["kind"];
  spacingGuide?: SpacingGuide;
}

export interface SnapSessionState {
  lockX: AxisSnapLock | null;
  lockY: AxisSnapLock | null;
}

export interface AlignmentGuide {
  axis: "x" | "y";
  positionPx: number;
  startPx: number;
  endPx: number;
  kind: "canvas-center" | "canvas-edge" | "third" | "sibling" | "spacing";
}

export interface SpacingGuide {
  axis: "x" | "y";
  gapPx: number;
  segments: Array<{
    fromPx: number;
    toPx: number;
    crossPx: number;
  }>;
}

export interface SnapComputationResult {
  left: number;
  top: number;
  snappedX: boolean;
  snappedY: boolean;
  guides: AlignmentGuide[];
  spacingGuides: SpacingGuide[];
  nextState: SnapSessionState;
}

export const ZERO_INSETS: VisibleInsets = { left: 0, top: 0, right: 0, bottom: 0 };

function toVisibleEdges(box: SnapTargetBox) {
  const vLeft = box.left + box.insets.left;
  const vTop = box.top + box.insets.top;
  const vRight = box.left + box.width - box.insets.right;
  const vBottom = box.top + box.height - box.insets.bottom;
  return {
    left: vLeft,
    right: vRight,
    centerX: (vLeft + vRight) / 2,
    width: Math.max(1, vRight - vLeft),
    top: vTop,
    bottom: vBottom,
    centerY: (vTop + vBottom) / 2,
    height: Math.max(1, vBottom - vTop),
  };
}

interface AxisCandidate {
  /** Required outer `left` or `top` of dragged widget so visible box aligns cleanly. */
  snappedOuterOrigin: number;
  /** Target line in CSS pixels along the snapped axis. */
  guidePos: number;
  /** Extent along the cross axis for guide line rendering. */
  guideStart: number;
  guideEnd: number;
  dist: number;
  priority: number;
  anchor: AxisSnapLock["anchor"];
  kind: AlignmentGuide["kind"];
  spacingGuide?: SpacingGuide;
}

function solveAxis({
  rawOuter,
  outerSize,
  startInset,
  endInset,
  stageLen,
  stageCrossLen,
  axis,
  siblings,
  dragCrossStart,
  dragCrossEnd,
  previousLock,
}: {
  rawOuter: number;
  outerSize: number;
  startInset: number;
  endInset: number;
  stageLen: number;
  stageCrossLen: number;
  axis: "x" | "y";
  siblings: ReturnType<typeof toVisibleEdges>[];
  dragCrossStart: number;
  dragCrossEnd: number;
  previousLock: AxisSnapLock | null;
}): {
  outerOrigin: number;
  lock: AxisSnapLock | null;
  guide: AlignmentGuide | null;
  spacing: SpacingGuide | null;
} {
  const visStart = rawOuter + startInset;
  const visEnd = rawOuter + outerSize - endInset;
  const visSize = Math.max(1, visEnd - visStart);
  const visCenter = (visStart + visEnd) / 2;

  // Hysteresis: if already snapped on this axis and still within SNAP_EXIT_PX, hold target steady
  if (previousLock) {
    const currentPos =
      previousLock.anchor === "start"
        ? visStart
        : previousLock.anchor === "end"
        ? visEnd
        : visCenter;
    const dist = Math.abs(currentPos - previousLock.targetCoord);
    if (dist <= SNAP_EXIT_PX) {
      const snappedOuterOrigin =
        previousLock.anchor === "start"
          ? previousLock.targetCoord - startInset
          : previousLock.anchor === "end"
          ? previousLock.targetCoord - outerSize + endInset
          : previousLock.targetCoord - visSize / 2 - startInset;
      return {
        outerOrigin: snappedOuterOrigin,
        lock: previousLock,
        guide: {
          axis,
          positionPx: previousLock.guideLine,
          startPx: 0,
          endPx: stageCrossLen,
          kind: previousLock.kind,
        },
        spacing: previousLock.spacingGuide ?? null,
      };
    }
  }

  const candidates: AxisCandidate[] = [];
  const push = (
    anchor: AxisSnapLock["anchor"],
    dragCoord: number,
    targetCoord: number,
    priority: number,
    kind: AlignmentGuide["kind"],
    guideStart = 0,
    guideEnd = stageCrossLen,
    spacingGuide?: SpacingGuide
  ) => {
    const dist = Math.abs(dragCoord - targetCoord);
    if (dist > SNAP_ENTER_PX) return;
    const snappedOuterOrigin =
      anchor === "start"
        ? targetCoord - startInset
        : anchor === "end"
        ? targetCoord - outerSize + endInset
        : targetCoord - visSize / 2 - startInset;
    candidates.push({
      snappedOuterOrigin,
      guidePos: targetCoord,
      guideStart,
      guideEnd,
      dist,
      priority,
      anchor,
      kind,
      spacingGuide,
    });
  };

  // 1. Canvas Center & Edges & Safe Margins & Subtle Thirds
  const half = stageLen / 2;
  push("center", visCenter, half, 1, "canvas-center", 0, stageCrossLen);

  // Canvas outer edges & 16px safe margins (and bottom 76px dock margin on Y)
  push("start", visStart, 0, 2, "canvas-edge", 0, stageCrossLen);
  push("end", visEnd, stageLen, 2, "canvas-edge", 0, stageCrossLen);
  push("start", visStart, 16, 4, "canvas-edge", 0, stageCrossLen);
  const farSafeMargin = axis === "y" ? stageLen - 76 : stageLen - 16;
  push("end", visEnd, farSafeMargin, 4, "canvas-edge", 0, stageCrossLen);

  // One-third & two-thirds canvas lines (center anchor only, lower priority so center & siblings win)
  push("center", visCenter, stageLen / 3, 5, "third", 0, stageCrossLen);
  push("center", visCenter, (2 * stageLen) / 3, 5, "third", 0, stageCrossLen);

  // 2. Sibling edge & center alignment
  for (const sib of siblings) {
    const sibStart = axis === "x" ? sib.left : sib.top;
    const sibCenter = axis === "x" ? sib.centerX : sib.centerY;
    const sibEnd = axis === "x" ? sib.right : sib.bottom;
    const sibCrossStart = axis === "x" ? sib.top : sib.left;
    const sibCrossEnd = axis === "x" ? sib.bottom : sib.right;

    const spanStart = Math.max(0, Math.min(dragCrossStart, sibCrossStart) - 12);
    const spanEnd = Math.min(stageCrossLen, Math.max(dragCrossEnd, sibCrossEnd) + 12);

    push("center", visCenter, sibCenter, 2, "sibling", spanStart, spanEnd);
    push("start", visStart, sibStart, 3, "sibling", spanStart, spanEnd);
    push("end", visEnd, sibEnd, 3, "sibling", spanStart, spanEnd);
    push("start", visStart, sibEnd, 3, "sibling", spanStart, spanEnd);
    push("end", visEnd, sibStart, 3, "sibling", spanStart, spanEnd);
  }

  // 3. Equal spacing between two nearby siblings (or matching an existing pair's gap)
  if (siblings.length >= 2) {
    const sorted = [...siblings].sort((a, b) =>
      axis === "x" ? a.left - b.left : a.top - b.top
    );
    for (let i = 0; i < sorted.length; i += 1) {
      for (let j = i + 1; j < sorted.length; j += 1) {
        const a = sorted[i]!;
        const b = sorted[j]!;
        const aEnd = axis === "x" ? a.right : a.bottom;
        const aStart = axis === "x" ? a.left : a.top;
        const bStart = axis === "x" ? b.left : b.top;
        const bEnd = axis === "x" ? b.right : b.bottom;

        // Require some cross-axis proximity so distant corners don't cause phantom gap snaps
        const aCrossMid = axis === "x" ? a.centerY : a.centerX;
        const bCrossMid = axis === "x" ? b.centerY : b.centerX;
        const dragCrossMid = (dragCrossStart + dragCrossEnd) / 2;
        if (Math.abs(aCrossMid - dragCrossMid) > 360 || Math.abs(bCrossMid - dragCrossMid) > 360) {
          continue;
        }

        const crossMid = Math.round((aCrossMid + dragCrossMid + bCrossMid) / 3);

        // Case A: Dragged widget sits between A and B -> equidistant center!
        const innerSpan = bStart - aEnd;
        if (innerSpan > visSize + 8) {
          const equalGap = (innerSpan - visSize) / 2;
          const targetCenter = aEnd + equalGap + visSize / 2;
          push(
            "spacing",
            visCenter,
            targetCenter,
            3,
            "spacing",
            Math.max(0, Math.min(aCrossMid, bCrossMid, dragCrossStart) - 8),
            Math.min(stageCrossLen, Math.max(aCrossMid, bCrossMid, dragCrossEnd) + 8),
            {
              axis,
              gapPx: Math.round(equalGap),
              segments: [
                { fromPx: aEnd, toPx: aEnd + equalGap, crossPx: crossMid },
                { fromPx: bStart - equalGap, toPx: bStart, crossPx: crossMid },
              ],
            }
          );
        }

        // Case B: Dragged widget sits immediately right/below B matching A->B gap
        const abGap = bStart - aEnd;
        if (abGap >= 8 && abGap <= 260) {
          const targetRightOfBStart = bEnd + abGap;
          push(
            "start",
            visStart,
            targetRightOfBStart,
            4,
            "spacing",
            Math.max(0, dragCrossStart - 8),
            Math.min(stageCrossLen, dragCrossEnd + 8),
            {
              axis,
              gapPx: Math.round(abGap),
              segments: [
                { fromPx: aEnd, toPx: bStart, crossPx: crossMid },
                { fromPx: bEnd, toPx: bEnd + abGap, crossPx: crossMid },
              ],
            }
          );

          // Case C: Dragged widget sits immediately left/above A matching A->B gap
          const targetLeftOfAEnd = aStart - abGap;
          push(
            "end",
            visEnd,
            targetLeftOfAEnd,
            4,
            "spacing",
            Math.max(0, dragCrossStart - 8),
            Math.min(stageCrossLen, dragCrossEnd + 8),
            {
              axis,
              gapPx: Math.round(abGap),
              segments: [
                { fromPx: aStart - abGap, toPx: aStart, crossPx: crossMid },
                { fromPx: aEnd, toPx: bStart, crossPx: crossMid },
              ],
            }
          );
        }
      }
    }
  }

  if (candidates.length === 0) {
    return { outerOrigin: rawOuter, lock: null, guide: null, spacing: null };
  }

  candidates.sort((c1, c2) => {
    const score1 = c1.dist + c1.priority * 0.4;
    const score2 = c2.dist + c2.priority * 0.4;
    return score1 - score2;
  });

  const best = candidates[0]!;
  const targetCoord =
    best.anchor === "start"
      ? best.snappedOuterOrigin + startInset
      : best.anchor === "end"
      ? best.snappedOuterOrigin + outerSize - endInset
      : best.snappedOuterOrigin + startInset + visSize / 2;

  const lock: AxisSnapLock = {
    anchor: best.anchor,
    targetCoord,
    guideLine: best.guidePos,
    kind: best.kind,
    spacingGuide: best.spacingGuide,
  };

  return {
    outerOrigin: best.snappedOuterOrigin,
    lock,
    guide: {
      axis,
      positionPx: best.guidePos,
      startPx: best.guideStart,
      endPx: best.guideEnd,
      kind: best.kind,
    },
    spacing: best.spacingGuide ?? null,
  };
}

/**
 * Compute independent X and Y smart snaps for a dragged widget against the canvas
 * and sibling widgets using actual visible boundaries and hysteresis.
 */
export function computeSmartSnap({
  draggedBox,
  rawLeft,
  rawTop,
  siblings,
  stage,
  enabled,
  bypassSnap,
  sessionState,
}: {
  draggedBox: SnapTargetBox;
  rawLeft: number;
  rawTop: number;
  siblings: SnapTargetBox[];
  stage: StageDimensions;
  enabled: boolean;
  bypassSnap: boolean;
  sessionState: SnapSessionState;
}): SnapComputationResult {
  if (!enabled || bypassSnap) {
    return {
      left: rawLeft,
      top: rawTop,
      snappedX: false,
      snappedY: false,
      guides: [],
      spacingGuides: [],
      nextState: { lockX: null, lockY: null },
    };
  }

  const sibVisible = siblings.map(toVisibleEdges);
  const dragVisTop = rawTop + draggedBox.insets.top;
  const dragVisBottom = rawTop + draggedBox.height - draggedBox.insets.bottom;

  const xRes = solveAxis({
    rawOuter: rawLeft,
    outerSize: draggedBox.width,
    startInset: draggedBox.insets.left,
    endInset: draggedBox.insets.right,
    stageLen: stage.width,
    stageCrossLen: stage.height,
    axis: "x",
    siblings: sibVisible,
    dragCrossStart: dragVisTop,
    dragCrossEnd: dragVisBottom,
    previousLock: sessionState.lockX,
  });

  const dragVisLeft = xRes.outerOrigin + draggedBox.insets.left;
  const dragVisRight = xRes.outerOrigin + draggedBox.width - draggedBox.insets.right;

  const yRes = solveAxis({
    rawOuter: rawTop,
    outerSize: draggedBox.height,
    startInset: draggedBox.insets.top,
    endInset: draggedBox.insets.bottom,
    stageLen: stage.height,
    stageCrossLen: stage.width,
    axis: "y",
    siblings: sibVisible,
    dragCrossStart: dragVisLeft,
    dragCrossEnd: dragVisRight,
    previousLock: sessionState.lockY,
  });

  const guides: AlignmentGuide[] = [];
  if (xRes.guide) guides.push(xRes.guide);
  if (yRes.guide) guides.push(yRes.guide);

  const spacingGuides: SpacingGuide[] = [];
  if (xRes.spacing) spacingGuides.push(xRes.spacing);
  if (yRes.spacing) spacingGuides.push(yRes.spacing);

  return {
    left: xRes.outerOrigin,
    top: yRes.outerOrigin,
    snappedX: Boolean(xRes.lock),
    snappedY: Boolean(yRes.lock),
    guides,
    spacingGuides,
    nextState: {
      lockX: xRes.lock,
      lockY: yRes.lock,
    },
  };
}
