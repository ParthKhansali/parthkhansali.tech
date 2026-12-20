"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  CompanionScene,
  studioAsset,
  type OnekoSpriteKey,
  type PetSpritePose,
} from "@/components/studio/companions/CompanionScene";
import {
  createInitialNeeds,
  decayPetNeeds,
  pickCompanionExpression,
  pickFriendlyActivity,
  pickMutualEmojiExchange,
  selectBestUtilityGoal,
  SPECIES_PROFILES,
  WORLD_EVENT_CYCLE,
  WORLD_PROPS,
  type LineMoment,
  type PetNeeds,
  type PetStatusSummary,
  type SimGoalType,
  type SimStoryEntry,
  type StudioWorldEventType,
  type WorldPropId,
} from "@/lib/studio/companionSimEngine";
import type {
  CompanionId,
  CompanionState,
  HydrationShiftEvent,
  HydrationVitality,
} from "@/types/studio";

interface RoamingCompanionsProps {
  activeCompanions: CompanionId[];
  companionState: CompanionState;
  customCompanionUrl: string | null;
  followCursor: boolean;
  showBiomes: boolean;
  allowWidgetNudging: boolean;
  dialogueOpacity?: number;
  tossSignal: number;
  easterEggSignal?: number;
  hydrationSignal?: number;
  hydrationShift?: HydrationShiftEvent | null;
  hydrationVitality?: HydrationVitality;
  hydrationEvolutionStage?: 1 | 2 | 3;
  dropPropRequest?: { id: number; prop: WorldPropId } | null;
  onNudgeWidget?: (widgetId: string, dxPct: number, dyPct: number) => void;
  onUnlockEasterEgg?: (title: string, message: string) => void;
  onEcosystemUpdate?: (stories: SimStoryEntry[], statuses: PetStatusSummary[]) => void;
  disabled?: boolean;
}

type BubbleSide = "left" | "right" | "top";

interface PetUiSnapshot {
  id: CompanionId;
  pose: PetSpritePose;
  facing: "left" | "right";
  onekoKey: OnekoSpriteKey;
  emote: string | null;
  quip: string | null;
  bubbleSide: BubbleSide;
  bubbleIsText: boolean;
  bubbleLiftPx: number;
  carryingProp: WorldPropId | null;
  stationProp: WorldPropId | null;
  underProp: WorldPropId | null;
}

interface BiomeNook {
  owner: CompanionId;
  title: string;
  x: number;
  y: number;
  backdrop: [WorldPropId];
  stash: WorldPropId[];
}

interface LooseWorldProp {
  id: number;
  prop: WorldPropId;
  x: number;
  y: number;
  spawnedAt: number;
}

interface WorldEventSeat {
  x: number;
  y: number;
  facingCenter: "left" | "right";
  pillow: "pillow_amber" | "pillow_rose" | "pillow_blue";
}

interface ActiveWorldEvent {
  id: number;
  type: StudioWorldEventType;
  title: string;
  centerProp?: WorldPropId;
  glowColor?: string;
  x: number;
  y: number;
  startedAt: number;
  endsAt: number;
  seats: WorldEventSeat[];
}

interface ActiveSimGoal {
  type: SimGoalType;
  step: number;
  stepStartedAt: number;
  stepTimerUntil: number;
  targetWidgetId?: string;
  perchWidgetId?: string;
  targetBiomeOwner?: CompanionId;
  targetPetId?: CompanionId;
  targetPropUid?: number;
  targetEventId?: number;
  holdingEventSnack?: boolean;
  nudgeSide?: "left" | "right";
  climbEdge?: "left" | "right";
  climbTargetY?: number;
  landTargetY?: number;
}

type PetMoveMode =
  | "sim"
  | "wait"
  | "chase_ball"
  | "hold_ball"
  | "chase_treat"
  | "interrupt_chase"
  | "flee_thief"
  | "tag_flee"
  | "follow_cursor"
  | "sleep";

interface PetPhysics {
  id: CompanionId;
  x: number;
  y: number;
  mode: PetMoveMode;
  pose: PetSpritePose;
  facing: "left" | "right";
  onekoKey: OnekoSpriteKey;
  targetX: number;
  targetY: number;
  waitUntil: number;
  holdBallUntil: number;
  emote: string | null;
  emoteUntil: number;
  quip: string | null;
  quipUntil: number;
  bubbleSide: BubbleSide;
  bubbleIsText: boolean;
  bubbleLiftPx: number;
  pendingQuip: {
    text: string;
    isText: boolean;
    side: BubbleSide;
    liftPx: number;
    showAt: number;
    hideAt: number;
  } | null;
  chatCooldownUntil: number;
  soloBubbleCooldownUntil: number;
  tagCooldownUntil: number;
  tagWaypointUntil: number;
  swayOffset: number;
  idleFrames: number;
  stuckFrames: number;
  lastFrameX: number;
  lastFrameY: number;
  progressCheckAt: number;
  progressAnchorX: number;
  progressAnchorY: number;
  cursorSettled: boolean;
  hasBootstrappedGoal: boolean;
  zoomBoostUntil: number;
  petClicks: number;
  lastPetAt: number;
  partnerId: CompanionId | null;
  carryingProp: WorldPropId | null;
  stationProp: WorldPropId | null;
  underProp: WorldPropId | null;
  needs: PetNeeds;
  goal: ActiveSimGoal | null;
  activityText: string;
  index: number;
}

interface ToyBallPhysics {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  restFloorY: number;
  color: string;
  isDragging: boolean;
  heldByPet: CompanionId | null;
  heldUntil: number;
  fetchCooldownUntil: number;
  expiresAt: number;
}

function createToyBall(
  id: number,
  x: number,
  y: number,
  vx: number,
  vy: number,
  restFloorY: number,
  color: string,
  now: number
): ToyBallPhysics {
  return {
    id,
    x,
    y,
    vx,
    vy,
    restFloorY,
    color,
    isDragging: false,
    heldByPet: null,
    heldUntil: 0,
    fetchCooldownUntil: now + 350,
    expiresAt: now + 65_000,
  };
}

interface DroppedTreat {
  id: number;
  x: number;
  y: number;
  prop: WorldPropId;
  expiresAt: number;
}

interface ObstacleBox {
  id: string;
  kind: string;
  locked: boolean;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const PET_SIZE = 52;
const PET_MIN_SEPARATION = 64;
const TOP_SAFE_Y = 76;
const FLOOR_MARGIN = 76;
const KONAMI_SEQUENCE = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];

const BALL_GRADIENTS = [
  "radial-gradient(circle at 32% 28%, #fde047 0%, #ea580c 85%)",
  "radial-gradient(circle at 32% 28%, #93c5fd 0%, #2563eb 85%)",
  "radial-gradient(circle at 32% 28%, #fda4af 0%, #e11d48 85%)",
];

const FLOOR_SNACK_PROPS: WorldPropId[] = ["bamboo", "carrot", "bread", "treat", "wheat", "petals"];
const PICNIC_FOOD_PROPS: ReadonlyArray<WorldPropId> = ["bread", "carrot", "treat", "bamboo"];
const PILLOW_IDS: ReadonlyArray<"pillow_amber" | "pillow_rose" | "pillow_blue"> = [
  "pillow_amber",
  "pillow_rose",
  "pillow_blue",
];
const EVENT_SEAT_ANGLES = [-2.55, -0.55, 0.45, 2.55, -1.55, 1.55];
const PICNIC_BLANKET_SEATS: ReadonlyArray<{ ox: number; oy: number }> = [
  { ox: -48, oy: 34 },
  { ox: 48, oy: 34 },
  { ox: -46, oy: -28 },
  { ox: 46, oy: -28 },
  { ox: -72, oy: 4 },
  { ox: 72, oy: 4 },
];

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function formatClockStamp(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function computeOnekoDirection(dx: number, dy: number): OnekoSpriteKey {
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return "idle";
  const horiz = dx >= 0 ? "E" : "W";
  if (Math.abs(dy) > Math.abs(dx) * 1.15) {
    return dy < 0 ? (`N${horiz}` as OnekoSpriteKey) : (`S${horiz}` as OnekoSpriteKey);
  }
  return horiz;
}

function onekoKeyForPose(pose: PetSpritePose): OnekoSpriteKey {
  if (pose === "sleep") return "sleeping";
  if (pose === "swipe" || pose === "dance" || pose === "with_ball" || pose === "scratch") {
    return "scratchSelf";
  }
  if (pose === "think") return "tired";
  if (pose === "dangle") return "alert";
  return "idle";
}

function collectObstacles(): ObstacleBox[] {
  if (typeof document === "undefined") return [];
  const nodes = document.querySelectorAll<HTMLElement>('[data-pet-perch="true"]');
  const boxes: ObstacleBox[] = [];
  nodes.forEach((node) => {
    const r = node.getBoundingClientRect();
    if (r.width >= 60 && r.height >= 36) {
      let left = r.left;
      let right = r.right;
      let top = r.top;
      let bottom = r.bottom;
      // Tighten Main Timer bounds to its visible children so open sky above/below stays passable
      if (node.dataset.widgetKind === "timer") {
        const inner = node.querySelectorAll<HTMLElement>(
          "svg, .studio-digit, nav, button, input, p, h1, h2"
        );
        let tL = r.right;
        let tR = r.left;
        let tT = r.bottom;
        let tB = r.top;
        let found = false;
        inner.forEach((child) => {
          const cr = child.getBoundingClientRect();
          if (cr.width > 4 && cr.height > 4) {
            found = true;
            if (cr.left < tL) tL = cr.left;
            if (cr.right > tR) tR = cr.right;
            if (cr.top < tT) tT = cr.top;
            if (cr.bottom > tB) tB = cr.bottom;
          }
        });
        if (found && tR - tL >= 60 && tB - tT >= 36) {
          left = tL;
          right = tR;
          top = tT;
          bottom = tB;
        }
      }
      boxes.push({
        id: node.dataset.widgetId ?? "",
        kind: node.dataset.widgetKind ?? "widget",
        locked: node.dataset.widgetLocked === "true",
        left,
        right,
        top,
        bottom,
      });
    }
  });
  return boxes;
}

function obstacleExclusionBounds(box: ObstacleBox) {
  const pad = box.kind === "timer" ? 12 : 8;
  const bottomPad = box.kind === "timer" ? 32 : 24;
  return {
    minX: box.left - pad - PET_SIZE,
    maxX: box.right + pad,
    minY: box.top - pad - PET_SIZE,
    maxY: box.bottom + bottomPad,
  };
}

function pointInsideBox(
  x: number,
  y: number,
  box: ObstacleBox,
  pad = 8,
  bottomPad = pad
): boolean {
  const petRight = x + PET_SIZE;
  const petBottom = y + PET_SIZE;
  return (
    petRight > box.left - pad &&
    x < box.right + pad &&
    petBottom > box.top - pad &&
    y < box.bottom + bottomPad
  );
}

function pointInsideAnyObstacle(
  x: number,
  y: number,
  obstacles: ObstacleBox[],
  perchWidgetId?: string
): boolean {
  for (const box of obstacles) {
    if (perchWidgetId && box.id === perchWidgetId) continue;
    const pad = box.kind === "timer" ? 12 : 8;
    const bottomPad = box.kind === "timer" ? 32 : 24;
    if (pointInsideBox(x, y, box, pad, bottomPad)) return true;
  }
  return false;
}

/** Liang-Barsky slab intersection test between movement segment and obstacle exclusion box. */
function segmentIntersectsRect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  let t0 = 0;
  let t1 = 1;
  const checks: Array<[number, number]> = [
    [-dx, ax - minX],
    [dx, maxX - ax],
    [-dy, ay - minY],
    [dy, maxY - ay],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-6) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

/**
 * Resolves a tangent corner waypoint around any obstacle crossing the direct line of travel,
 * eliminating upper-middle obstacle pinning while walking.
 */
function findCornerDetour(
  px: number,
  py: number,
  tx: number,
  ty: number,
  obstacles: ObstacleBox[],
  vw: number,
  floorY: number,
  perchWidgetId?: string
): { x: number; y: number } {
  let blocking: ObstacleBox | null = null;
  let bestDist = Number.POSITIVE_INFINITY;

  for (const box of obstacles) {
    if (perchWidgetId && box.id === perchWidgetId) continue;
    const ex = obstacleExclusionBounds(box);
    if (segmentIntersectsRect(px, py, tx, ty, ex.minX, ex.minY, ex.maxX, ex.maxY)) {
      const cx = (box.left + box.right - PET_SIZE) * 0.5;
      const cy = (box.top + box.bottom - PET_SIZE) * 0.5;
      const d = Math.hypot(cx - px, cy - py);
      if (d < bestDist) {
        bestDist = d;
        blocking = box;
      }
    }
  }

  if (!blocking) return { x: tx, y: ty };

  const ex = obstacleExclusionBounds(blocking);
  // Perimeter corners: TL, TR, BR, BL
  const rawCorners = [
    { x: ex.minX - 10, y: ex.minY - 10 },
    { x: ex.maxX + 10, y: ex.minY - 10 },
    { x: ex.maxX + 10, y: Math.min(floorY, ex.maxY + 10) },
    { x: ex.minX - 10, y: Math.min(floorY, ex.maxY + 10) },
  ];
  const valid = rawCorners.filter(
    (c) =>
      c.x >= 12 &&
      c.x <= vw - PET_SIZE - 12 &&
      c.y >= TOP_SAFE_Y &&
      c.y <= floorY &&
      !pointInsideAnyObstacle(c.x, c.y, obstacles, perchWidgetId)
  );

  if (valid.length === 0) return { x: tx, y: ty };

  // Build tiny visibility graph [P, ...validCorners, T] so corners never ping-pong
  const nodes = [{ x: px, y: py }, ...valid, { x: tx, y: ty }];
  const n = nodes.length;
  const targetIdx = n - 1;
  const inMinX = ex.minX + 1;
  const inMinY = ex.minY + 1;
  const inMaxX = ex.maxX - 1;
  const inMaxY = ex.maxY - 1;

  const visible = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    !segmentIntersectsRect(a.x, a.y, b.x, b.y, inMinX, inMinY, inMaxX, inMaxY);

  const dist = new Array<number>(n).fill(Number.POSITIVE_INFINITY);
  const prev = new Array<number>(n).fill(-1);
  const visited = new Array<boolean>(n).fill(false);
  dist[0] = 0;

  for (let iter = 0; iter < n; iter += 1) {
    let u = -1;
    let bestD = Number.POSITIVE_INFINITY;
    for (let i = 0; i < n; i += 1) {
      if (!visited[i] && dist[i]! < bestD) {
        bestD = dist[i]!;
        u = i;
      }
    }
    if (u === -1 || u === targetIdx) break;
    visited[u] = true;

    const a = nodes[u]!;
    for (let v = 1; v < n; v += 1) {
      if (visited[v] || u === v) continue;
      const b = nodes[v]!;
      if (!visible(a, b)) continue;
      const w = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist[u]! + w < dist[v]!) {
        dist[v] = dist[u]! + w;
        prev[v] = u;
      }
    }
  }

  if (prev[targetIdx] !== -1) {
    let hop = targetIdx;
    while (prev[hop] !== 0 && prev[hop] !== -1) {
      hop = prev[hop]!;
    }
    if (hop > 0 && hop < targetIdx) {
      return nodes[hop]!;
    }
  }

  let best = valid[0]!;
  let minCost = Number.POSITIVE_INFINITY;
  for (const c of valid) {
    if (!visible({ x: px, y: py }, c)) continue;
    const cost = Math.hypot(c.x - px, c.y - py) + Math.hypot(tx - c.x, ty - c.y);
    if (cost < minCost) {
      minCost = cost;
      best = c;
    }
  }
  return best;
}

/** Keeps pets across the 2D viewport while cleanly respecting widget/timer hitboxes. */
function clampToSafe2D(
  nx: number,
  ny: number,
  px: number,
  py: number,
  obstacles: ObstacleBox[],
  vw: number,
  floorY: number,
  maxFloorY = floorY,
  perchWidgetId?: string
): { x: number; y: number } {
  let x = Math.max(10, Math.min(vw - PET_SIZE - 10, nx));
  let y = Math.max(TOP_SAFE_Y, Math.min(maxFloorY, ny));

  for (let pass = 0; pass < 2; pass += 1) {
    for (const box of obstacles) {
      if (perchWidgetId && box.id === perchWidgetId) {
        const sittingOnRoof =
          x + PET_SIZE > box.left + 4 &&
          x < box.right - 4 &&
          Math.abs(y + PET_SIZE - box.top) <= 10;
        if (sittingOnRoof) continue;
      }

      const pad = box.kind === "timer" ? 12 : 8;
      const bottomPad = box.kind === "timer" ? 32 : 24;
      if (!pointInsideBox(x, y, box, pad, bottomPad)) continue;

      const pushLeft = box.left - pad - PET_SIZE;
      const pushRight = box.right + pad;
      const pushTop = box.top - pad - PET_SIZE;
      const pushBottom = Math.min(maxFloorY, box.bottom + bottomPad);

      const candidates: Array<{ cx: number; cy: number; cost: number }> = [
        { cx: pushLeft, cy: y, cost: Math.abs(px - pushLeft) },
        { cx: pushRight, cy: y, cost: Math.abs(px - pushRight) },
      ];
      if (box.bottom + bottomPad <= maxFloorY) {
        candidates.push({ cx: x, cy: pushBottom, cost: Math.abs(py - pushBottom) });
      }
      if (box.kind !== "timer" && pushTop >= TOP_SAFE_Y) {
        candidates.push({ cx: x, cy: pushTop, cost: Math.abs(py - pushTop) });
      }

      candidates.sort((a, b) => a.cost - b.cost);
      const chosen = candidates.find(
        (c) =>
          c.cx >= 10 &&
          c.cx <= vw - PET_SIZE - 10 &&
          c.cy >= TOP_SAFE_Y &&
          c.cy <= maxFloorY
      );
      if (chosen) {
        x = chosen.cx;
        y = chosen.cy;
      } else {
        x = pushLeft >= 10 ? pushLeft : Math.min(vw - PET_SIZE - 10, pushRight);
        y = pushTop >= TOP_SAFE_Y && box.kind !== "timer" ? pushTop : maxFloorY;
      }
    }
  }

  return { x, y };
}

function resolveCompanionSeparation(
  pets: PetPhysics[],
  obstacles: ObstacleBox[],
  vw: number,
  floorY: number
) {
  if (pets.length < 2) return;
  const maxFloorY = floorY + 6;
  for (let pass = 0; pass < 3; pass += 1) {
    for (let i = 0; i < pets.length; i += 1) {
      for (let j = i + 1; j < pets.length; j += 1) {
        const a = pets[i]!;
        const b = pets[j]!;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);
        if (dist >= PET_MIN_SEPARATION) continue;

        if (dist < 1) {
          dx = a.index < b.index ? 1 : -1;
          dy = a.index < b.index ? 0.5 : -0.5;
          dist = Math.hypot(dx, dy);
        }

        const overlap = (PET_MIN_SEPARATION - dist) * 0.54;
        const pushX = (dx / dist) * overlap;
        const pushY = (dy / dist) * overlap;

        const clampedA = clampToSafe2D(
          a.x - pushX,
          a.y - pushY,
          a.x,
          a.y,
          obstacles,
          vw,
          floorY,
          maxFloorY,
          a.goal?.perchWidgetId
        );
        a.x = clampedA.x;
        a.y = clampedA.y;

        const clampedB = clampToSafe2D(
          b.x + pushX,
          b.y + pushY,
          b.x,
          b.y,
          obstacles,
          vw,
          floorY,
          maxFloorY,
          b.goal?.perchWidgetId
        );
        b.x = clampedB.x;
        b.y = clampedB.y;
      }
    }
  }
}

function layoutHomeBiomes(
  pets: CompanionId[],
  existing: Map<CompanionId, BiomeNook>,
  obstacles: ObstacleBox[],
  vw: number,
  vh: number,
  floorY: number
): Map<CompanionId, BiomeNook> {
  const next = new Map<CompanionId, BiomeNook>();
  const isCompact = vw < 640;

  pets.forEach((id) => {
    const profile = SPECIES_PROFILES[id];
    const hz = profile.homeZone;
    const rawX = Math.round(hz.xFrac * (vw - PET_SIZE - 40) + 20);
    const rawY = isCompact
      ? Math.round(TOP_SAFE_Y + (floorY - TOP_SAFE_Y) * Math.min(0.95, Math.max(0.25, hz.yFrac)))
      : Math.round(TOP_SAFE_Y + (floorY - TOP_SAFE_Y) * hz.yFrac);
    const safe = clampToSafe2D(rawX, rawY, rawX, rawY, obstacles, vw, floorY, floorY);
    const prev = existing.get(id);
    next.set(id, {
      owner: id,
      title: profile.biomeTitle,
      x: Math.round(safe.x),
      y: Math.round(safe.y),
      backdrop: profile.backdropProps,
      stash: prev ? [...prev.stash] : [...profile.initialStash],
    });
  });
  return next;
}

function findOpenEventClearing(
  obstacles: ObstacleBox[],
  vw: number,
  vh: number,
  floorY: number,
  cycleIndex: number
): { x: number; y: number } {
  const candidates = [
    { x: Math.round(vw * 0.84), y: Math.round(floorY - 46) },
    { x: Math.round(vw * 0.14), y: Math.round(floorY - 46) },
    { x: Math.round(vw * 0.85), y: Math.round(vh * 0.6) },
    { x: Math.round(vw * 0.14), y: Math.round(vh * 0.6) },
    { x: Math.round(vw * 0.84), y: Math.round(TOP_SAFE_Y + 135) },
    { x: Math.round(vw * 0.15), y: Math.round(TOP_SAFE_Y + 255) },
  ];

  let best = candidates[cycleIndex % candidates.length]!;
  let bestScore = Number.NEGATIVE_INFINITY;

  candidates.forEach((cand, idx) => {
    const cx = Math.max(122, Math.min(vw - 122, cand.x));
    const cy = Math.max(TOP_SAFE_Y + 75, Math.min(floorY - 14, cand.y));
    let minGap = 9999;

    for (const box of obstacles) {
      const dx = cx < box.left ? box.left - cx : cx > box.right ? cx - box.right : 0;
      const dy = cy < box.top ? box.top - cy : cy > box.bottom ? cy - box.bottom : 0;
      const gap = Math.hypot(dx, dy);
      if (gap < minGap) minGap = gap;
    }

    const clearingPenalty = minGap < 115 ? (115 - minGap) * 4 : 0;
    const cycleBonus = idx === cycleIndex % candidates.length ? 42 : 0;
    const score = minGap + cycleBonus - clearingPenalty;
    if (score > bestScore) {
      bestScore = score;
      best = { x: cx, y: cy };
    }
  });

  return best;
}

function buildEventSeats(
  centerX: number,
  centerY: number,
  eventType: StudioWorldEventType,
  obstacles: ObstacleBox[],
  vw: number,
  floorY: number
): WorldEventSeat[] {
  if (eventType === "picnic_circle") {
    return PICNIC_BLANKET_SEATS.map((slot, idx) => {
      const rawX = centerX + slot.ox - PET_SIZE / 2;
      const rawY = centerY + slot.oy - PET_SIZE + 8;
      const clamped = clampToSafe2D(
        rawX,
        rawY,
        centerX - PET_SIZE / 2,
        centerY - PET_SIZE / 2,
        obstacles,
        vw,
        floorY,
        floorY + 4
      );
      return {
        x: clamped.x,
        y: clamped.y,
        facingCenter: slot.ox <= 0 ? "right" : "left",
        pillow: PILLOW_IDS[idx % PILLOW_IDS.length]!,
      };
    });
  }

  return EVENT_SEAT_ANGLES.map((angle, idx) => {
    const rx = idx % 2 === 0 ? 84 : 96;
    const ry = idx % 2 === 0 ? 44 : 52;
    const rawX = centerX + Math.cos(angle) * rx - PET_SIZE / 2;
    const rawY = centerY + Math.sin(angle) * ry - PET_SIZE / 2 + 6;
    const clamped = clampToSafe2D(
      rawX,
      rawY,
      centerX - PET_SIZE / 2,
      centerY - PET_SIZE / 2,
      obstacles,
      vw,
      floorY,
      floorY + 4
    );
    return {
      x: clamped.x,
      y: clamped.y,
      facingCenter: clamped.x + PET_SIZE / 2 <= centerX ? "right" : "left",
      pillow: PILLOW_IDS[idx % PILLOW_IDS.length]!,
    };
  });
}

function chooseOppositeBubblePlacement(
  speaker: PetPhysics,
  partner: PetPhysics | undefined,
  vw: number
): { side: BubbleSide; liftPx: number } {
  if (!partner) {
    if (speaker.x < 96) return { side: "right", liftPx: 0 };
    if (speaker.x > vw - 148) return { side: "left", liftPx: 0 };
    return { side: "top", liftPx: 0 };
  }

  const preferred: BubbleSide = partner.x >= speaker.x ? "left" : "right";
  if (preferred === "left" && speaker.x < 105) {
    return { side: "top", liftPx: speaker.y < 130 ? 0 : 14 };
  }
  if (preferred === "right" && speaker.x > vw - 155) {
    return { side: "top", liftPx: speaker.y < 130 ? 0 : 14 };
  }

  const closeY = Math.abs(speaker.y - partner.y) < 34 && Math.abs(speaker.x - partner.x) < 120;
  return { side: preferred, liftPx: closeY && speaker.index % 2 === 1 ? 14 : 0 };
}

function pick2DEvasiveWaypoint(
  runner: PetPhysics,
  chaser: PetPhysics,
  obstacles: ObstacleBox[],
  vw: number,
  floorY: number
): { x: number; y: number } {
  const awayAngle = Math.atan2(runner.y - chaser.y, runner.x - chaser.x) + randomBetween(-0.95, 0.95);
  const hopDist = randomBetween(180, 340);
  let tx = runner.x + Math.cos(awayAngle) * hopDist;
  let ty = runner.y + Math.sin(awayAngle) * hopDist;

  if (tx < 36 || tx > vw - PET_SIZE - 36) {
    tx = runner.x < vw * 0.5 ? vw * randomBetween(0.62, 0.88) : vw * randomBetween(0.1, 0.36);
  }
  if (ty < TOP_SAFE_Y + 12 || ty > floorY - 10) {
    ty =
      runner.y < (TOP_SAFE_Y + floorY) * 0.5
        ? randomBetween((TOP_SAFE_Y + floorY) * 0.55, floorY - 12)
        : randomBetween(TOP_SAFE_Y + 18, (TOP_SAFE_Y + floorY) * 0.45);
  }

  return clampToSafe2D(tx, ty, runner.x, runner.y, obstacles, vw, floorY, floorY);
}

function clearTransientProps(pet: PetPhysics) {
  if (pet.goal?.holdingEventSnack) {
    pet.carryingProp = null;
  }
  pet.stationProp = null;
  pet.underProp = null;
  pet.stuckFrames = 0;
}

export function RoamingCompanions({
  activeCompanions,
  companionState,
  customCompanionUrl,
  followCursor,
  showBiomes,
  allowWidgetNudging,
  dialogueOpacity = 0.62,
  tossSignal,
  easterEggSignal = 0,
  dropPropRequest = null,
  onNudgeWidget,
  onUnlockEasterEgg,
  onEcosystemUpdate,
  hydrationSignal = 0,
  hydrationShift = null,
  hydrationVitality = "hydrated",
  hydrationEvolutionStage = 1,
  disabled = false,
}: RoamingCompanionsProps) {
  const uniquePets = useMemo(
    () => Array.from(new Set(activeCompanions)).slice(0, 6),
    [activeCompanions]
  );

  const [snapshots, setSnapshots] = useState<Record<string, PetUiSnapshot>>({});
  const [renderedBiomes, setRenderedBiomes] = useState<BiomeNook[]>([]);
  const [renderedProps, setRenderedProps] = useState<LooseWorldProp[]>([]);
  const [renderedBalls, setRenderedBalls] = useState<ToyBallPhysics[]>([]);
  const [renderedTreats, setRenderedTreats] = useState<DroppedTreat[]>([]);
  const [renderedEvent, setRenderedEvent] = useState<ActiveWorldEvent | null>(null);

  const reducedMotionRef = useRef(false);
  const petElsRef = useRef<Map<CompanionId, HTMLButtonElement>>(new Map());
  const ballElsRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const physicsRef = useRef<Map<CompanionId, PetPhysics>>(new Map());
  const biomesRef = useRef<Map<CompanionId, BiomeNook>>(new Map());
  const propsRef = useRef<LooseWorldProp[]>([]);
  const ballsRef = useRef<ToyBallPhysics[]>([]);
  const treatsRef = useRef<DroppedTreat[]>([]);
  const storiesRef = useRef<SimStoryEntry[]>([]);
  const obstaclesRef = useRef<ObstacleBox[]>([]);
  const activeEventRef = useRef<ActiveWorldEvent | null>(null);
  const nextEventAtRef = useRef<number>(0);
  const eventCycleIdxRef = useRef<number>(0);
  const lastGlobalTextAtRef = useRef<number>(-120_000);
  const prevCompanionStateRef = useRef<CompanionState>(companionState);
  const cursorRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 320,
    y: 320,
    active: false,
  });
  const lastCursorTrackRef = useRef<{ x: number; y: number }>({ x: -999, y: -999 });
  const draggingBallRef = useRef<{
    id: number;
    offsetX: number;
    offsetY: number;
    lastX: number;
    lastY: number;
    lastAt: number;
    throwVx: number;
    throwVy: number;
  } | null>(null);
  const nextEntityIdRef = useRef(1);
  const partyUntilRef = useRef(0);
  const konamiPosRef = useRef(0);

  const lastTossSignalRef = useRef(tossSignal);
  const latestTossSignalRef = useRef(tossSignal);
  const lastEggSignalRef = useRef(easterEggSignal);
  const latestEggSignalRef = useRef(easterEggSignal);
  const lastHydrationSignalRef = useRef(hydrationSignal);
  const latestHydrationSignalRef = useRef(hydrationSignal);
  const lastHydrationShiftIdRef = useRef<number>(hydrationShift?.id ?? 0);
  const latestHydrationShiftRef = useRef<HydrationShiftEvent | null>(hydrationShift);
  const lastDropPropIdRef = useRef<number>(0);
  const latestDropPropRef = useRef(dropPropRequest);

  useEffect(() => {
    latestHydrationShiftRef.current = hydrationShift;
  }, [hydrationShift]);

  useEffect(() => {
    latestTossSignalRef.current = tossSignal;
  }, [tossSignal]);

  useEffect(() => {
    latestEggSignalRef.current = easterEggSignal;
  }, [easterEggSignal]);

  useEffect(() => {
    latestHydrationSignalRef.current = hydrationSignal;
  }, [hydrationSignal]);

  useEffect(() => {
    latestDropPropRef.current = dropPropRequest;
  }, [dropPropRequest]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;
    const handler = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    const onPointerUpdate = (e: PointerEvent) => {
      const now = performance.now();
      cursorRef.current = { x: e.clientX, y: e.clientY, active: true };

      const drag = draggingBallRef.current;
      if (!drag) return;
      const ball = ballsRef.current.find((b) => b.id === drag.id);
      if (!ball) {
        draggingBallRef.current = null;
        return;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const maxBallY = Math.max(160, vh - FLOOR_MARGIN - 20);
      const dtRatio = Math.max(0.4, (now - drag.lastAt) / 16.667);
      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.throwVx = drag.throwVx * 0.45 + (dx / dtRatio) * 0.55;
      drag.throwVy = drag.throwVy * 0.45 + (dy / dtRatio) * 0.55;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.lastAt = now;

      ball.x = Math.max(10, Math.min(vw - 32, e.clientX - drag.offsetX));
      ball.y = Math.max(TOP_SAFE_Y, Math.min(maxBallY, e.clientY - drag.offsetY));
      ball.vx = 0;
      ball.vy = 0;
      ball.expiresAt = now + 65_000;

      const ballEl = ballElsRef.current.get(ball.id);
      if (ballEl) {
        ballEl.style.transform = `translate3d(${ball.x.toFixed(1)}px, ${ball.y.toFixed(1)}px, 0)`;
        ballEl.dataset.ballX = String(Math.round(ball.x));
        ballEl.dataset.ballY = String(Math.round(ball.y));
        ballEl.dataset.ballDragging = "true";
      }
    };

    const onPointerRelease = () => {
      const drag = draggingBallRef.current;
      if (!drag) return;
      draggingBallRef.current = null;

      const ball = ballsRef.current.find((b) => b.id === drag.id);
      if (!ball) return;

      const now = performance.now();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const floorY = Math.max(180, vh - PET_SIZE - FLOOR_MARGIN);
      const maxBallY = Math.max(160, vh - FLOOR_MARGIN - 20);
      const idleMs = now - drag.lastAt;
      const throwSpeed = idleMs > 95 ? 0 : Math.hypot(drag.throwVx, drag.throwVy);

      ball.isDragging = false;
      ball.fetchCooldownUntil = now + 220;
      ball.expiresAt = now + 65_000;

      if (throwSpeed > 2.8) {
        ball.restFloorY = maxBallY;
        ball.vx = Math.max(-13, Math.min(13, drag.throwVx));
        ball.vy = Math.max(-13, Math.min(9, drag.throwVy));
      } else {
        // Gentle drop anywhere: keep ball right where dropped (avoiding obstacle interiors)
        const safePt = clampToSafe2D(
          ball.x - 10,
          ball.y - 10,
          ball.x - 10,
          ball.y - 10,
          obstaclesRef.current,
          vw,
          floorY,
          maxBallY
        );
        ball.x = Math.max(10, Math.min(vw - 32, safePt.x + 10));
        ball.y = Math.max(TOP_SAFE_Y, Math.min(maxBallY, safePt.y + 10));
        ball.restFloorY = Math.max(TOP_SAFE_Y + 14, Math.min(maxBallY, ball.y + 3));
        ball.vx = idleMs > 95 ? 0 : drag.throwVx * 0.25;
        ball.vy = idleMs > 95 ? 0 : -1.4;
      }

      const ballEl = ballElsRef.current.get(ball.id);
      if (ballEl) {
        ballEl.style.transform = `translate3d(${ball.x.toFixed(1)}px, ${ball.y.toFixed(1)}px, 0)`;
        ballEl.dataset.ballX = String(Math.round(ball.x));
        ballEl.dataset.ballY = String(Math.round(ball.y));
        ballEl.dataset.ballDragging = "false";
      }
    };

    window.addEventListener("pointermove", onPointerUpdate, { passive: true });
    window.addEventListener("pointerdown", onPointerUpdate, { passive: true });
    window.addEventListener("pointerup", onPointerRelease);
    window.addEventListener("pointercancel", onPointerRelease);
    return () => {
      window.removeEventListener("pointermove", onPointerUpdate);
      window.removeEventListener("pointerdown", onPointerUpdate);
      window.removeEventListener("pointerup", onPointerRelease);
      window.removeEventListener("pointercancel", onPointerRelease);
    };
  }, []);

  const pushStory = useCallback((actor: CompanionId, text: string) => {
    const entry: SimStoryEntry = {
      id: nextEntityIdRef.current++,
      timeStr: formatClockStamp(),
      actor,
      text,
    };
    storiesRef.current = [entry, ...storiesRef.current].slice(0, 16);
  }, []);

  // Initialize / reconcile species territories cleanly when active lineup updates
  useEffect(() => {
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" ? window.innerHeight : 760;
    const floorY = Math.max(180, vh - PET_SIZE - FLOOR_MARGIN);
    obstaclesRef.current = collectObstacles();
    biomesRef.current = layoutHomeBiomes(
      uniquePets,
      biomesRef.current,
      obstaclesRef.current,
      vw,
      vh,
      floorY
    );

    const nextMap = new Map<CompanionId, PetPhysics>();
    uniquePets.forEach((id, idx) => {
      const existing = physicsRef.current.get(id);
      if (existing) {
        existing.index = idx;
        nextMap.set(id, existing);
      } else {
        const home = biomesRef.current.get(id);
        const startX = home?.x ?? Math.round((vw * (idx + 1)) / (uniquePets.length + 1));
        const startY = home?.y ?? floorY;
        const prof = SPECIES_PROFILES[id];
        nextMap.set(id, {
          id,
          x: startX,
          y: startY,
          mode: "sim",
          pose: "sit",
          facing: startX > vw * 0.5 ? "left" : "right",
          onekoKey: "idle",
          targetX: startX,
          targetY: startY,
          waitUntil: 0,
          holdBallUntil: 0,
          emote: null,
          emoteUntil: 0,
          quip: null,
          quipUntil: 0,
          bubbleSide: startX > vw * 0.5 ? "left" : "right",
          bubbleIsText: false,
          bubbleLiftPx: 0,
          pendingQuip: null,
          chatCooldownUntil: performance.now() + 2500 + idx * 1400,
          soloBubbleCooldownUntil: performance.now() + 3500 + idx * 1700,
          tagCooldownUntil: performance.now() + 1800 + idx * 900,
          tagWaypointUntil: 0,
          swayOffset: Math.random() * Math.PI * 2,
          idleFrames: 0,
          stuckFrames: 0,
          lastFrameX: startX,
          lastFrameY: startY,
          progressCheckAt: performance.now(),
          progressAnchorX: startX,
          progressAnchorY: startY,
          cursorSettled: false,
          hasBootstrappedGoal: false,
          zoomBoostUntil: 0,
          petClicks: 0,
          lastPetAt: 0,
          partnerId: null,
          carryingProp: null,
          stationProp:
            prof.role === "office_coder" ||
            prof.role === "book_scholar" ||
            prof.role === "daydream_scholar"
              ? prof.homeZone.stationProp ?? null
              : null,
          underProp: null,
          needs: createInitialNeeds(id),
          goal: null,
          activityText:
            prof.role === "office_coder"
              ? pickFriendlyActivity(id, "working")
              : prof.role === "book_scholar" || prof.role === "daydream_scholar"
              ? pickFriendlyActivity(id, "reading")
              : pickFriendlyActivity(id, "napping"),
          index: idx,
        });
      }
    });
    physicsRef.current = nextMap;
    if (nextEventAtRef.current === 0) {
      nextEventAtRef.current = performance.now() + 1800;
    }
  }, [uniquePets]);

  // Konami Code Easter Egg -> Multi-Ball Pet Party
  useEffect(() => {
    if (disabled || uniquePets.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;
      const expected = KONAMI_SEQUENCE[konamiPosRef.current];
      const keyNorm = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (keyNorm === expected) {
        konamiPosRef.current += 1;
        if (konamiPosRef.current >= KONAMI_SEQUENCE.length) {
          konamiPosRef.current = 0;
          const now = performance.now();
          partyUntilRef.current = now + 7000;
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const floorY = Math.max(180, vh - PET_SIZE - FLOOR_MARGIN);
          const ballFloorY = Math.max(160, vh - FLOOR_MARGIN - 20);
          const spawned: ToyBallPhysics[] = BALL_GRADIENTS.map((color, i) =>
            createToyBall(
              nextEntityIdRef.current++,
              Math.max(60, Math.min(vw - 60, vw * (0.2 + i * 0.28))),
              Math.max(120, floorY - 120),
              (i % 2 === 0 ? 1 : -1) * (2.8 + i * 0.6),
              -3.2 - i,
              ballFloorY,
              color,
              now
            )
          );
          ballsRef.current = [...ballsRef.current, ...spawned].slice(-4);
          setRenderedBalls([...ballsRef.current]);
          const lead = uniquePets[0] ?? "dog";
          pushStory(lead, "Secret code triggered an unexpected toy party.");
          physicsRef.current.forEach((pet) => {
            pet.zoomBoostUntil = now + 7000;
            clearTransientProps(pet);
            pet.emote = "★";
            pet.emoteUntil = now + 4000;
            pet.mode = "chase_ball";
          });
          onUnlockEasterEgg?.(
            "Pet Party Unlocked",
            "Konami code unlocked golden stars and studio balls."
          );
        }
      } else {
        konamiPosRef.current = keyNorm === KONAMI_SEQUENCE[0] ? 1 : 0;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disabled, uniquePets, onUnlockEasterEgg, pushStory]);

  // Double-click empty canvas to drop a treat anywhere in 2D space
  useEffect(() => {
    if (disabled || uniquePets.length === 0) return;
    const onDblClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        !target ||
        target.closest(
          "button, input, textarea, select, dialog, [data-pet-perch='true'], .studio-pill-bar, [data-biome-nook]"
        )
      ) {
        return;
      }
      const now = performance.now();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const floorY = Math.max(180, vh - PET_SIZE - FLOOR_MARGIN);
      const dropPos = clampToSafe2D(
        e.clientX - 12,
        e.clientY - 12,
        e.clientX,
        e.clientY,
        obstaclesRef.current,
        vw,
        floorY
      );
      const treat: DroppedTreat = {
        id: nextEntityIdRef.current++,
        x: dropPos.x + 12,
        y: dropPos.y + 24,
        prop: FLOOR_SNACK_PROPS[Math.floor(Math.random() * FLOOR_SNACK_PROPS.length)] ?? "treat",
        expiresAt: now + 11000,
      };
      treatsRef.current = [...treatsRef.current, treat].slice(-4);
      setRenderedTreats([...treatsRef.current]);
      physicsRef.current.forEach((pet) => {
        if (pet.mode !== "sleep" && pet.mode !== "tag_flee") {
          clearTransientProps(pet);
          pet.mode = "chase_treat";
          pet.emote = "!";
          pet.emoteUntil = now + 1200;
        }
      });
    };
    window.addEventListener("dblclick", onDblClick);
    return () => window.removeEventListener("dblclick", onDblClick);
  }, [disabled, uniquePets.length]);

  const handlePetInteract = useCallback((id: CompanionId, isDoubleClick = false) => {
    const pet = physicsRef.current.get(id);
    if (!pet) return;
    const now = performance.now();
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const fastChain = now - pet.lastPetAt < 1800;
    pet.petClicks = fastChain ? pet.petClicks + 1 : 1;
    pet.lastPetAt = now;
    pet.needs.social = Math.max(0, pet.needs.social - 28);
    clearTransientProps(pet);

    if (pet.petClicks >= 5) {
      pet.petClicks = 0;
      const exp = pickCompanionExpression(id, "milestone", now, lastGlobalTextAtRef.current, true);
      if (exp.isTextLine) lastGlobalTextAtRef.current = now;
      const placement = chooseOppositeBubblePlacement(pet, undefined, vw);
      pet.quip = exp.text;
      pet.bubbleSide = placement.side;
      pet.bubbleIsText = exp.isTextLine;
      pet.bubbleLiftPx = placement.liftPx;
      pet.quipUntil = now + 3200;
      pet.zoomBoostUntil = now + 4500;
    } else {
      pet.emote = "♥";
      pet.emoteUntil = now + 1600;
    }

    pet.pose = isDoubleClick
      ? id === "totoro" || id === "miku"
        ? "jump"
        : "dance"
      : id === "totoro"
      ? (["swipe", "climb", "wallgrab", "dance"] as PetSpritePose[])[pet.petClicks % 4]!
      : id === "miku"
      ? (["dance", "think", "swipe", "jump"] as PetSpritePose[])[pet.petClicks % 4]!
      : "swipe";
    pet.onekoKey = isDoubleClick ? "alert" : "scratchSelf";
    pet.waitUntil = now + (isDoubleClick ? 2100 : 1600);
    pet.mode = "wait";

    setSnapshots((prev) => ({
      ...prev,
      [id]: {
        id,
        pose: pet.pose,
        facing: pet.facing,
        onekoKey: pet.onekoKey,
        emote: pet.emote,
        quip: pet.quip,
        bubbleSide: pet.bubbleSide,
        bubbleIsText: pet.bubbleIsText,
        bubbleLiftPx: pet.bubbleLiftPx,
        carryingProp: pet.carryingProp,
        stationProp: pet.stationProp,
        underProp: pet.underProp,
      },
    }));
  }, []);

  const handleBallPointerDown = useCallback(
    (ballId: number, e: ReactPointerEvent<HTMLDivElement>) => {
      e.stopPropagation();
      e.preventDefault();
      const now = performance.now();
      cursorRef.current = { x: e.clientX, y: e.clientY, active: true };
      const ball = ballsRef.current.find((b) => b.id === ballId);
      if (!ball) return;

      ball.isDragging = true;
      ball.heldByPet = null;
      ball.heldUntil = 0;
      ball.vx = 0;
      ball.vy = 0;
      ball.expiresAt = now + 65_000;

      draggingBallRef.current = {
        id: ballId,
        offsetX: e.clientX - ball.x,
        offsetY: e.clientY - ball.y,
        lastX: e.clientX,
        lastY: e.clientY,
        lastAt: now,
        throwVx: 0,
        throwVy: 0,
      };

      physicsRef.current.forEach((pet) => {
        if (pet.mode === "hold_ball") {
          pet.holdBallUntil = 0;
        }
        pet.goal = null;
        clearTransientProps(pet);
        pet.mode = "chase_ball";
        pet.waitUntil = 0;
        pet.emote = "!";
        pet.emoteUntil = now + 1100;
      });
    },
    []
  );

  // Main 2D Simulation Loop: Obstacle-Detour Steering + Timed World Events + Multi-Pose Choreography
  useEffect(() => {
    if (disabled || uniquePets.length === 0) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastObsScan = 0;
    let lastUiSync = 0;
    let lastEcoBroadcast = 0;
    let initialBroadcastDone = false;
    let wasHidden = false;

    const showSoloExpression = (
      pet: PetPhysics,
      moment: LineMoment,
      nowMs: number,
      vw: number,
      allowRareText = true,
      durationMs = 2600
    ) => {
      if (nowMs < pet.soloBubbleCooldownUntil && moment !== "milestone") return;
      const exp = pickCompanionExpression(
        pet.id,
        moment,
        nowMs,
        lastGlobalTextAtRef.current,
        allowRareText
      );
      if (exp.isTextLine) lastGlobalTextAtRef.current = nowMs;
      const placement = chooseOppositeBubblePlacement(pet, undefined, vw);
      pet.quip = exp.text;
      pet.bubbleSide = placement.side;
      pet.bubbleIsText = exp.isTextLine;
      pet.bubbleLiftPx = placement.liftPx;
      pet.quipUntil = nowMs + durationMs;
      pet.pendingQuip = null;
      pet.soloBubbleCooldownUntil = nowMs + randomBetween(6500, 13000);
    };

    const startMutualExchange = (
      speaker: PetPhysics,
      listener: PetPhysics,
      nowMs: number,
      vw: number,
      context: "greet" | "gift" | "caught" | "tagStart" | "tagCaught"
    ) => {
      if (physicsRef.current.size < 2) return;
      const exchange = pickMutualEmojiExchange(
        speaker.id,
        listener.id,
        context,
        nowMs,
        lastGlobalTextAtRef.current
      );
      if (exchange.usedRareText) lastGlobalTextAtRef.current = nowMs;

      speaker.facing = listener.x >= speaker.x ? "right" : "left";
      listener.facing = speaker.x >= listener.x ? "right" : "left";
      speaker.pose = "sit";
      speaker.onekoKey = "idle";
      listener.pose = "sit";
      listener.onekoKey = "idle";

      const spPlace = chooseOppositeBubblePlacement(speaker, listener, vw);
      const liPlace = chooseOppositeBubblePlacement(listener, speaker, vw);

      speaker.quip = exchange.opening;
      speaker.bubbleSide = spPlace.side;
      speaker.bubbleIsText = exchange.usedRareText;
      speaker.bubbleLiftPx = spPlace.liftPx;
      speaker.quipUntil = nowMs + 2700;
      speaker.pendingQuip = null;
      speaker.chatCooldownUntil = nowMs + 14000;

      listener.chatCooldownUntil = nowMs + 14000;
      listener.pendingQuip = {
        text: exchange.reply,
        isText: false,
        side: liPlace.side,
        liftPx: liPlace.liftPx,
        showAt: nowMs + 650,
        hideAt: nowMs + 3200,
      };
    };

    const steerWithMeander = (
      pet: PetPhysics,
      now: number,
      dt: number,
      speedMult: number,
      meanderAmp: number,
      vw: number,
      floorY: number,
      sprint = false
    ): { dist: number; blocked: boolean } => {
      const totalDx = pet.targetX - pet.x;
      const totalDy = pet.targetY - pet.y;
      const dist = Math.hypot(totalDx, totalDy);
      if (dist <= 10) {
        pet.stuckFrames = 0;
        return { dist, blocked: false };
      }

      const waypoint = findCornerDetour(
        pet.x,
        pet.y,
        pet.targetX,
        pet.targetY,
        obstaclesRef.current,
        vw,
        floorY,
        pet.goal?.perchWidgetId
      );
      const dx = waypoint.x - pet.x;
      const dy = waypoint.y - pet.y;
      const stepDist = Math.hypot(dx, dy);
      if (stepDist < 1) {
        pet.stuckFrames += dt;
        return { dist, blocked: pet.stuckFrames >= 15 };
      }

      const ux = dx / stepDist;
      const uy = dy / stepDist;
      const px = -uy;
      const py = ux;
      const taper = Math.min(1, stepDist / 70);
      const sway = Math.sin(now * 0.0038 + pet.swayOffset) * meanderAmp * taper;
      const stepLen = speedMult * (sprint ? 1.55 : 1) * dt;

      const prevX = pet.x;
      const prevY = pet.y;
      const nextPos = clampToSafe2D(
        pet.x + ux * stepLen + px * sway * dt,
        pet.y + uy * stepLen + py * sway * dt,
        prevX,
        prevY,
        obstaclesRef.current,
        vw,
        floorY,
        floorY + 4,
        pet.goal?.perchWidgetId
      );
      pet.x = nextPos.x;
      pet.y = nextPos.y;

      const moved = Math.hypot(pet.x - prevX, pet.y - prevY);
      pet.stuckFrames = moved < 0.35 * dt ? pet.stuckFrames + dt : 0;
      pet.pose = sprint ? "run" : speedMult > 1.72 ? "walk_fast" : "walk";
      pet.facing = dx >= 0 ? "right" : "left";
      pet.onekoKey = computeOnekoDirection(dx, dy);
      return { dist, blocked: pet.stuckFrames >= 15 };
    };

    const spawnWorldEvent = (now: number, vw: number, vh: number, floorY: number) => {
      const cfg = WORLD_EVENT_CYCLE[eventCycleIdxRef.current % WORLD_EVENT_CYCLE.length]!;
      eventCycleIdxRef.current += 1;
      const center = findOpenEventClearing(
        obstaclesRef.current,
        vw,
        vh,
        floorY,
        eventCycleIdxRef.current - 1
      );
      const seats = buildEventSeats(
        center.x,
        center.y,
        cfg.type,
        obstaclesRef.current,
        vw,
        floorY
      );
      const duration = randomBetween(cfg.durationMinMs, cfg.durationMaxMs);
      const created: ActiveWorldEvent = {
        id: nextEntityIdRef.current++,
        type: cfg.type,
        title: cfg.title,
        centerProp: cfg.centerProp,
        glowColor: cfg.glowColor,
        x: center.x,
        y: center.y,
        startedAt: now,
        endsAt: now + duration,
        seats,
      };
      activeEventRef.current = created;
      setRenderedEvent(created);
      const lead = uniquePets[0] ?? "panda";
      pushStory(lead, `${cfg.title} started in the studio!`);

      // Invite casual wanderers (and half of nappers) to gather cleanly around the new event
      physicsRef.current.forEach((pet) => {
        if (
          pet.mode === "sim" &&
          (!pet.goal ||
            pet.goal.type === "meander_patrol" ||
            pet.goal.type === "groom_self" ||
            (pet.goal.type === "long_sleep_dwell" && pet.goal.step === 1 && pet.id !== "panda"))
        ) {
          pet.goal = null;
          clearTransientProps(pet);
        }
      });
    };

    const assignGoal = (
      pet: PetPhysics,
      now: number,
      vw: number,
      vh: number,
      floorY: number
    ) => {
      const prof = SPECIES_PROFILES[pet.id];
      const ownBiome = biomesRef.current.get(pet.id);
      const looseProps = propsRef.current;
      const obstacles = obstaclesRef.current;
      const firstBoot = !pet.hasBootstrappedGoal;
      pet.hasBootstrappedGoal = true;
      clearTransientProps(pet);

      const walkBudgetMs = (tx: number, ty: number) => {
        const d = Math.hypot(tx - pet.x, ty - pet.y);
        return Math.max(13000, Math.min(28000, Math.round((d / Math.max(1.1, prof.speed)) * 24 + 4800)));
      };

      const nudgeTargets = allowWidgetNudging
        ? obstacles.filter((b) => {
            if (b.kind === "timer" || b.locked || b.top >= floorY - 30 || b.bottom <= 40) {
              return false;
            }
            // Never shove an edge-parked widget further off-screen.
            const standRight =
              b.left <= 48 ? false : b.right >= vw - 48 ? true : b.left < vw * 0.5;
            const testX = standRight
              ? b.right + 12
              : b.left - PET_SIZE - 12;
            if (testX < 12 || testX > vw - PET_SIZE - 12) return false;
            const testY = Math.min(floorY, Math.max(TOP_SAFE_Y + 8, b.bottom - PET_SIZE + 4));
            return !pointInsideAnyObstacle(testX, testY, obstacles);
          })
        : [];

      const perchTargets = obstacles.filter((b) => {
        if (b.kind === "timer" || b.top < TOP_SAFE_Y + 38 || b.right - b.left < 96) {
          return false;
        }
        const midX = (b.left + b.right - PET_SIZE) * 0.5;
        const roofY = b.top - PET_SIZE + 2;
        return !pointInsideAnyObstacle(midX, roofY, obstacles, b.id);
      });

      const tagCandidates = Array.from(physicsRef.current.values()).filter(
        (other) =>
          other.id !== pet.id &&
          other.mode === "sim" &&
          now > other.tagCooldownUntil &&
          other.goal?.type !== "play_tag"
      );

      const raidable = Array.from(biomesRef.current.values()).filter(
        (b) => b.owner !== pet.id && b.stash.length > 0
      );

      const hungryOthers = Array.from(physicsRef.current.values()).filter(
        (other) => other.id !== pet.id && other.needs.hunger > 44
      );

      const currentEvent = activeEventRef.current;
      const hasLiveEvent = Boolean(currentEvent && now < currentEvent.endsAt);

      const picked: SimGoalType =
        firstBoot && pet.id === "panda"
          ? "long_sleep_dwell"
          : selectBestUtilityGoal({
              id: pet.id,
              needs: pet.needs,
              isBreakPhase: companionState === "break",
              hasActiveWorldEvent: hasLiveEvent,
              ownBiomeCount: ownBiome?.stash.length ?? 0,
              hasLooseWorldProp: looseProps.length > 0 && !pet.carryingProp,
              hasUnlockedNudgeWidget: nudgeTargets.length > 0 && !pet.carryingProp,
              hasPerchableWidget: perchTargets.length > 0,
              hasTagPartner: tagCandidates.length > 0 && now > pet.tagCooldownUntil,
              hasRaidableNeighbor:
                raidable.length > 0 && !pet.carryingProp && pet.needs.mischief > 36,
              hasGiftRecipient:
                hungryOthers.length > 0 && (ownBiome?.stash.length ?? 0) > 1 && !pet.carryingProp,
            });

      if (picked === "join_world_event" && currentEvent && now < currentEvent.endsAt) {
        const seat = currentEvent.seats[pet.index % currentEvent.seats.length]!;
        pet.goal = {
          type: "join_world_event",
          step: 0,
          stepStartedAt: now,
          stepTimerUntil: now + walkBudgetMs(seat.x, seat.y),
          targetEventId: currentEvent.id,
        };
        pet.targetX = seat.x;
        pet.targetY = seat.y;
        const momentKey: LineMoment =
          currentEvent.type === "bonfire_gathering"
            ? "bonfire"
            : currentEvent.type === "pillow_slumber"
            ? "napping"
            : currentEvent.type === "music_dance_party"
            ? "music"
            : "picnic";
        pet.activityText = pickFriendlyActivity(pet.id, momentKey);
        pet.mode = "sim";
        return;
      }

      if (picked === "work_at_office") {
        const home = ownBiome ?? { x: vw * 0.16, y: vh * 0.56 };
        pet.goal = {
          type: "work_at_office",
          step: 0,
          stepStartedAt: now,
          stepTimerUntil: now + walkBudgetMs(home.x, home.y),
        };
        pet.targetX = home.x;
        pet.targetY = home.y;
        pet.activityText = pickFriendlyActivity(pet.id, "working");
        pet.mode = "sim";
        return;
      }

      if (picked === "read_book_study") {
        const home = ownBiome ?? { x: vw * 0.82, y: vh * 0.3 };
        pet.goal = {
          type: "read_book_study",
          step: 0,
          stepStartedAt: now,
          stepTimerUntil: now + walkBudgetMs(home.x, home.y),
        };
        pet.targetX = home.x;
        pet.targetY = home.y;
        pet.activityText = pickFriendlyActivity(pet.id, "reading");
        pet.mode = "sim";
        return;
      }

      if (picked === "perch_widget_roof" && perchTargets.length > 0) {
        const roof = perchTargets[Math.floor(Math.random() * perchTargets.length)]!;
        const roofX = Math.max(
          roof.left + 8,
          Math.min(
            roof.right - PET_SIZE - 8,
            roof.left + randomBetween(0.18, 0.72) * (roof.right - roof.left)
          )
        );
        const roofY = Math.max(TOP_SAFE_Y, roof.top - PET_SIZE + 2);
        pet.goal = {
          type: "perch_widget_roof",
          step: 0,
          stepStartedAt: now,
          stepTimerUntil: now + walkBudgetMs(roofX, roofY),
          perchWidgetId: roof.id,
          targetWidgetId: roof.id,
        };
        pet.targetX = roofX;
        pet.targetY = roofY;
        pet.activityText = pickFriendlyActivity(pet.id, "perching", roof.kind);
        pet.mode = "sim";
        return;
      }

      if (picked === "climb_edge_lookout") {
        const edge: "left" | "right" = pet.x < vw * 0.5 ? "left" : "right";
        const edgeX = edge === "left" ? 14 : vw - PET_SIZE - 14;
        const baseY = clampToSafe2D(
          edgeX,
          vh * randomBetween(0.58, 0.78),
          pet.x,
          pet.y,
          obstacles,
          vw,
          floorY,
          floorY
        );
        const climbTargetY = Math.max(TOP_SAFE_Y + 24, baseY.y - randomBetween(110, 175));
        pet.goal = {
          type: "climb_edge_lookout",
          step: 0,
          stepStartedAt: now,
          stepTimerUntil: now + walkBudgetMs(baseY.x, baseY.y),
          climbEdge: edge,
          climbTargetY,
          landTargetY: baseY.y,
        };
        pet.targetX = baseY.x;
        pet.targetY = baseY.y;
        pet.activityText = pickFriendlyActivity(pet.id, "climbing");
        pet.mode = "sim";
        return;
      }

      if (picked === "play_tag" && tagCandidates.length > 0) {
        const partner = tagCandidates[Math.floor(Math.random() * tagCandidates.length)]!;
        pet.goal = {
          type: "play_tag",
          step: 0,
          stepStartedAt: now,
          stepTimerUntil: now + walkBudgetMs(partner.x, partner.y),
          targetPetId: partner.id,
        };
        pet.partnerId = partner.id;
        pet.targetX = partner.x;
        pet.targetY = partner.y;
        pet.activityText = pickFriendlyActivity(pet.id, "tagStart", SPECIES_PROFILES[partner.id].name);
        pet.mode = "sim";
        return;
      }

      if (picked === "gather_world_prop" && looseProps.length > 0) {
        const target = looseProps[Math.floor(Math.random() * looseProps.length)]!;
        const safePt = clampToSafe2D(
          target.x - PET_SIZE / 2,
          target.y - PET_SIZE + 8,
          pet.x,
          pet.y,
          obstacles,
          vw,
          floorY
        );
        pet.goal = {
          type: "gather_world_prop",
          step: 0,
          stepStartedAt: now,
          stepTimerUntil: now + walkBudgetMs(safePt.x, safePt.y),
          targetPropUid: target.id,
        };
        pet.targetX = safePt.x;
        pet.targetY = safePt.y;
        pet.activityText = `Walking over to pick up ${WORLD_PROPS[target.prop].label}`;
        pet.mode = "sim";
        return;
      }

      if (picked === "hunt_behind_widget" && nudgeTargets.length > 0) {
        const targetW = nudgeTargets[Math.floor(Math.random() * nudgeTargets.length)]!;
        const standRight =
          targetW.left <= 48 ? false : targetW.right >= vw - 48 ? true : targetW.left < vw * 0.5;
        const edgeX = standRight
          ? Math.min(vw - PET_SIZE - 12, targetW.right + 12)
          : Math.max(12, targetW.left - PET_SIZE - 12);
        const edgeY = Math.min(floorY, Math.max(TOP_SAFE_Y + 8, targetW.bottom - PET_SIZE + 4));
        const safePt = clampToSafe2D(edgeX, edgeY, pet.x, pet.y, obstacles, vw, floorY);
        pet.goal = {
          type: "hunt_behind_widget",
          step: 0,
          stepStartedAt: now,
          stepTimerUntil: now + walkBudgetMs(safePt.x, safePt.y),
          targetWidgetId: targetW.id,
          nudgeSide: standRight ? "right" : "left",
        };
        pet.targetX = safePt.x;
        pet.targetY = safePt.y;
        showSoloExpression(pet, "huntStart", now, vw, false);
        pet.activityText = pickFriendlyActivity(pet.id, "huntStart", targetW.kind);
        pet.mode = "sim";
        return;
      }

      if (picked === "raid_neighbor_biome" && raidable.length > 0) {
        const victim = raidable[Math.floor(Math.random() * raidable.length)]!;
        pet.goal = {
          type: "raid_neighbor_biome",
          step: 0,
          stepStartedAt: now,
          stepTimerUntil: now + walkBudgetMs(victim.x, victim.y),
          targetBiomeOwner: victim.owner,
        };
        pet.targetX = victim.x;
        pet.targetY = victim.y;
        pet.activityText = pickFriendlyActivity(pet.id, "raid", SPECIES_PROFILES[victim.owner].name);
        pet.mode = "sim";
        return;
      }

      if (picked === "gift_friend" && hungryOthers.length > 0 && ownBiome && ownBiome.stash.length > 0) {
        const gift = ownBiome.stash.pop()!;
        setRenderedBiomes(Array.from(biomesRef.current.values()));
        const recipient = hungryOthers[0]!;
        const standPt = clampToSafe2D(
          recipient.x + (pet.x < recipient.x ? -PET_MIN_SEPARATION : PET_MIN_SEPARATION),
          recipient.y,
          pet.x,
          pet.y,
          obstacles,
          vw,
          floorY
        );
        pet.carryingProp = gift;
        pet.goal = {
          type: "gift_friend",
          step: 0,
          stepStartedAt: now,
          stepTimerUntil: now + walkBudgetMs(standPt.x, standPt.y),
          targetPetId: recipient.id,
        };
        pet.targetX = standPt.x;
        pet.targetY = standPt.y;
        pet.activityText = pickFriendlyActivity(pet.id, "gift", SPECIES_PROFILES[recipient.id].name);
        pet.mode = "sim";
        return;
      }

      if (picked === "meander_patrol") {
        const roamPt = clampToSafe2D(
          vw * randomBetween(0.08, 0.9),
          randomBetween(TOP_SAFE_Y + 24, floorY - 8),
          pet.x,
          pet.y,
          obstacles,
          vw,
          floorY,
          floorY
        );
        pet.goal = {
          type: "meander_patrol",
          step: 0,
          stepStartedAt: now,
          stepTimerUntil: now + walkBudgetMs(roamPt.x, roamPt.y),
        };
        pet.targetX = roamPt.x;
        pet.targetY = roamPt.y;
        pet.activityText = pickFriendlyActivity(pet.id, "patrol");
        pet.mode = "sim";
        return;
      }

      if (picked === "groom_self") {
        pet.goal = {
          type: "groom_self",
          step: 0,
          stepStartedAt: now,
          stepTimerUntil: now + randomBetween(4500, 7500),
        };
        pet.targetX = pet.x;
        pet.targetY = pet.y;
        pet.activityText = pickFriendlyActivity(pet.id, "groom");
        pet.mode = "sim";
        return;
      }

      // Default: return home and settle onto a soft pillow with multi-stage resting poses
      const restDest = ownBiome ?? { x: pet.x, y: pet.y };
      pet.goal = {
        type: "long_sleep_dwell",
        step: 0,
        stepStartedAt: now,
        stepTimerUntil: now + walkBudgetMs(restDest.x, restDest.y),
      };
      pet.targetX = restDest.x;
      pet.targetY = restDest.y;
      pet.activityText = pickFriendlyActivity(pet.id, "napping");
      pet.mode = "sim";
    };

    const step = (now: number) => {
      if (document.hidden) {
        wasHidden = true;
        rafId = window.requestAnimationFrame(step);
        return;
      }
      if (wasHidden) {
        wasHidden = false;
        lastTime = now;
      }
      const isLitePerf = document.documentElement.dataset.perf === "lite";
      if (isLitePerf && now - lastTime < 46) {
        rafId = window.requestAnimationFrame(step);
        return;
      }
      const dtMs = Math.min(48, Math.max(8, now - lastTime));
      const dt = dtMs / 16.667;
      const dtSec = dtMs / 1000;
      lastTime = now;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const floorY = Math.max(180, vh - PET_SIZE - FLOOR_MARGIN);

      if (now - lastObsScan > 950) {
        obstaclesRef.current = collectObstacles();
        biomesRef.current = layoutHomeBiomes(
          uniquePets,
          biomesRef.current,
          obstaclesRef.current,
          vw,
          vh,
          floorY
        );
        setRenderedBiomes(Array.from(biomesRef.current.values()));
        lastObsScan = now;
      }

      // Timed shared event lifecycle (bonfire, pillow slumber, boombox dance, picnic blanket)
      if (activeEventRef.current && now >= activeEventRef.current.endsAt) {
        activeEventRef.current = null;
        setRenderedEvent(null);
        nextEventAtRef.current = now + randomBetween(5500, 8500);
        physicsRef.current.forEach((pet) => {
          if (pet.goal?.type === "join_world_event") {
            clearTransientProps(pet);
            pet.carryingProp = null;
            pet.goal = null;
          }
        });
      } else if (!activeEventRef.current && now >= nextEventAtRef.current && !reducedMotionRef.current) {
        spawnWorldEvent(now, vw, vh, floorY);
      }

      if (prevCompanionStateRef.current !== companionState) {
        const nextSt = companionState;
        prevCompanionStateRef.current = nextSt;
        const firstPet = physicsRef.current.get(uniquePets[0]!);
        if (firstPet && (nextSt === "celebrate" || nextSt === "break")) {
          showSoloExpression(firstPet, "milestone", now, vw, true, 3600);
        }
      }

      if (latestTossSignalRef.current !== lastTossSignalRef.current) {
        lastTossSignalRef.current = latestTossSignalRef.current;
        const timerBox = obstaclesRef.current.find((b) => b.kind === "timer");
        const spawnX =
          timerBox && timerBox.left > 140
            ? timerBox.left * 0.55
            : timerBox && vw - timerBox.right > 140
            ? timerBox.right + 70
            : Math.max(80, Math.min(vw - 80, vw * randomBetween(0.22, 0.78)));
        const ballFloorY = Math.max(160, vh - FLOOR_MARGIN - 20);
        const newBall = createToyBall(
          nextEntityIdRef.current++,
          spawnX,
          Math.max(TOP_SAFE_Y + 48, vh * 0.34),
          (Math.random() < 0.5 ? -1 : 1) * randomBetween(3.0, 4.8),
          -3.2,
          ballFloorY,
          BALL_GRADIENTS[Math.floor(Math.random() * BALL_GRADIENTS.length)] ?? BALL_GRADIENTS[0]!,
          now
        );
        ballsRef.current = [...ballsRef.current, newBall].slice(-4);
        setRenderedBalls([...ballsRef.current]);
        physicsRef.current.forEach((pet) => {
          pet.goal = null;
          clearTransientProps(pet);
          pet.mode = "chase_ball";
          pet.waitUntil = 0;
          pet.emote = "!";
          pet.emoteUntil = now + 1200;
        });
      }

      if (latestDropPropRef.current && latestDropPropRef.current.id !== lastDropPropIdRef.current) {
        lastDropPropIdRef.current = latestDropPropRef.current.id;
        const propId = latestDropPropRef.current.prop;
        const dropPt = clampToSafe2D(
          vw * randomBetween(0.24, 0.76),
          randomBetween(TOP_SAFE_Y + 60, floorY),
          vw * 0.5,
          floorY,
          obstaclesRef.current,
          vw,
          floorY
        );
        const created: LooseWorldProp = {
          id: nextEntityIdRef.current++,
          prop: propId,
          x: dropPt.x,
          y: dropPt.y + 22,
          spawnedAt: now,
        };
        propsRef.current = [...propsRef.current, created].slice(-6);
        setRenderedProps([...propsRef.current]);
        const lead = uniquePets[0] ?? "panda";
        pushStory(lead, `Fresh ${WORLD_PROPS[propId].label} appeared in the studio.`);
      }

      if (latestEggSignalRef.current !== lastEggSignalRef.current) {
        lastEggSignalRef.current = latestEggSignalRef.current;
        const newTreat: DroppedTreat = {
          id: nextEntityIdRef.current++,
          x: Math.max(90, Math.min(vw - 90, vw * 0.5)),
          y: floorY + 24,
          prop: "bread",
          expiresAt: now + 11000,
        };
        treatsRef.current = [...treatsRef.current, newTreat].slice(-4);
        setRenderedTreats([...treatsRef.current]);
        physicsRef.current.forEach((pet) => {
          pet.zoomBoostUntil = now + 5500;
          clearTransientProps(pet);
          pet.emote = "★";
          pet.emoteUntil = now + 2600;
          pet.mode = "chase_treat";
        });
      }

      if (latestHydrationSignalRef.current !== lastHydrationSignalRef.current) {
        lastHydrationSignalRef.current = latestHydrationSignalRef.current;
        const drinks = ["💧✨", "🥤💚", "🚰🌿", "😌💧"];
        let idx = 0;
        physicsRef.current.forEach((pet) => {
          pet.emote = "💧";
          pet.emoteUntil = now + 2400;
          if (!pet.quip && idx < 2) {
            const place = chooseOppositeBubblePlacement(pet, undefined, vw);
            pet.quip = drinks[idx % drinks.length]!;
            pet.bubbleSide = place.side;
            pet.bubbleIsText = false;
            pet.bubbleLiftPx = place.liftPx;
            pet.quipUntil = now + 2400;
          }
          idx += 1;
        });
        const lead = uniquePets[0] ?? "cat";
        pushStory(lead, "Logged a refreshing water sip at the desk.");
      }

      const activeShift = latestHydrationShiftRef.current;
      if (
        activeShift &&
        activeShift.id !== lastHydrationShiftIdRef.current &&
        activeShift.direction === "down"
      ) {
        lastHydrationShiftIdRef.current = activeShift.id;
        let idx = 0;
        physicsRef.current.forEach((pet) => {
          pet.emote = "💧";
          pet.emoteUntil = now + 2400;
          if (!pet.quip && idx < 2) {
            const place = chooseOppositeBubblePlacement(pet, undefined, vw);
            pet.quip = idx === 0 ? "🥀💧" : "🫧😟";
            pet.bubbleSide = place.side;
            pet.bubbleIsText = false;
            pet.bubbleLiftPx = place.liftPx;
            pet.quipUntil = now + 2400;
          }
          idx += 1;
        });
        const lead = uniquePets[0] ?? "cat";
        pushStory(lead, "Water level decreased; companions look thirsty.");
      }

      if (treatsRef.current.some((t) => now > t.expiresAt)) {
        treatsRef.current = treatsRef.current.filter((t) => now <= t.expiresAt);
        setRenderedTreats([...treatsRef.current]);
      }

      // Step bouncy / handheld / draggable toy balls
      let ballsDirty = false;
      const survivingBalls: ToyBallPhysics[] = [];
      const maxBallFloorY = Math.max(160, vh - FLOOR_MARGIN - 20);
      for (const ball of ballsRef.current) {
        if (!ball.isDragging && !ball.heldByPet && now > ball.expiresAt) {
          ballsDirty = true;
          continue;
        }

        if (ball.isDragging) {
          survivingBalls.push(ball);
          continue;
        }

        if (ball.heldByPet) {
          const holder = physicsRef.current.get(ball.heldByPet);
          if (!holder || holder.mode !== "hold_ball" || now >= ball.heldUntil) {
            // Pass / bat the ball playfully instead of deleting it!
            const passDir = holder?.facing === "right" ? 1 : -1;
            ball.heldByPet = null;
            ball.vx = passDir * randomBetween(3.2, 5.2);
            ball.vy = -2.6;
            ball.restFloorY = Math.min(
              maxBallFloorY,
              Math.max(TOP_SAFE_Y + 24, (holder?.y ?? floorY) + PET_SIZE - 16)
            );
            ball.fetchCooldownUntil = now + 950;
            ball.expiresAt = Math.max(ball.expiresAt, now + 45_000);
            if (holder) {
              holder.mode = "sim";
              holder.goal = null;
            }
          } else {
            ball.x = Math.max(
              10,
              Math.min(vw - 32, holder.x + (holder.facing === "right" ? PET_SIZE - 12 : -10))
            );
            ball.y = Math.max(TOP_SAFE_Y, Math.min(maxBallFloorY, holder.y + PET_SIZE - 22));
          }
        } else {
          const moving =
            Math.abs(ball.vy) > 0.06 || ball.y < ball.restFloorY - 0.5 || Math.abs(ball.vx) > 0.06;
          if (moving) {
            const prevY = ball.y;
            ball.vy += 0.42 * dt;
            ball.x += ball.vx * dt;
            ball.y += ball.vy * dt;

            if (ball.x < 14) {
              ball.x = 14;
              ball.vx = Math.abs(ball.vx) * 0.84;
            } else if (ball.x > vw - 34) {
              ball.x = vw - 34;
              ball.vx = -Math.abs(ball.vx) * 0.84;
            }

            // Bounce atop widget roofs when tossed from above
            if (ball.vy > 0 && ball.restFloorY >= maxBallFloorY - 4) {
              for (const box of obstaclesRef.current) {
                if (
                  box.kind !== "timer" &&
                  ball.x + 20 >= box.left + 6 &&
                  ball.x <= box.right - 6 &&
                  prevY + 20 <= box.top + 4 &&
                  ball.y + 20 >= box.top
                ) {
                  ball.y = box.top - 20;
                  ball.vy = Math.abs(ball.vy) > 1.3 ? -ball.vy * 0.62 : 0;
                  ball.vx *= 0.92;
                  break;
                }
              }
            }

            if (ball.y >= ball.restFloorY) {
              ball.y = ball.restFloorY;
              ball.vy = Math.abs(ball.vy) > 1.25 ? -ball.vy * 0.64 : 0;
              ball.vx *= 0.93;
              if (Math.abs(ball.vx) < 0.08 && ball.vy === 0) ball.vx = 0;
            }
          }
        }

        const ballEl = ballElsRef.current.get(ball.id);
        if (ballEl) {
          ballEl.style.transform = `translate3d(${ball.x.toFixed(1)}px, ${ball.y.toFixed(1)}px, 0)`;
          ballEl.dataset.ballX = String(Math.round(ball.x));
          ballEl.dataset.ballY = String(Math.round(ball.y));
          ballEl.dataset.ballHeldBy = ball.heldByPet ?? "";
        }
        survivingBalls.push(ball);
      }
      if (ballsDirty) {
        ballsRef.current = survivingBalls;
        setRenderedBalls([...survivingBalls]);
      }

      const cursorMovedSinceLast =
        Math.hypot(
          cursorRef.current.x - lastCursorTrackRef.current.x,
          cursorRef.current.y - lastCursorTrackRef.current.y
        ) > 22;
      if (followCursor && cursorRef.current.active && cursorMovedSinceLast) {
        lastCursorTrackRef.current = { x: cursorRef.current.x, y: cursorRef.current.y };
        physicsRef.current.forEach((p) => {
          p.cursorSettled = false;
        });
      }

      let uiChanged = false;
      const activeBalls = ballsRef.current;
      const activeTreats = treatsRef.current;

      physicsRef.current.forEach((pet) => {
        const isWorkStation =
          pet.goal?.step === 1 &&
          (pet.goal.type === "work_at_office" || pet.goal.type === "read_book_study");
        const isSleepState =
          pet.mode === "sleep" ||
          pet.pose === "sleep" ||
          ((pet.goal?.type === "long_sleep_dwell" || pet.goal?.type === "perch_widget_roof") &&
            pet.goal.step === 1);
        decayPetNeeds(
          pet.needs,
          pet.id,
          dtSec,
          isSleepState ? "sleep" : isWorkStation ? "work" : "active"
        );

        if (reducedMotionRef.current) {
          const home = biomesRef.current.get(pet.id);
          pet.x = home?.x ?? pet.x;
          pet.y = home?.y ?? pet.y;
          pet.pose = companionState === "break" ? "sleep" : "sit";
          pet.onekoKey = companionState === "break" ? "sleeping" : "idle";
          const el = petElsRef.current.get(pet.id);
          if (el) {
            el.style.transform = `translate3d(${pet.x.toFixed(1)}px, ${pet.y.toFixed(1)}px, 0)`;
            el.dataset.petX = String(Math.round(pet.x));
            el.dataset.petY = String(Math.round(pet.y));
            el.dataset.petPose = pet.pose;
          }
          return;
        }

        const prevPose = pet.pose;
        const prevFacing = pet.facing;
        const prevOneko = pet.onekoKey;
        const prevEmote = pet.emote;
        const prevQuip = pet.quip;
        const prevSide = pet.bubbleSide;
        const prevCarrying = pet.carryingProp;
        const prevStation = pet.stationProp;
        const prevUnder = pet.underProp;

        if (pet.emoteUntil > 0 && now >= pet.emoteUntil) {
          pet.emoteUntil = 0;
          pet.emote = null;
        }
        if (pet.pendingQuip && now >= pet.pendingQuip.showAt) {
          pet.quip = pet.pendingQuip.text;
          pet.bubbleIsText = pet.pendingQuip.isText;
          pet.bubbleSide = pet.pendingQuip.side;
          pet.bubbleLiftPx = pet.pendingQuip.liftPx;
          pet.quipUntil = pet.pendingQuip.hideAt;
          pet.pendingQuip = null;
        }
        if (pet.quipUntil > 0 && now >= pet.quipUntil) {
          pet.quipUntil = 0;
          pet.quip = null;
        }

        const prof = SPECIES_PROFILES[pet.id];
        const speedMult =
          prof.speed * (now < pet.zoomBoostUntil || now < partyUntilRef.current ? 1.5 : 1);

        if (activeTreats.length > 0 && pet.mode !== "hold_ball" && pet.mode !== "tag_flee") {
          clearTransientProps(pet);
          const treat = activeTreats[0]!;
          pet.targetX = treat.x - PET_SIZE / 2;
          pet.targetY = Math.min(floorY, treat.y - PET_SIZE + 8);
          const { dist } = steerWithMeander(pet, now, dt, speedMult * 1.35, 0.3, vw, floorY, true);
          if (dist < 26) {
            treatsRef.current = activeTreats.slice(1);
            setRenderedTreats([...treatsRef.current]);
            pet.needs.hunger = Math.max(0, pet.needs.hunger - 42);
            pet.mode = "wait";
            pet.waitUntil = now + 1800;
            pet.pose = "swipe";
            pet.onekoKey = "scratchSelf";
            pet.emote = "♥";
            pet.emoteUntil = now + 1800;
            pet.goal = null;
          }
        } else if (activeBalls.length > 0 && pet.mode !== "hold_ball") {
          pet.goal = null;
          clearTransientProps(pet);
          pet.mode = "chase_ball";

          const freeBalls = activeBalls.filter((b) => !b.heldByPet);
          if (freeBalls.length > 0) {
            // Sprint to closest free (or user-dragged) ball
            let nearest = freeBalls[0]!;
            let minBallDist = Math.hypot(nearest.x - pet.x, nearest.y - pet.y);
            for (let i = 1; i < freeBalls.length; i += 1) {
              const cand = freeBalls[i]!;
              const d = Math.hypot(cand.x - pet.x, cand.y - pet.y);
              if (d < minBallDist) {
                minBallDist = d;
                nearest = cand;
              }
            }
            const safeBallPt = clampToSafe2D(
              nearest.x - PET_SIZE * 0.5 + 11,
              Math.min(floorY, nearest.y - PET_SIZE + 18),
              pet.x,
              pet.y,
              obstaclesRef.current,
              vw,
              floorY
            );
            pet.targetX = safeBallPt.x;
            pet.targetY = safeBallPt.y;
            const { dist } = steerWithMeander(pet, now, dt, speedMult * 1.68, 0.12, vw, floorY, true);
            const actualBallDist = Math.hypot(
              pet.x + PET_SIZE * 0.5 - (nearest.x + 11),
              pet.y + PET_SIZE * 0.5 - (nearest.y + 11)
            );
            if (
              !nearest.isDragging &&
              now >= nearest.fetchCooldownUntil &&
              (dist < 32 || actualBallDist < 42) &&
              actualBallDist < 58
            ) {
              nearest.heldByPet = pet.id;
              nearest.heldUntil = now + 2600;
              nearest.vx = 0;
              nearest.vy = 0;
              nearest.expiresAt = now + 65_000;
              pet.mode = "hold_ball";
              pet.holdBallUntil = now + 2600;
              pet.pose = "with_ball";
              pet.onekoKey = "scratchSelf";
              pet.emote = "♥";
              pet.emoteUntil = now + 2200;
              pushStory(pet.id, `${prof.name} fetched the studio ball!`);
            }
          } else {
            // Another companion holds the ball: gather nearby excitedly waiting for the pass
            const heldBall = activeBalls[0]!;
            const holder = heldBall.heldByPet ? physicsRef.current.get(heldBall.heldByPet) : undefined;
            const cheerX = holder ? holder.x + (pet.x < holder.x ? -82 : 82) : heldBall.x - 26;
            const cheerY = holder ? holder.y : Math.min(floorY, heldBall.y - 24);
            const safeCheer = clampToSafe2D(cheerX, cheerY, pet.x, pet.y, obstaclesRef.current, vw, floorY);
            pet.targetX = safeCheer.x;
            pet.targetY = safeCheer.y;
            const cheerDist = Math.hypot(safeCheer.x - pet.x, safeCheer.y - pet.y);
            if (cheerDist > 26) {
              steerWithMeander(pet, now, dt, speedMult * 1.35, 0.15, vw, floorY, false);
            } else {
              pet.pose = "sit";
              pet.onekoKey = "idle";
              pet.facing = (holder?.x ?? heldBall.x) >= pet.x ? "right" : "left";
            }
          }
        } else if (pet.mode === "hold_ball") {
          const stillHolding = activeBalls.some((b) => b.heldByPet === pet.id);
          if (now < pet.holdBallUntil && stillHolding) {
            pet.pose = "with_ball";
            pet.onekoKey = "scratchSelf";
          } else {
            pet.mode = "sim";
            pet.goal = null;
          }
        } else if (followCursor && cursorRef.current.active) {
          pet.goal = null;
          clearTransientProps(pet);
          pet.mode = "follow_cursor";

          const count = uniquePets.length;
          const cohortCenter = clampToSafe2D(
            cursorRef.current.x - PET_SIZE / 2,
            cursorRef.current.y - PET_SIZE / 2,
            pet.x,
            pet.y,
            obstaclesRef.current,
            vw,
            floorY
          );
          const angle = (pet.index * Math.PI * 2) / Math.max(1, count);
          const radius =
            count === 1
              ? 0
              : Math.max(52, Math.ceil((PET_MIN_SEPARATION + 10) / (2 * Math.sin(Math.PI / count))));
          const safeGoal = clampToSafe2D(
            cohortCenter.x + Math.cos(angle) * radius,
            cohortCenter.y + Math.sin(angle) * radius,
            cohortCenter.x,
            cohortCenter.y,
            obstaclesRef.current,
            vw,
            floorY
          );
          pet.targetX = safeGoal.x;
          pet.targetY = safeGoal.y;

          const dist = Math.hypot(safeGoal.x - pet.x, safeGoal.y - pet.y);
          if (dist <= 18) {
            pet.cursorSettled = true;
          } else if (dist > 46) {
            pet.cursorSettled = false;
          }

          if (!pet.cursorSettled && dist > 14) {
            pet.idleFrames = 0;
            steerWithMeander(
              pet,
              now,
              dt,
              speedMult * (dist > 140 ? 1.75 : 1.32),
              0.08,
              vw,
              floorY,
              dist > 140
            );
          } else {
            pet.idleFrames += dt;
            pet.pose = pet.idleFrames > 140 ? "sleep" : "sit";
            pet.onekoKey = onekoKeyForPose(pet.pose);
            pet.facing = cursorRef.current.x >= pet.x + PET_SIZE * 0.5 ? "right" : "left";
          }
        } else if (pet.mode === "tag_flee") {
          const chaser = pet.partnerId ? physicsRef.current.get(pet.partnerId) : undefined;
          if (!chaser || now > pet.waitUntil || chaser.goal?.type !== "play_tag") {
            pet.mode = "sim";
            pet.goal = null;
            pet.partnerId = null;
            pet.tagCooldownUntil = now + 20_000;
          } else {
            if (now >= pet.tagWaypointUntil || Math.hypot(pet.targetX - pet.x, pet.targetY - pet.y) < 34) {
              const wp = pick2DEvasiveWaypoint(pet, chaser, obstaclesRef.current, vw, floorY);
              pet.targetX = wp.x;
              pet.targetY = wp.y;
              pet.tagWaypointUntil = now + randomBetween(1150, 1950);
            }
            steerWithMeander(pet, now, dt, speedMult * 1.48, 0.85, vw, floorY, true);
          }
        } else if (pet.mode === "interrupt_chase") {
          const thief = pet.partnerId ? physicsRef.current.get(pet.partnerId) : undefined;
          if (!thief || now > pet.waitUntil || thief.mode !== "flee_thief") {
            pet.mode = "sim";
            pet.goal = null;
            pet.partnerId = null;
          } else {
            pet.targetX = thief.x;
            pet.targetY = thief.y;
            const { dist, blocked } = steerWithMeander(
              pet,
              now,
              dt,
              speedMult * 1.5,
              0.3,
              vw,
              floorY,
              true
            );
            if (blocked) {
              pet.mode = "sim";
              pet.goal = null;
              pet.partnerId = null;
            } else if (dist < 40 && thief.carryingProp) {
              const stolenLabel = WORLD_PROPS[thief.carryingProp].label;
              pet.carryingProp = thief.carryingProp;
              thief.carryingProp = null;
              thief.mode = "wait";
              thief.waitUntil = now + 2600;
              thief.goal = null;
              startMutualExchange(pet, thief, now, vw, "caught");
              const ownBiome = biomesRef.current.get(pet.id);
              pet.mode = "sim";
              pet.goal = {
                type: "long_sleep_dwell",
                step: 0,
                stepStartedAt: now,
                stepTimerUntil: now + 9000,
              };
              pet.targetX = ownBiome?.x ?? pet.x;
              pet.targetY = ownBiome?.y ?? pet.y;
              pushStory(
                pet.id,
                `${prof.name} caught ${SPECIES_PROFILES[thief.id].name} and recovered ${stolenLabel}!`
              );
            }
          }
        } else if (pet.mode === "wait") {
          if (pet.pose === "walk" || pet.pose === "walk_fast" || pet.pose === "run") {
            pet.pose = "sit";
            pet.onekoKey = "idle";
          }
          if (now >= pet.waitUntil) {
            clearTransientProps(pet);
            pet.mode = "sim";
            pet.goal = null;
          }
        } else {
          // Multi-Step Personalized Life-Cycle State Machine + Watchdog
          if (!pet.goal || (pet.goal.step === 0 && now > pet.goal.stepTimerUntil)) {
            assignGoal(pet, now, vw, vh, floorY);
          }

          const g = pet.goal;
          if (g) {
            if (g.type === "gift_friend" && g.targetPetId && g.step === 0) {
              const rec = physicsRef.current.get(g.targetPetId);
              if (rec) {
                const standPt = clampToSafe2D(
                  rec.x + (pet.x < rec.x ? -PET_MIN_SEPARATION : PET_MIN_SEPARATION),
                  rec.y,
                  pet.x,
                  pet.y,
                  obstaclesRef.current,
                  vw,
                  floorY
                );
                pet.targetX = standPt.x;
                pet.targetY = standPt.y;
              }
            } else if (g.type === "play_tag" && g.targetPetId) {
              const runner = physicsRef.current.get(g.targetPetId);
              if (runner) {
                pet.targetX = runner.x;
                pet.targetY = runner.y;
              } else {
                pet.goal = null;
              }
            }

            if (g.type === "climb_edge_lookout") {
              const hasClimbFrames =
                pet.id === "totoro" || pet.id === "shimeji" || pet.id === "miku";
              if (g.step === 0) {
                const { dist, blocked } = steerWithMeander(
                  pet,
                  now,
                  dt,
                  speedMult,
                  0.25,
                  vw,
                  floorY,
                  false
                );
                if (blocked) {
                  clearTransientProps(pet);
                  pet.goal = null;
                  pet.pose = "sit";
                  pet.onekoKey = "idle";
                  pet.mode = "wait";
                  pet.waitUntil = now + 700;
                } else if (dist <= 12) {
                  g.step = 1;
                  g.stepStartedAt = now;
                  g.stepTimerUntil = now + 5000;
                  pet.pose = hasClimbFrames ? "climb" : "scratch";
                  pet.onekoKey = g.climbEdge === "left" ? "NW" : "NE";
                  pet.facing = g.climbEdge === "left" ? "left" : "right";
                  showSoloExpression(pet, "climbing", now, vw, false);
                }
              } else if (g.step === 1) {
                const climbY = g.climbTargetY ?? TOP_SAFE_Y + 30;
                pet.y = Math.max(climbY, pet.y - 1.45 * dt);
                pet.pose = hasClimbFrames ? "climb" : "scratch";
                pet.onekoKey = g.climbEdge === "left" ? "scratchWallW" : "scratchWallE";
                if (pet.y <= climbY + 2 || now >= g.stepTimerUntil) {
                  g.step = 2;
                  g.stepStartedAt = now;
                  g.stepTimerUntil = now + randomBetween(2400, 3800);
                  pet.pose = hasClimbFrames ? "wallgrab" : "sit";
                  pet.onekoKey = "alert";
                }
              } else if (g.step === 2) {
                if (now >= g.stepTimerUntil) {
                  g.step = 3;
                  g.stepStartedAt = now;
                  g.stepTimerUntil = now + 2200;
                  pet.pose = hasClimbFrames ? "jump" : "walk";
                  pet.onekoKey = "S";
                }
              } else if (g.step === 3) {
                const landY = g.landTargetY ?? biomesRef.current.get(pet.id)?.y ?? floorY * 0.72;
                pet.y = Math.min(landY, pet.y + 3.8 * dt);
                if (pet.y >= landY - 2) {
                  pet.y = landY;
                  pet.pose = hasClimbFrames ? "land" : "sit";
                  pet.onekoKey = "idle";
                  pet.needs.curiosity = Math.max(0, pet.needs.curiosity - 42);
                  pet.mode = "wait";
                  pet.waitUntil = now + 900;
                  pet.goal = null;
                }
              }
            } else if (g.type === "play_tag") {
              const runner = g.targetPetId ? physicsRef.current.get(g.targetPetId) : undefined;
              if (!runner || (g.step === 1 && now >= g.stepTimerUntil)) {
                if (runner && runner.mode === "tag_flee") {
                  runner.mode = "sim";
                  runner.goal = null;
                  runner.tagCooldownUntil = now + 22_000;
                }
                pet.tagCooldownUntil = now + 22_000;
                pet.goal = null;
                pet.partnerId = null;
              } else if (g.step === 0) {
                const { dist, blocked } = steerWithMeander(
                  pet,
                  now,
                  dt,
                  speedMult * 1.45,
                  0.45,
                  vw,
                  floorY,
                  true
                );
                if (blocked) {
                  pet.goal = null;
                  pet.partnerId = null;
                  pet.mode = "wait";
                  pet.waitUntil = now + 600;
                  pet.pose = "sit";
                } else if (dist < 140) {
                  g.step = 1;
                  g.stepStartedAt = now;
                  g.stepTimerUntil = now + randomBetween(6200, 9500);
                  clearTransientProps(runner);
                  runner.goal = null;
                  runner.mode = "tag_flee";
                  runner.partnerId = pet.id;
                  runner.waitUntil = g.stepTimerUntil;
                  const wp = pick2DEvasiveWaypoint(runner, pet, obstaclesRef.current, vw, floorY);
                  runner.targetX = wp.x;
                  runner.targetY = wp.y;
                  runner.tagWaypointUntil = now + 1400;
                  startMutualExchange(pet, runner, now, vw, "tagStart");
                  pushStory(
                    pet.id,
                    `${prof.name} and ${SPECIES_PROFILES[runner.id].name} started a game of tag across the studio!`
                  );
                }
              } else if (g.step === 1) {
                const { dist } = steerWithMeander(pet, now, dt, speedMult * 1.56, 0.55, vw, floorY, true);
                if (dist < 40) {
                  pet.needs.social = Math.max(0, pet.needs.social - 48);
                  runner.needs.social = Math.max(0, runner.needs.social - 48);
                  startMutualExchange(pet, runner, now, vw, "tagCaught");
                  runner.mode = "wait";
                  runner.waitUntil = now + 2600;
                  runner.pose = "swipe";
                  runner.onekoKey = "scratchSelf";
                  runner.tagCooldownUntil = now + 26_000;
                  runner.partnerId = null;
                  pet.mode = "wait";
                  pet.waitUntil = now + 2400;
                  pet.pose = "dance";
                  pet.onekoKey = "scratchSelf";
                  pet.tagCooldownUntil = now + 26_000;
                  pet.partnerId = null;
                  pet.goal = null;
                  pushStory(
                    pet.id,
                    `${prof.name} tagged ${SPECIES_PROFILES[runner.id].name} mid-sprint!`
                  );
                }
              }
            } else if (g.step === 0) {
              const sprint = pet.mode === "flee_thief";
              const { dist, blocked } = steerWithMeander(
                pet,
                now,
                dt,
                speedMult,
                0.5,
                vw,
                floorY,
                sprint
              );
              if (blocked) {
                clearTransientProps(pet);
                pet.goal = null;
                pet.pose = "sit";
                pet.onekoKey = "idle";
                pet.mode = "wait";
                pet.waitUntil = now + 700;
              } else if (dist <= 12) {
                g.step = 1;
                g.stepStartedAt = now;
                if (g.type === "join_world_event") {
                  const ev = activeEventRef.current;
                  if (!ev || ev.id !== g.targetEventId || now >= ev.endsAt) {
                    clearTransientProps(pet);
                    pet.goal = null;
                  } else {
                    const seat = ev.seats[pet.index % ev.seats.length]!;
                    pet.facing = seat.facingCenter;
                    g.stepTimerUntil = Math.min(ev.endsAt, now + randomBetween(11000, 17500));
                    if (ev.type === "pillow_slumber") {
                      pet.underProp = seat.pillow;
                      pet.pose = "sit";
                      showSoloExpression(pet, "napping", now, vw, false);
                    } else if (ev.type === "bonfire_gathering") {
                      pet.pose = "sit";
                      showSoloExpression(pet, "bonfire", now, vw, false);
                    } else if (ev.type === "music_dance_party") {
                      pet.pose = "dance";
                      showSoloExpression(pet, "music", now, vw, false);
                    } else {
                      g.holdingEventSnack = true;
                      pet.carryingProp = PICNIC_FOOD_PROPS[pet.index % PICNIC_FOOD_PROPS.length]!;
                      pet.needs.hunger = Math.max(0, pet.needs.hunger - 34);
                      pet.pose = "swipe";
                      showSoloExpression(pet, "picnic", now, vw, false);
                    }
                    pet.onekoKey = onekoKeyForPose(pet.pose);
                    pushStory(pet.id, `${prof.name} joined the ${ev.title.toLowerCase()}.`);
                  }
                } else if (g.type === "work_at_office") {
                  g.stepTimerUntil = now + randomBetween(prof.dwellMinMs, prof.dwellMaxMs);
                  pet.facing = pet.x < vw * 0.5 ? "right" : "left";
                  pet.stationProp = prof.homeZone.stationProp ?? "office_desk";
                  pet.pose = "think";
                  pet.onekoKey = "tired";
                  showSoloExpression(pet, "working", now, vw, true);
                  pushStory(pet.id, `${prof.name} clocked into its mini desk to debug & study.`);
                } else if (g.type === "read_book_study") {
                  g.stepTimerUntil = now + randomBetween(prof.dwellMinMs, prof.dwellMaxMs);
                  pet.facing = pet.x > vw * 0.5 ? "left" : "right";
                  pet.stationProp = prof.homeZone.stationProp ?? "open_book";
                  pet.pose = pet.id === "totoro" ? "swipe" : "sit";
                  pet.onekoKey = "idle";
                  showSoloExpression(pet, "reading", now, vw, true);
                  pushStory(
                    pet.id,
                    pet.id === "totoro"
                      ? `${prof.name} gathered leaves & mini spirits beside its plant.`
                      : `${prof.name} opened a book in its quiet reading corner.`
                  );
                } else if (g.type === "perch_widget_roof") {
                  g.stepTimerUntil = now + randomBetween(prof.dwellMinMs, prof.dwellMaxMs);
                  pet.pose = "sit";
                  pet.onekoKey = "idle";
                  showSoloExpression(pet, "perching", now, vw, true);
                  pushStory(pet.id, `${prof.name} hopped up onto a widget ledge.`);
                } else if (g.type === "hunt_behind_widget") {
                  g.stepTimerUntil = now + 1300;
                  pet.pose = "swipe";
                  pet.facing = g.nudgeSide === "right" ? "left" : "right";
                  pet.onekoKey = g.nudgeSide === "right" ? "scratchWallW" : "scratchWallE";
                  pet.activityText = pickFriendlyActivity(pet.id, "shoving", "the widget");
                  if (g.targetWidgetId && onNudgeWidget) {
                    const nudgeDx = g.nudgeSide === "right" ? -1.8 : 1.8;
                    onNudgeWidget(g.targetWidgetId, nudgeDx, 0);
                    obstaclesRef.current = collectObstacles();
                  }
                } else if (g.type === "gather_world_prop") {
                  const idx = propsRef.current.findIndex((p) => p.id === g.targetPropUid);
                  if (idx !== -1) {
                    const pickedItem = propsRef.current[idx]!;
                    propsRef.current = propsRef.current.filter((p) => p.id !== pickedItem.id);
                    setRenderedProps([...propsRef.current]);
                    pet.carryingProp = pickedItem.prop;
                    const ownBiome = biomesRef.current.get(pet.id);
                    g.step = 2;
                    g.stepTimerUntil = now + 9000;
                    pet.targetX = ownBiome?.x ?? pet.x;
                    pet.targetY = ownBiome?.y ?? pet.y;
                  } else {
                    pet.goal = null;
                  }
                } else if (g.type === "raid_neighbor_biome") {
                  const victimBiome = g.targetBiomeOwner
                    ? biomesRef.current.get(g.targetBiomeOwner)
                    : undefined;
                  if (victimBiome && victimBiome.stash.length > 0) {
                    const loot = victimBiome.stash.pop()!;
                    setRenderedBiomes(Array.from(biomesRef.current.values()));
                    pet.carryingProp = loot;
                    pet.needs.mischief = Math.max(0, pet.needs.mischief - 45);
                    g.step = 2;
                    pet.mode = "flee_thief";
                    const ownBiome = biomesRef.current.get(pet.id);
                    pet.targetX = ownBiome?.x ?? pet.x;
                    pet.targetY = ownBiome?.y ?? pet.y;
                    showSoloExpression(pet, "raid", now, vw, false);
                    pushStory(
                      pet.id,
                      `${prof.name} borrowed ${SPECIES_PROFILES[victimBiome.owner].name}'s ${WORLD_PROPS[loot].label} and bolted.`
                    );
                    const victimPet = physicsRef.current.get(victimBiome.owner);
                    if (
                      victimPet &&
                      victimPet.mode !== "sleep" &&
                      victimPet.mode !== "tag_flee" &&
                      Math.hypot(victimPet.x - pet.x, victimPet.y - pet.y) < 340
                    ) {
                      clearTransientProps(victimPet);
                      victimPet.mode = "interrupt_chase";
                      victimPet.partnerId = pet.id;
                      victimPet.waitUntil = now + 3800;
                      startMutualExchange(victimPet, pet, now, vw, "caught");
                    }
                  } else {
                    pet.goal = null;
                  }
                } else if (g.type === "gift_friend") {
                  const rec = g.targetPetId ? physicsRef.current.get(g.targetPetId) : undefined;
                  if (rec && pet.carryingProp) {
                    const giftLabel = WORLD_PROPS[pet.carryingProp].label;
                    rec.needs.hunger = Math.max(0, rec.needs.hunger - 40);
                    rec.needs.social = Math.max(0, rec.needs.social - 30);
                    pet.needs.social = Math.max(0, pet.needs.social - 40);
                    startMutualExchange(pet, rec, now, vw, "gift");
                    if (rec.mode !== "sleep" && rec.mode !== "tag_flee") {
                      rec.mode = "wait";
                      rec.waitUntil = now + 2400;
                    }
                    pushStory(
                      pet.id,
                      `${prof.name} shared ${giftLabel} with ${SPECIES_PROFILES[rec.id].name}.`
                    );
                    pet.carryingProp = null;
                  }
                  pet.mode = "wait";
                  pet.waitUntil = now + 2400;
                  pet.goal = null;
                } else if (g.type === "meander_patrol") {
                  pet.needs.curiosity = Math.max(0, pet.needs.curiosity - 28);
                  if (pet.id === "totoro" || pet.id === "miku") {
                    g.stepTimerUntil = now + randomBetween(3800, 5600);
                    pet.pose = pet.id === "totoro" ? "swipe" : "dance";
                    pet.onekoKey = "scratchSelf";
                  } else {
                    pet.mode = "wait";
                    pet.waitUntil = now + randomBetween(2400, 4200);
                    pet.pose = "sit";
                    pet.onekoKey = "idle";
                    pet.goal = null;
                  }
                } else if (g.type === "groom_self") {
                  g.stepTimerUntil = now + randomBetween(5200, 7800);
                  pet.pose = pet.id === "totoro" ? "wallgrab" : pet.id === "miku" ? "think" : "swipe";
                  pet.onekoKey = "scratchSelf";
                } else {
                  // long_sleep_dwell -> settle onto plush pillow with multi-stage resting poses!
                  const ownBiome = biomesRef.current.get(pet.id);
                  if (pet.carryingProp && ownBiome) {
                    ownBiome.stash = [...ownBiome.stash, pet.carryingProp].slice(-5);
                    setRenderedBiomes(Array.from(biomesRef.current.values()));
                    pet.carryingProp = null;
                  }
                  if (ownBiome && ownBiome.stash.length > 0 && pet.needs.hunger > 72) {
                    const snack = ownBiome.stash.pop()!;
                    setRenderedBiomes(Array.from(biomesRef.current.values()));
                    pet.needs.hunger = Math.max(0, pet.needs.hunger - 48);
                    pet.underProp = null;
                    pet.pose = "swipe";
                    pet.onekoKey = "scratchSelf";
                    g.stepTimerUntil = now + randomBetween(5800, 8800);
                    pet.activityText = pickFriendlyActivity(pet.id, "ateSnack", WORLD_PROPS[snack].label);
                    showSoloExpression(pet, "ateSnack", now, vw, false);
                  } else {
                    pet.underProp = prof.homeZone.sleepPillow;
                    pet.pose = "sit";
                    pet.onekoKey = "idle";
                    g.stepTimerUntil = now + randomBetween(prof.dwellMinMs, prof.dwellMaxMs);
                    pet.activityText = pickFriendlyActivity(pet.id, "napping");
                    showSoloExpression(pet, "napping", now, vw, false);
                  }
                }
              }
            } else if (g.step === 1) {
              const elapsed = now - g.stepStartedAt;
              if (g.type === "hunt_behind_widget" && now >= g.stepTimerUntil) {
                const foundProp = prof.favProp;
                pet.carryingProp = foundProp;
                pet.needs.curiosity = Math.max(0, pet.needs.curiosity - 45);
                const ownBiome = biomesRef.current.get(pet.id);
                g.step = 2;
                pet.targetX = ownBiome?.x ?? pet.x;
                pet.targetY = ownBiome?.y ?? pet.y;
                showSoloExpression(pet, "foundProp", now, vw, false);
                pet.activityText = pickFriendlyActivity(pet.id, "foundProp", WORLD_PROPS[foundProp].label);
                pushStory(
                  pet.id,
                  `${prof.name} shoved the widget aside and unearthed ${WORLD_PROPS[foundProp].label}.`
                );
              } else if (g.type === "join_world_event") {
                const ev = activeEventRef.current;
                if (!ev || ev.id !== g.targetEventId || now >= g.stepTimerUntil || now >= ev.endsAt) {
                  clearTransientProps(pet);
                  pet.needs.social = Math.max(0, pet.needs.social - 36);
                  pet.needs.energy = Math.min(100, pet.needs.energy + 28);
                  pet.goal = null;
                  pet.pose = "idle";
                  pet.onekoKey = "idle";
                } else if (ev.type === "bonfire_gathering") {
                  const bonfirePoses: PetSpritePose[] =
                    pet.id === "totoro"
                      ? ["sit", "wallgrab", "swipe", "climb", "sleep", "dance"]
                      : pet.id === "miku"
                      ? ["sit", "think", "dance", "swipe", "sleep"]
                      : ["sit", "swipe", "sleep", "dance"];
                  pet.pose = bonfirePoses[Math.floor(elapsed / 1300) % bonfirePoses.length]!;
                  pet.onekoKey = onekoKeyForPose(pet.pose);
                } else if (ev.type === "pillow_slumber") {
                  pet.pose = elapsed < 1000 ? "sit" : elapsed < 2200 ? "swipe" : "sleep";
                  pet.onekoKey = onekoKeyForPose(pet.pose);
                } else if (ev.type === "music_dance_party") {
                  const hasJump = pet.id === "miku" || pet.id === "shimeji" || pet.id === "totoro";
                  const dancePoses: PetSpritePose[] =
                    pet.id === "totoro"
                      ? ["swipe", "climb", "jump", "land", "wallgrab", "dance"]
                      : hasJump
                      ? ["dance", "swipe", "jump", "land", "think"]
                      : ["dance", "swipe", "sit", "dance"];
                  pet.pose = dancePoses[Math.floor(elapsed / 1350) % dancePoses.length]!;
                  pet.onekoKey = onekoKeyForPose(pet.pose);
                } else {
                  const picnicPoses: PetSpritePose[] =
                    pet.id === "totoro"
                      ? ["swipe", "wallgrab", "jump", "climb", "sit"]
                      : ["swipe", "sit", "dance", "think", "swipe"];
                  pet.pose = picnicPoses[Math.floor(elapsed / 1350) % picnicPoses.length]!;
                  pet.onekoKey = onekoKeyForPose(pet.pose);
                }
              } else if (g.type === "work_at_office") {
                const tick = Math.floor(elapsed / 1500);
                pet.stationProp = tick % 2 === 0 ? "office_desk" : "office_desk_2";
                const deskPoses: PetSpritePose[] = ["think", "swipe", "idle", "swipe"];
                pet.pose = deskPoses[tick % deskPoses.length]!;
                pet.onekoKey = onekoKeyForPose(pet.pose);
                if (now >= g.stepTimerUntil) {
                  clearTransientProps(pet);
                  pet.goal = null;
                }
              } else if (g.type === "read_book_study") {
                const tick = Math.floor(elapsed / 1350);
                pet.stationProp = SPECIES_PROFILES[pet.id].homeZone.stationProp ?? "open_book";
                const studyPoses: PetSpritePose[] =
                  pet.id === "totoro"
                    ? ["swipe", "wallgrab", "climb", "jump", "land", "idle"]
                    : pet.id === "miku"
                    ? ["sit", "think", "swipe", "dance", "jump", "idle"]
                    : ["sit", "think", "swipe", "idle"];
                pet.pose = studyPoses[tick % studyPoses.length]!;
                pet.onekoKey = onekoKeyForPose(pet.pose);
                if (now >= g.stepTimerUntil) {
                  clearTransientProps(pet);
                  pet.goal = null;
                }
              } else if (g.type === "perch_widget_roof") {
                const box = obstaclesRef.current.find((b) => b.id === g.perchWidgetId);
                if (!box || now >= g.stepTimerUntil) {
                  clearTransientProps(pet);
                  pet.needs.energy = Math.min(100, pet.needs.energy + 35);
                  pet.goal = null;
                } else {
                  pet.y = Math.max(TOP_SAFE_Y, box.top - PET_SIZE + 2);
                  if (pet.id === "totoro") {
                    const roofPoses: PetSpritePose[] = ["land", "wallgrab", "swipe", "climb", "jump", "sleep"];
                    pet.pose = roofPoses[Math.floor(elapsed / 1400) % roofPoses.length]!;
                    pet.underProp = pet.pose === "sleep" ? prof.homeZone.sleepPillow : null;
                  } else if (pet.id === "miku") {
                    const mikuRoof: PetSpritePose[] = ["sit", "dangle", "think", "dance", "swipe", "sleep"];
                    pet.pose = mikuRoof[Math.floor(elapsed / 1400) % mikuRoof.length]!;
                    pet.underProp = pet.pose === "sleep" ? prof.homeZone.sleepPillow : null;
                  } else if (elapsed < 2200) {
                    pet.pose = "sit";
                    pet.underProp = null;
                  } else if (elapsed < 4800) {
                    pet.pose = "dangle";
                    pet.underProp = null;
                  } else if (elapsed < 6600) {
                    pet.pose = "swipe";
                    pet.underProp = null;
                  } else {
                    pet.pose = "sleep";
                    pet.underProp = prof.homeZone.sleepPillow;
                  }
                  pet.onekoKey = onekoKeyForPose(pet.pose);
                }
              } else if (g.type === "groom_self" || g.type === "meander_patrol") {
                if (pet.id === "totoro") {
                  const totoroSeq: PetSpritePose[] = ["swipe", "wallgrab", "climb", "jump", "land", "idle"];
                  pet.pose = totoroSeq[Math.floor(elapsed / 1150) % totoroSeq.length]!;
                } else if (pet.id === "miku") {
                  const mikuSeq: PetSpritePose[] = ["think", "swipe", "dance", "jump", "land", "sit"];
                  pet.pose = mikuSeq[Math.floor(elapsed / 1200) % mikuSeq.length]!;
                } else {
                  pet.pose = Math.floor(elapsed / 1600) % 2 === 0 ? "swipe" : "sit";
                }
                pet.onekoKey = onekoKeyForPose(pet.pose);
                if (now >= g.stepTimerUntil) {
                  clearTransientProps(pet);
                  pet.goal = null;
                  pet.pose = "idle";
                  pet.onekoKey = "idle";
                }
              } else if (g.type === "long_sleep_dwell") {
                if (pet.underProp) {
                  pet.pose =
                    pet.id === "totoro" && elapsed < 2600
                      ? elapsed < 1200
                        ? "wallgrab"
                        : "swipe"
                      : elapsed < 950
                      ? "sit"
                      : elapsed < 2000
                      ? "swipe"
                      : "sleep";
                } else {
                  pet.pose =
                    pet.id === "totoro"
                      ? (["swipe", "climb", "wallgrab", "sleep"] as PetSpritePose[])[
                          Math.floor(elapsed / 1350) % 4
                        ]!
                      : Math.floor(elapsed / 1500) % 2 === 0
                      ? "swipe"
                      : "sit";
                }
                pet.onekoKey = onekoKeyForPose(pet.pose);
                if (now >= g.stepTimerUntil) {
                  clearTransientProps(pet);
                  pet.needs.energy = Math.min(100, pet.needs.energy + 38);
                  pet.goal = null;
                  pet.pose = "idle";
                  pet.onekoKey = "idle";
                }
              } else if (now >= g.stepTimerUntil) {
                clearTransientProps(pet);
                pet.needs.energy = Math.min(100, pet.needs.energy + 36);
                pet.goal = null;
                pet.pose = "idle";
                pet.onekoKey = "idle";
              }
            } else if (g.step === 2) {
              const { dist, blocked } = steerWithMeander(
                pet,
                now,
                dt,
                speedMult,
                0.35,
                vw,
                floorY,
                g.type === "raid_neighbor_biome"
              );
              if (blocked || dist <= 14) {
                const ownBiome = biomesRef.current.get(pet.id);
                if (ownBiome && pet.carryingProp) {
                  if (WORLD_PROPS[pet.carryingProp].edible && pet.needs.hunger > 45) {
                    pet.needs.hunger = Math.max(0, pet.needs.hunger - 45);
                    showSoloExpression(pet, "ateSnack", now, vw, false);
                  } else {
                    ownBiome.stash = [...ownBiome.stash, pet.carryingProp].slice(-5);
                    setRenderedBiomes(Array.from(biomesRef.current.values()));
                  }
                  pet.carryingProp = null;
                }
                pet.mode = "wait";
                pet.waitUntil = now + 1800;
                pet.pose = "swipe";
                pet.onekoKey = "scratchSelf";
                pet.goal = null;
              }
            }
          }
        }

        if (
          prevPose !== pet.pose ||
          prevFacing !== pet.facing ||
          prevOneko !== pet.onekoKey ||
          prevEmote !== pet.emote ||
          prevQuip !== pet.quip ||
          prevSide !== pet.bubbleSide ||
          prevCarrying !== pet.carryingProp ||
          prevStation !== pet.stationProp ||
          prevUnder !== pet.underProp
        ) {
          uiChanged = true;
        }
      });

      // Spontaneous mutual emoji greetings when crossing paths
      const livePets = Array.from(physicsRef.current.values());
      if (livePets.length >= 2 && !reducedMotionRef.current && companionState !== "break") {
        for (let i = 0; i < livePets.length; i += 1) {
          for (let j = i + 1; j < livePets.length; j += 1) {
            const a = livePets[i]!;
            const b = livePets[j]!;
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            if (
              dist < 96 &&
              now > a.chatCooldownUntil &&
              now > b.chatCooldownUntil &&
              !a.quip &&
              !b.quip &&
              a.mode === "sim" &&
              b.mode === "sim" &&
              !a.stationProp &&
              !b.stationProp &&
              a.needs.social + b.needs.social > 90
            ) {
              startMutualExchange(a, b, now, vw, "greet");
              a.mode = "wait";
              a.waitUntil = now + 2200;
              b.mode = "wait";
              b.waitUntil = now + 2600;
              uiChanged = true;
            }
          }
        }
      }

      resolveCompanionSeparation(livePets, obstaclesRef.current, vw, floorY);

      livePets.forEach((pet) => {
        const guarded = clampToSafe2D(
          pet.x,
          pet.y,
          pet.x,
          pet.y,
          obstaclesRef.current,
          vw,
          floorY,
          floorY + 6,
          pet.goal?.perchWidgetId
        );
        pet.x = guarded.x;
        pet.y = guarded.y;

        // Windowed + per-frame anti-stuck watchdog (catches 2px oscillation & wall pinning)
        const isWalkingPose =
          pet.pose === "walk" || pet.pose === "walk_fast" || pet.pose === "run";
        const netMoved = Math.hypot(pet.x - pet.lastFrameX, pet.y - pet.lastFrameY);
        const remDist = Math.hypot(pet.targetX - pet.x, pet.targetY - pet.y);
        if (isWalkingPose && remDist > 16) {
          pet.stuckFrames = netMoved < 0.3 * dt ? pet.stuckFrames + dt : 0;
          const windowElapsed = now - pet.progressCheckAt;
          const anchorMove = Math.hypot(pet.x - pet.progressAnchorX, pet.y - pet.progressAnchorY);
          const timedStall = windowElapsed >= 1050 && anchorMove < 9;
          if (windowElapsed >= 1050) {
            pet.progressCheckAt = now;
            pet.progressAnchorX = pet.x;
            pet.progressAnchorY = pet.y;
          }
          if (pet.stuckFrames >= 14 || timedStall) {
            pet.stuckFrames = 0;
            if (pet.mode === "follow_cursor") {
              if (remDist <= 72) {
                pet.cursorSettled = true;
                pet.pose = "sit";
                pet.onekoKey = "idle";
                uiChanged = true;
              } else {
                // Keep route live when separated by widgets instead of halting early
                pet.progressCheckAt = now;
                pet.progressAnchorX = pet.x;
                pet.progressAnchorY = pet.y;
              }
            } else if (pet.mode === "chase_ball") {
              pet.progressCheckAt = now;
              pet.progressAnchorX = pet.x;
              pet.progressAnchorY = pet.y;
            } else if (pet.mode === "tag_flee") {
              const chaser = pet.partnerId ? physicsRef.current.get(pet.partnerId) : undefined;
              const wp = chaser
                ? pick2DEvasiveWaypoint(pet, chaser, obstaclesRef.current, vw, floorY)
                : { x: vw * 0.82, y: floorY - 24 };
              pet.targetX = wp.x;
              pet.targetY = wp.y;
              pet.tagWaypointUntil = now + 1500;
            } else {
              clearTransientProps(pet);
              pet.goal = null;
              pet.mode = "wait";
              pet.waitUntil = now + 500;
              pet.pose = "sit";
              pet.onekoKey = "idle";
              uiChanged = true;
            }
          }
        } else {
          pet.stuckFrames = 0;
          pet.progressCheckAt = now;
          pet.progressAnchorX = pet.x;
          pet.progressAnchorY = pet.y;
        }
        pet.lastFrameX = pet.x;
        pet.lastFrameY = pet.y;

        if (pet.quip) {
          const bW = pet.bubbleIsText ? 184 : 98;
          const bH = 34;
          const hitsCompanion = (side: BubbleSide, liftPx: number) => {
            const bBottom = pet.y + PET_SIZE - (side === "top" ? 58 + liftPx : 44 + liftPx);
            const bTop = bBottom - bH;
            const bLeft =
              side === "left"
                ? pet.x - bW + 6
                : side === "right"
                ? pet.x + PET_SIZE - 6
                : pet.x + PET_SIZE / 2 - bW / 2;
            const bRight = bLeft + bW;
            return livePets.some((other) => {
              if (other.id === pet.id) return false;
              return (
                bLeft < other.x + PET_SIZE + 6 &&
                bRight > other.x - 6 &&
                bTop < other.y + PET_SIZE + 6 &&
                bBottom > other.y - 6
              );
            });
          };

          if (hitsCompanion(pet.bubbleSide, pet.bubbleLiftPx)) {
            const order: Array<[BubbleSide, number]> = [
              [pet.bubbleSide === "left" ? "right" : "left", 0],
              ["top", 0],
              [pet.bubbleSide, 30],
              ["top", 38],
              ["top", 56],
            ];
            let placed = false;
            for (const [trySide, tryLift] of order) {
              const inBounds =
                trySide === "left"
                  ? pet.x >= bW
                  : trySide === "right"
                  ? pet.x + PET_SIZE + bW <= vw
                  : true;
              if (inBounds && !hitsCompanion(trySide, tryLift)) {
                pet.bubbleSide = trySide;
                pet.bubbleLiftPx = tryLift;
                uiChanged = true;
                placed = true;
                break;
              }
            }
            if (!placed) {
              pet.quip = null;
              pet.quipUntil = 0;
              uiChanged = true;
            }
          }
        }

        const el = petElsRef.current.get(pet.id);
        if (el) {
          el.style.transform = `translate3d(${pet.x.toFixed(1)}px, ${pet.y.toFixed(1)}px, 0)`;
          el.dataset.petX = String(Math.round(pet.x));
          el.dataset.petY = String(Math.round(pet.y));
          el.dataset.petMode = pet.mode === "sim" ? (pet.goal?.type ?? "sim") : pet.mode;
          el.dataset.petPose = pet.pose;
        }
      });

      if (uiChanged || now - lastUiSync > 450) {
        lastUiSync = now;
        const nextUi: Record<string, PetUiSnapshot> = {};
        physicsRef.current.forEach((p, id) => {
          nextUi[id] = {
            id,
            pose: p.pose,
            facing: p.facing,
            onekoKey: p.onekoKey,
            emote: p.emote,
            quip: p.quip,
            bubbleSide: p.bubbleSide,
            bubbleIsText: p.bubbleIsText,
            bubbleLiftPx: p.bubbleLiftPx,
            carryingProp: p.carryingProp,
            stationProp: p.stationProp,
            underProp: p.underProp,
          };
        });
        setSnapshots(nextUi);
      }

      if (onEcosystemUpdate && (!initialBroadcastDone || now - lastEcoBroadcast > 1600)) {
        initialBroadcastDone = true;
        lastEcoBroadcast = now;
        const statuses: PetStatusSummary[] = Array.from(physicsRef.current.values()).map((p) => ({
          id: p.id,
          name: SPECIES_PROFILES[p.id].name,
          activity: p.activityText,
          carrying: p.carryingProp,
          biomeCount: biomesRef.current.get(p.id)?.stash.length ?? 0,
          needs: { ...p.needs },
        }));
        onEcosystemUpdate([...storiesRef.current], statuses);
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    uniquePets,
    companionState,
    followCursor,
    allowWidgetNudging,
    disabled,
    onNudgeWidget,
    onEcosystemUpdate,
    pushStory,
  ]);

  if (disabled || uniquePets.length === 0) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[12] overflow-hidden"
      aria-label="Interactive animated study companions ecosystem"
    >
      {/* Subtle optional home anchors placed in 2D territories */}
      {showBiomes &&
        renderedBiomes.map((biome) => (
          <div
            key={biome.owner}
            data-biome-nook={biome.owner}
            title={`${biome.title} (${biome.stash.length} snacks)`}
            style={{
              left: `${biome.x}px`,
              top: `${biome.y + 8}px`,
            }}
            className="pointer-events-auto absolute flex origin-bottom-left scale-[0.78] items-end gap-1 px-0.5 select-none drop-shadow-[0_3px_8px_rgba(0,0,0,0.7)] sm:scale-100"
          >
            {biome.backdrop.map((propId, idx) => {
              const def = WORLD_PROPS[propId];
              return (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  key={`${propId}-${idx}`}
                  src={studioAsset(def.src)}
                  alt={def.label}
                  width={def.sizePx}
                  height={def.sizePx}
                  draggable={false}
                  className="studio-pixel shrink-0 object-contain opacity-95"
                  style={{ width: def.sizePx, height: Math.min(34, def.sizePx) }}
                />
              );
            })}
            {biome.stash.slice(0, 2).map((propId, idx) => {
              const def = WORLD_PROPS[propId];
              return (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  key={`stash-${propId}-${idx}`}
                  src={studioAsset(def.src)}
                  alt={def.label}
                  width={16}
                  height={16}
                  draggable={false}
                  className="studio-pixel -ml-0.5 h-4 w-4 object-contain"
                />
              );
            })}
          </div>
        ))}

      {/* Timed Studio Events (crackling bonfire, boombox jam, pillow slumber, picnic circle) */}
      {renderedEvent && (
        <div
          data-world-event={renderedEvent.type}
          aria-hidden="true"
          style={{
            left: `${renderedEvent.x}px`,
            top: `${renderedEvent.y}px`,
          }}
          className="pointer-events-none absolute z-[5] -translate-x-1/2 -translate-y-1/2 select-none"
        >
          {renderedEvent.glowColor && renderedEvent.centerProp && (
            <div
              className="pointer-events-none absolute top-1/2 left-1/2 h-[156px] w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ background: renderedEvent.glowColor }}
            />
          )}
          <div className="relative flex flex-col items-center">
            {renderedEvent.centerProp && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={studioAsset(WORLD_PROPS[renderedEvent.centerProp].src)}
                alt={renderedEvent.title}
                className="studio-pixel object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
                style={{
                  width: WORLD_PROPS[renderedEvent.centerProp].sizePx,
                  height: "auto",
                }}
              />
            )}
          </div>
        </div>
      )}

      {/* Loose Discovered / Dropped Props */}
      {renderedProps.map((item) => {
        const def = WORLD_PROPS[item.prop];
        return (
          <div
            key={item.id}
            style={{
              left: `${item.x.toFixed(1)}px`,
              top: `${item.y.toFixed(1)}px`,
            }}
            className="absolute select-none drop-shadow"
            aria-hidden="true"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={studioAsset(def.src)}
              alt={def.label}
              className="studio-pixel h-6 w-6 object-contain"
            />
          </div>
        );
      })}

      {/* Bouncing & Draggable Toy Balls */}
      {renderedBalls.map((ball) => (
        <div
          key={ball.id}
          ref={(el) => {
            if (el) ballElsRef.current.set(ball.id, el);
            else ballElsRef.current.delete(ball.id);
          }}
          data-toy-ball={ball.id}
          data-ball-x={Math.round(ball.x)}
          data-ball-y={Math.round(ball.y)}
          data-ball-dragging={ball.isDragging ? "true" : "false"}
          data-ball-held-by={ball.heldByPet ?? ""}
          role="button"
          tabIndex={0}
          aria-label="Drag and drop studio toy ball anywhere"
          title="Drag and drop anywhere for companions to fetch"
          onPointerDown={(e) => handleBallPointerDown(ball.id, e)}
          className="pointer-events-auto absolute top-0 left-0 z-30 flex h-8 w-8 -translate-x-1.5 -translate-y-1.5 cursor-grab touch-none items-center justify-center rounded-full select-none active:cursor-grabbing"
          style={{
            transform: `translate3d(${ball.x.toFixed(1)}px, ${ball.y.toFixed(1)}px, 0)`,
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none block h-5 w-5 rounded-full border border-white/80 shadow-[0_3px_10px_rgba(0,0,0,0.55)]"
            style={{ background: ball.color }}
          />
        </div>
      ))}

      {/* Dropped Treats */}
      {renderedTreats.map((treat) => {
        const def = WORLD_PROPS[treat.prop];
        return (
          <div
            key={treat.id}
            aria-hidden="true"
            className="absolute animate-bounce select-none drop-shadow"
            style={{
              left: `${treat.x.toFixed(1)}px`,
              top: `${treat.y.toFixed(1)}px`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={studioAsset(def.src)}
              alt={def.label}
              className="studio-pixel h-5 w-5 object-contain"
            />
          </div>
        );
      })}

      {/* Active Roaming Companions + Pillows + Activity Stations + Non-Colliding Emoji Bubbles */}
      {uniquePets.map((id, idx) => {
        const snap = snapshots[id];
        const pose = snap?.pose ?? "sit";
        const facing = snap?.facing ?? "right";
        const onekoKey = snap?.onekoKey ?? "idle";
        const emote = snap?.emote ?? null;
        const quip = snap?.quip ?? null;
        const bubbleSide: BubbleSide = snap?.bubbleSide ?? "top";
        const bubbleIsText = snap?.bubbleIsText ?? false;
        const bubbleLiftPx = snap?.bubbleLiftPx ?? 0;
        const carryingProp = snap?.carryingProp ?? null;
        const carryingDef = carryingProp ? WORLD_PROPS[carryingProp] : null;
        const stationProp = snap?.stationProp ?? null;
        const stationDef = stationProp ? WORLD_PROPS[stationProp] : null;
        const underProp = snap?.underProp ?? null;
        const underDef = underProp ? WORLD_PROPS[underProp] : null;
        const name = SPECIES_PROFILES[id].name;

        const bubblePosClass =
          bubbleSide === "left"
            ? "right-[calc(100%-6px)]"
            : bubbleSide === "right"
            ? "left-[calc(100%-6px)]"
            : "left-1/2";

        const bubbleBottomPx = bubbleSide === "top" ? 58 + bubbleLiftPx : 44 + bubbleLiftPx;

        return (
          <button
            key={id}
            ref={(node) => {
              if (node) petElsRef.current.set(id, node);
              else petElsRef.current.delete(id);
            }}
            type="button"
            data-roaming-pet={id}
            data-pet-x={120 + idx * 140}
            data-pet-y={260 + idx * 160}
            data-pet-pose={pose}
            onClick={() => handlePetInteract(id, false)}
            onDoubleClick={(e) => {
              e.stopPropagation();
              handlePetInteract(id, true);
            }}
            aria-label={`Pet ${name} companion`}
            title={`Click to pet ${name} · Double-click to surprise`}
            className={`pointer-events-auto absolute top-0 left-0 flex h-[52px] w-[52px] cursor-pointer items-end justify-center rounded-xl transition-opacity focus-visible:outline-2 focus-visible:outline-white ${
              quip && dialogueOpacity > 0.02 ? "z-20" : "z-10"
            }`}
            style={{
              transform: `translate3d(${120 + idx * 140}px, ${260 + idx * 160}px, 0)`,
              willChange: "transform",
            }}
          >
            {quip && dialogueOpacity > 0.02 && (
              <span
                aria-hidden="true"
                data-bubble-side={bubbleSide}
                style={{
                  opacity: dialogueOpacity,
                  bottom: `${bubbleBottomPx}px`,
                }}
                className={`studio-chat-bubble anim-chat-bubble pointer-events-none absolute whitespace-nowrap text-center shadow-lg ${bubblePosClass} ${
                  bubbleIsText
                    ? "max-w-[172px] px-2.5 py-1 text-[10px] font-medium leading-tight"
                    : "px-2 py-1 text-[13px] leading-none tracking-[0.06em]"
                }`}
              >
                <span className="block truncate">{quip}</span>
                <span className="studio-chat-bubble-tail" aria-hidden="true" />
              </span>
            )}
            {emote && !quip && (
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 text-xs font-bold drop-shadow ${
                  emote === "♥"
                    ? "anim-pet-heart text-rose-400"
                    : emote === "★"
                    ? "text-amber-300"
                    : "text-white/90"
                }`}
              >
                {emote}
              </span>
            )}
            {underDef && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={studioAsset(underDef.src)}
                alt={underDef.label}
                data-under-prop={underDef.id}
                aria-hidden="true"
                style={{
                  width: underDef.sizePx,
                  height: "auto",
                }}
                className="studio-pixel pointer-events-none absolute -bottom-1.5 left-1/2 z-0 -translate-x-1/2 object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
              />
            )}
            {stationDef && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={studioAsset(stationDef.src)}
                alt={stationDef.label}
                data-station-prop={stationDef.id}
                aria-hidden="true"
                style={{
                  width: stationDef.sizePx,
                  height: "auto",
                }}
                className={`studio-pixel pointer-events-none absolute -bottom-1 z-10 object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)] ${
                  facing === "right" ? "left-[calc(100%-8px)]" : "right-[calc(100%-8px)]"
                }`}
              />
            )}
            {carryingDef && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={studioAsset(carryingDef.src)}
                alt={carryingDef.label}
                aria-hidden="true"
                className={`studio-pixel pointer-events-none absolute bottom-3 z-20 h-5 w-5 object-contain drop-shadow ${
                  facing === "right" ? "-right-2.5" : "-left-2.5"
                }`}
              />
            )}
            <div className="relative z-10">
              <CompanionScene
                companionId={id}
                state={companionState}
                size={PET_SIZE}
                customUrl={customCompanionUrl}
                facing={facing}
                spritePose={pose}
                onekoKey={onekoKey}
                hydrationVitality={
                  hydrationShift?.direction === "down" ? "dehydrated" : hydrationVitality
                }
                evolutionStage={hydrationEvolutionStage}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}
