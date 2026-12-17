import type {
  CosmeticThemeId,
  HydrationLiquidTheme,
  HydrationLogEntry,
  HydrationState,
  HydrationVesselStyle,
  HydrationVitality,
  StudySessionLog,
  WaterSpiritId,
} from "@/types/studio";

export const DEFAULT_DAILY_GOAL_ML = 2500;
export const DEFAULT_VESSEL_SIZE_ML = 500;
export const DEFAULT_HYDRATION_INTERVAL_MIN = 45;
export const ML_PER_FL_OZ = 29.5735;

export const BOTTLE_VESSEL_PRESETS_ML = [250, 500, 750, 1000] as const;
export const DAILY_GOAL_PRESETS_ML = [1500, 2000, 2500, 3000, 3500] as const;

export const HYDRATION_VESSEL_STYLES: Array<{
  id: HydrationVesselStyle;
  label: string;
  hint: string;
}> = [
  { id: "bottle", label: "Carafe", hint: "Corked sketchbook bottle" },
  { id: "plant", label: "Sprout", hint: "Water a growing desk plant" },
  { id: "tumbler", label: "Iced Cup", hint: "Studio cup with floating ice" },
  { id: "teacup", label: "Teacup", hint: "Warm mug with steam wisps" },
  { id: "bowl", label: "Pond Bowl", hint: "Origami paper boat on ripples" },
  { id: "flask", label: "Moon Flask", hint: "Starry apothecary elixir" },
];

export const HYDRATION_LIQUID_THEMES: Record<
  HydrationLiquidTheme,
  {
    label: string;
    top: string;
    mid: string;
    deep: string;
    crest: string;
    glow: string;
  }
> = {
  sky: {
    label: "Glacier",
    top: "#7dd3fc",
    mid: "#0ea5e9",
    deep: "#0369a1",
    crest: "#bae6fd",
    glow: "#38bdf8",
  },
  matcha: {
    label: "Matcha",
    top: "#bbf7d0",
    mid: "#4ade80",
    deep: "#15803d",
    crest: "#dcfce7",
    glow: "#4ade80",
  },
  sakura: {
    label: "Sakura",
    top: "#fbcfe8",
    mid: "#f472b6",
    deep: "#be185d",
    crest: "#fce7f3",
    glow: "#f472b6",
  },
  amber: {
    label: "Honey",
    top: "#fde68a",
    mid: "#f59e0b",
    deep: "#b45309",
    crest: "#fef3c7",
    glow: "#fbbf24",
  },
  lavender: {
    label: "Berry",
    top: "#ddd6fe",
    mid: "#a78bfa",
    deep: "#6d28d9",
    crest: "#ede9fe",
    glow: "#a78bfa",
  },
  accent: {
    label: "Theme",
    top: "var(--st-secondary)",
    mid: "var(--st-accent)",
    deep: "var(--st-accent)",
    crest: "var(--st-ink)",
    glow: "var(--st-accent)",
  },
};

export interface WaterSpiritSpec {
  id: WaterSpiritId;
  name: string;
  treeName: string;
  frameName: string;
  bannerName: string;
  effectName: string;
  unlockGoalsNeeded: number;
  tagline: string;
  accentHex: string;
  leafHex: string;
  stageTitles: readonly [string, string, string];
}

export const WATER_SPIRIT_CATALOG: WaterSpiritSpec[] = [
  {
    id: "oak-dryad",
    name: "Acorn Tree Spirit",
    treeName: "Firefly Oak",
    frameName: "Oak Leaf & Acorn Wreath",
    bannerName: "Firefly Oak Glade",
    effectName: "Drifting Amber Fireflies",
    unlockGoalsNeeded: 0,
    tagline: "Lantern sprouts tiny clover leaves as you sip and bursts with firefly blossoms at goal.",
    accentHex: "#e09f4c",
    leafHex: "#7b9b58",
    stageTitles: ["Acorn Sprout", "Lantern Keeper", "Elder Canopy"],
  },
  {
    id: "shark-cat",
    name: "Shark Cat",
    treeName: "Tidepool Kelp Tree",
    frameName: "Fin & Tidepool Ring",
    bannerName: "Sunlit Tidepool Cove",
    effectName: "Rising Bubble Pearls",
    unlockGoalsNeeded: 1,
    tagline: "A chubby tabby snug in a cozy shark hood, splashing eagerly when your goal finishes.",
    accentHex: "#6f93a8",
    leafHex: "#87a999",
    stageTitles: ["Minnow Tabby", "Reef Pouncer", "Tidal Shark Cat"],
  },
  {
    id: "star-bunny",
    name: "Magic Star Bunny",
    treeName: "Crescent Willow",
    frameName: "Crescent Cloud Wreath",
    bannerName: "Twilight Moon Garden",
    effectName: "Twinkling Starlight Moths",
    unlockGoalsNeeded: 2,
    tagline: "Floppy-eared stargazer waving a dewdrop star wand as focus & water rise together.",
    accentHex: "#8e7ca4",
    leafHex: "#a898bf",
    stageTitles: ["Sleepy Apprentice", "Moon Wand Keeper", "Celestial Bunny"],
  },
  {
    id: "bonsai-frog",
    name: "Sakura Bonsai Frog",
    treeName: "Floating Cherry Bonsai",
    frameName: "Sakura Branch Ring",
    bannerName: "Mossy Blossom Stream",
    effectName: "Falling Sakura Petals",
    unlockGoalsNeeded: 3,
    tagline: "Carries a mossy cherry bonsai crown that wilts when dry and blooms full pink petals at 100%.",
    accentHex: "#df8fa0",
    leafHex: "#9cae73",
    stageTitles: ["Moss Tadpole", "Petal Steward", "Sakura Sovereign"],
  },
  {
    id: "ember-dragon",
    name: "Tide-Ember Hatchling",
    treeName: "Warm Spring Banyan",
    frameName: "Hatchling Flame Ring",
    bannerName: "Lantern Mist Cove",
    effectName: "Hearth Embers & Fire Ash",
    unlockGoalsNeeded: 5,
    tagline: "Teal dragonlet cupping a glowing sun-water orb fueled by steady break sips.",
    accentHex: "#5d848a",
    leafHex: "#d99252",
    stageTitles: ["Cozy Hatchling", "Orb Guardian", "Hearth Drake"],
  },
  {
    id: "grove-serpent",
    name: "World-Tree Serpent",
    treeName: "Spire Isle Canopy",
    frameName: "Spire Ivy Wreath",
    bannerName: "Emerald Cliff Sanctuary",
    effectName: "Floating Forest Leaves",
    unlockGoalsNeeded: 7,
    tagline: "Emerald grove serpent coiled around a cliffside tree nourished only by full hydration.",
    accentHex: "#57a67d",
    leafHex: "#88c260",
    stageTitles: ["Isle Hatchling", "Canopy Coil", "Sanctuary Wyrm"],
  },
  {
    id: "mist-kirin",
    name: "Baize Mist Kirin",
    treeName: "Cloud Crest Pine",
    frameName: "Frost Antler Mist Ring",
    bannerName: "Highland Cloud Terrace",
    effectName: "Silver Rainfall & Mist",
    unlockGoalsNeeded: 10,
    tagline: "Frost-antlered guardian spirit whose third-eye pearl glows over calm emerald moss.",
    accentHex: "#6cb8cc",
    leafHex: "#7fa872",
    stageTitles: ["Cloud Fawn", "Mist Walker", "Azure Baize Kirin"],
  },
  {
    id: "ocean-whale",
    name: "Leviathan Sky Whale",
    treeName: "Living Tide Lotus",
    frameName: "Cerulean Wave Crest",
    bannerName: "Shimmering Wave Ribbons",
    effectName: "Sky Rainfall & Ocean Bubbles",
    unlockGoalsNeeded: 14,
    tagline: "Ribbon-finned cerulean whale turning every sip into shimmering watercolor tides.",
    accentHex: "#3195b0",
    leafHex: "#7ad3e2",
    stageTitles: ["Seafoam Calf", "Current Weaver", "Tidal Leviathan"],
  },
];

export const WATER_SPIRIT_MAP: Record<WaterSpiritId, WaterSpiritSpec> =
  WATER_SPIRIT_CATALOG.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {} as Record<WaterSpiritId, WaterSpiritSpec>);

export function isWaterSpiritId(id: unknown): id is WaterSpiritId {
  return typeof id === "string" && id in WATER_SPIRIT_MAP;
}

export function getWaterSpiritSpec(id?: WaterSpiritId | string | null): WaterSpiritSpec {
  if (id && isWaterSpiritId(id)) return WATER_SPIRIT_MAP[id];
  return WATER_SPIRIT_MAP["oak-dryad"];
}

export const DEFAULT_HYDRATION_STATE: HydrationState = {
  dailyGoalMl: DEFAULT_DAILY_GOAL_ML,
  vesselSizeMl: DEFAULT_VESSEL_SIZE_ML,
  vesselStyle: "bottle",
  liquidTheme: "sky",
  inkTone: "auto",
  unit: "ml",
  remindersEnabled: true,
  chimeOnReminder: true,
  intervalMinutes: DEFAULT_HYDRATION_INTERVAL_MIN,
  sipPresetMl: 200,
  logs: [],
  dailyArchiveMl: {},
  lastReminderAtMs: null,
  snoozedUntilMs: null,
  focusSecondsSinceLastSip: 0,
  activeSpiritId: "oak-dryad",
  completedGoalDates: [],
  avatarFrameId: "none",
  bannerId: "none",
  profileEffectId: "none",
};

export function clampHydrationGoalMl(goalMl: number): number {
  if (!Number.isFinite(goalMl)) return DEFAULT_DAILY_GOAL_ML;
  return Math.max(500, Math.min(6000, Math.round(goalMl / 50) * 50));
}

export function clampVesselSizeMl(vesselMl: number): number {
  if (!Number.isFinite(vesselMl)) return DEFAULT_VESSEL_SIZE_ML;
  return Math.max(150, Math.min(2000, Math.round(vesselMl / 25) * 25));
}

export function getTodayHydrationMl(
  hydration: HydrationState,
  todayKey: string
): number {
  const archived = hydration.dailyArchiveMl?.[todayKey] ?? 0;
  const logged = (hydration.logs ?? [])
    .filter((entry) => entry.dateKey === todayKey)
    .reduce((sum, entry) => sum + (Number.isFinite(entry.amountMl) ? entry.amountMl : 0), 0);
  return Math.max(0, Math.round(archived + logged));
}

export function computeHydrationVitality(
  progressPct: number,
  isDecreasing = false
): HydrationVitality {
  if (isDecreasing || progressPct < 25) return "dehydrated";
  if (progressPct < 55) return "thirsty";
  if (progressPct < 80) return "steady";
  if (progressPct < 100) return "hydrated";
  return "blooming";
}

/**
 * Calm-first visual state for UI Spirit guardians: keeps fresh morning starts cheerful
 * and reserves drowsy/thirsty cues for overdue break check-ins, downward drags, or
 * prolonged study stretches without water.
 */
export function computeSpiritDisplayVitality(
  hydration: HydrationState,
  progressPct: number,
  options?: {
    reminderDue?: boolean;
    isDecreasing?: boolean;
  }
): HydrationVitality {
  if (options?.isDecreasing) return "dehydrated";
  if (progressPct >= 100) return "blooming";
  if (
    options?.reminderDue ||
    ((hydration.focusSecondsSinceLastSip || 0) >= 15 * 60 && progressPct < 25)
  ) {
    return "dehydrated";
  }
  return "hydrated";
}

function collectWaterTotalsByDate(hydration: HydrationState): Map<string, number> {
  const byDay = new Map<string, number>();
  for (const [day, ml] of Object.entries(hydration.dailyArchiveMl ?? {})) {
    if (ml > 0) byDay.set(day, (byDay.get(day) ?? 0) + ml);
  }
  for (const entry of hydration.logs ?? []) {
    if (entry?.dateKey) {
      byDay.set(
        entry.dateKey,
        Math.max(0, (byDay.get(entry.dateKey) ?? 0) + (Number.isFinite(entry.amountMl) ? entry.amountMl : 0))
      );
    }
  }
  return byDay;
}

export function computeCompletedGoalDates(
  hydration: HydrationState,
  todayKey: string
): string[] {
  const goalMl = clampHydrationGoalMl(hydration.dailyGoalMl);
  const dates = new Set<string>(
    (hydration.completedGoalDates ?? []).filter((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d))
  );
  const byDay = collectWaterTotalsByDate(hydration);

  for (const [day, ml] of byDay.entries()) {
    if (day !== todayKey && ml >= goalMl && /^\d{4}-\d{2}-\d{2}$/.test(day)) {
      dates.add(day);
    }
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(todayKey)) {
    const todayMl = getTodayHydrationMl(hydration, todayKey);
    if (todayMl >= goalMl) {
      dates.add(todayKey);
    } else {
      dates.delete(todayKey);
    }
  }

  return Array.from(dates).sort().slice(-365);
}

export function computeHydrationXpAndStreak(
  hydration: HydrationState,
  goalDates: string[],
  todayKey: string
): {
  totalDewXp: number;
  todayXp: number;
  spiritLevel: number;
  nextLevelTotalXp: number;
  hydrationStreakDays: number;
} {
  const goalMl = clampHydrationGoalMl(hydration.dailyGoalMl);
  const byDay = collectWaterTotalsByDate(hydration);
  let totalDewXp = 0;

  for (const [day, ml] of byDay.entries()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || ml <= 0) continue;
    totalDewXp += Math.round(Math.min(1.5, ml / Math.max(1, goalMl)) * 100);
  }
  // Ensure historical completedGoalDates without raw ml still contribute baseline 100 Dew XP
  for (const gDay of goalDates) {
    if (!byDay.has(gDay)) {
      totalDewXp += 100;
    }
  }

  const todayMl = getTodayHydrationMl(hydration, todayKey);
  const todayXp = Math.round(Math.min(1.5, todayMl / Math.max(1, goalMl)) * 100);
  const spiritLevel = Math.min(99, 1 + Math.floor(Math.sqrt(totalDewXp / 120)));
  const nextLevelTotalXp = spiritLevel * spiritLevel * 120;

  let hydrationStreakDays = 0;
  if (/^\d{4}-\d{2}-\d{2}$/.test(todayKey) && goalDates.length > 0) {
    const goalSet = new Set(goalDates);
    const [y, m, d] = todayKey.split("-").map(Number);
    const cursor = new Date(y!, (m ?? 1) - 1, d ?? 1);
    const toKey = (dt: Date) =>
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(
        dt.getDate()
      ).padStart(2, "0")}`;

    for (let i = 0; i < 3650; i += 1) {
      const k = toKey(cursor);
      if (goalSet.has(k)) {
        hydrationStreakDays += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
  }

  return {
    totalDewXp,
    todayXp,
    spiritLevel,
    nextLevelTotalXp,
    hydrationStreakDays,
  };
}

export function pickValidCosmetic(
  val: unknown,
  unlockedIds: WaterSpiritId[]
): CosmeticThemeId {
  if (val === "none") return "none";
  if (isWaterSpiritId(val) && unlockedIds.includes(val)) return val;
  return "none";
}

export interface HydrationAccessOptions {
  unlockAll?: boolean;
}

export function reconcileHydrationGoalProgress(
  hydration: HydrationState,
  todayKey: string,
  options?: HydrationAccessOptions
): HydrationState {
  const goalDates = computeCompletedGoalDates(hydration, todayKey);
  const unlocked = options?.unlockAll
    ? WATER_SPIRIT_CATALOG.map((s) => s.id)
    : WATER_SPIRIT_CATALOG.filter(
        (s) => goalDates.length >= s.unlockGoalsNeeded
      ).map((s) => s.id);
  const currentSpirit = isWaterSpiritId(hydration.activeSpiritId)
    ? hydration.activeSpiritId
    : "oak-dryad";
  const safeSpirit = unlocked.includes(currentSpirit) ? currentSpirit : "oak-dryad";
  return {
    ...hydration,
    activeSpiritId: safeSpirit,
    completedGoalDates: goalDates,
    avatarFrameId: pickValidCosmetic(hydration.avatarFrameId, unlocked),
    bannerId: pickValidCosmetic(hydration.bannerId, unlocked),
    profileEffectId: pickValidCosmetic(hydration.profileEffectId, unlocked),
  };
}

export interface HydrationMetrics {
  todayMl: number;
  goalMl: number;
  vesselMl: number;
  progressPct: number;
  rawPct: number;
  completedBottles: number;
  goalBottles: number;
  currentBottleMl: number;
  currentBottlePct: number;
  remainingMl: number;
  lastSipAtMs: number | null;
  totalGoalsCompleted: number;
  completedGoalDates: string[];
  unlockedSpiritIds: WaterSpiritId[];
  activeSpirit: WaterSpiritSpec;
  nextLockedSpirit: { spirit: WaterSpiritSpec; goalsRemaining: number } | null;
  evolutionStage: 1 | 2 | 3;
  evolutionTitle: string;
  vitality: HydrationVitality;
  totalDewXp: number;
  todayXp: number;
  spiritLevel: number;
  nextLevelTotalXp: number;
  hydrationStreakDays: number;
  avatarFrameId: CosmeticThemeId;
  bannerId: CosmeticThemeId;
  profileEffectId: CosmeticThemeId;
}

export function computeHydrationMetrics(
  hydration: HydrationState,
  todayKey: string,
  options?: HydrationAccessOptions
): HydrationMetrics {
  const goalMl = clampHydrationGoalMl(hydration.dailyGoalMl);
  const vesselMl = clampVesselSizeMl(hydration.vesselSizeMl);
  const todayMl = getTodayHydrationMl(hydration, todayKey);
  const rawPct = goalMl > 0 ? Math.round((todayMl / goalMl) * 100) : 0;
  const progressPct = Math.max(0, Math.min(100, rawPct));
  const completedBottles = Math.floor(todayMl / vesselMl);
  const goalBottles = Number((goalMl / vesselMl).toFixed(1));
  const remainder = todayMl % vesselMl;
  const currentBottleMl = todayMl > 0 && remainder === 0 ? vesselMl : remainder;
  const currentBottlePct = Math.max(
    0,
    Math.min(100, Math.round((currentBottleMl / vesselMl) * 100))
  );
  const remainingMl = Math.max(0, goalMl - todayMl);
  const positiveTodayLogs = (hydration.logs ?? []).filter(
    (entry) => entry.amountMl > 0
  );
  const lastSipAtMs =
    positiveTodayLogs.length > 0
      ? positiveTodayLogs[positiveTodayLogs.length - 1]!.atMs
      : null;

  const completedGoalDates = computeCompletedGoalDates(hydration, todayKey);
  const totalGoalsCompleted = completedGoalDates.length;
  const unlockedSpiritIds = options?.unlockAll
    ? WATER_SPIRIT_CATALOG.map((s) => s.id)
    : WATER_SPIRIT_CATALOG.filter(
        (s) => totalGoalsCompleted >= s.unlockGoalsNeeded
      ).map((s) => s.id);

  const requestedSpirit = isWaterSpiritId(hydration.activeSpiritId)
    ? hydration.activeSpiritId
    : "oak-dryad";
  const resolvedSpiritId = unlockedSpiritIds.includes(requestedSpirit)
    ? requestedSpirit
    : "oak-dryad";
  const activeSpirit = getWaterSpiritSpec(resolvedSpiritId);

  const nextSpec =
    WATER_SPIRIT_CATALOG.find((s) => !unlockedSpiritIds.includes(s.id)) ?? null;
  const nextLockedSpirit = nextSpec
    ? {
        spirit: nextSpec,
        goalsRemaining: Math.max(1, nextSpec.unlockGoalsNeeded - totalGoalsCompleted),
      }
    : null;

  const evolutionStage: 1 | 2 | 3 =
    totalGoalsCompleted >= 5 || rawPct >= 125
      ? 3
      : totalGoalsCompleted >= 2 || rawPct >= 100
      ? 2
      : 1;
  const evolutionTitle = activeSpirit.stageTitles[evolutionStage - 1];
  const vitality = computeHydrationVitality(progressPct);
  const xpAndStreak = computeHydrationXpAndStreak(hydration, completedGoalDates, todayKey);

  return {
    todayMl,
    goalMl,
    vesselMl,
    progressPct,
    rawPct,
    completedBottles,
    goalBottles,
    currentBottleMl,
    currentBottlePct,
    remainingMl,
    lastSipAtMs,
    totalGoalsCompleted,
    completedGoalDates,
    unlockedSpiritIds,
    activeSpirit,
    nextLockedSpirit,
    evolutionStage,
    evolutionTitle,
    vitality,
    ...xpAndStreak,
    avatarFrameId: pickValidCosmetic(hydration.avatarFrameId, unlockedSpiritIds),
    bannerId: pickValidCosmetic(hydration.bannerId, unlockedSpiritIds),
    profileEffectId: pickValidCosmetic(hydration.profileEffectId, unlockedSpiritIds),
  };
}

export function formatWaterVolume(
  ml: number,
  unit: HydrationState["unit"] = "ml",
  compact = false
): string {
  const safeMl = Math.max(0, Math.round(ml));
  if (unit === "oz") {
    const oz = Math.round(safeMl / ML_PER_FL_OZ);
    return `${oz} oz`;
  }
  if (safeMl >= 1000) {
    const liters = safeMl / 1000;
    const formatted =
      Number.isInteger(liters) ? `${liters}.0` : liters.toFixed(compact ? 1 : 2).replace(/0$/, "");
    return `${formatted} L`;
  }
  return `${safeMl} ml`;
}

export function applyHydrationDelta(
  hydration: HydrationState,
  deltaMl: number,
  todayKey: string,
  source: HydrationLogEntry["source"],
  nowMs = Date.now(),
  options?: HydrationAccessOptions
): HydrationState {
  const safeDelta = Math.round(deltaMl);
  if (safeDelta === 0) return hydration;

  const currentTodayMl = getTodayHydrationMl(hydration, todayKey);
  const targetTodayMl = Math.max(0, Math.min(8000, currentTodayMl + safeDelta));
  const actualDelta = targetTodayMl - currentTodayMl;
  if (actualDelta === 0) return hydration;

  const entry: HydrationLogEntry = {
    id: `w-${nowMs.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    dateKey: todayKey,
    atMs: nowMs,
    amountMl: actualDelta,
    source,
  };

  const nextRaw: HydrationState = {
    ...hydration,
    logs: [...(hydration.logs ?? []), entry],
    focusSecondsSinceLastSip:
      actualDelta >= 50 ? 0 : hydration.focusSecondsSinceLastSip,
    lastReminderAtMs: actualDelta >= 50 ? null : hydration.lastReminderAtMs,
    snoozedUntilMs: actualDelta >= 50 ? null : hydration.snoozedUntilMs,
  };
  return reconcileHydrationGoalProgress(nextRaw, todayKey, options);
}

export function setTodayHydrationTargetMl(
  hydration: HydrationState,
  targetMl: number,
  todayKey: string,
  source: HydrationLogEntry["source"],
  nowMs = Date.now(),
  options?: HydrationAccessOptions
): { nextState: HydrationState; deltaMl: number } {
  const clampedTarget = Math.max(0, Math.min(8000, Math.round(targetMl / 25) * 25));
  const currentTodayMl = getTodayHydrationMl(hydration, todayKey);
  const deltaMl = clampedTarget - currentTodayMl;
  if (deltaMl === 0) {
    return { nextState: hydration, deltaMl: 0 };
  }
  return {
    nextState: applyHydrationDelta(hydration, deltaMl, todayKey, source, nowMs, options),
    deltaMl,
  };
}

export function foldExcessHydrationLogs(
  logs: HydrationLogEntry[],
  existingArchive: Record<string, number> | undefined,
  keepRecentCount: number
): { logs: HydrationLogEntry[]; dailyArchiveMl: Record<string, number> } {
  if (logs.length <= keepRecentCount) {
    return { logs, dailyArchiveMl: { ...(existingArchive ?? {}) } };
  }
  const splitIdx = logs.length - keepRecentCount;
  const archived = logs.slice(0, splitIdx);
  const kept = logs.slice(splitIdx);
  const nextArchive: Record<string, number> = { ...(existingArchive ?? {}) };
  for (const item of archived) {
    if (!item?.dateKey) continue;
    nextArchive[item.dateKey] = Math.max(
      0,
      Math.round((nextArchive[item.dateKey] ?? 0) + (item.amountMl || 0))
    );
  }
  return { logs: kept, dailyArchiveMl: nextArchive };
}

const VALID_VESSEL_STYLES = new Set<HydrationVesselStyle>([
  "bottle",
  "plant",
  "tumbler",
  "teacup",
  "bowl",
  "flask",
]);
const VALID_LIQUID_THEMES = new Set<HydrationLiquidTheme>([
  "sky",
  "matcha",
  "sakura",
  "amber",
  "lavender",
  "accent",
]);
const VALID_INK_TONES = new Set<HydrationState["inkTone"]>(["auto", "chalk", "ink"]);

function pickValidVessel(val: unknown): HydrationVesselStyle | undefined {
  return typeof val === "string" && VALID_VESSEL_STYLES.has(val as HydrationVesselStyle)
    ? (val as HydrationVesselStyle)
    : undefined;
}

function pickValidLiquid(val: unknown): HydrationLiquidTheme | undefined {
  return typeof val === "string" && VALID_LIQUID_THEMES.has(val as HydrationLiquidTheme)
    ? (val as HydrationLiquidTheme)
    : undefined;
}

function pickValidInk(val: unknown): HydrationState["inkTone"] | undefined {
  return typeof val === "string" && VALID_INK_TONES.has(val as HydrationState["inkTone"])
    ? (val as HydrationState["inkTone"])
    : undefined;
}

function pickValidSpirit(val: unknown): WaterSpiritId | undefined {
  return isWaterSpiritId(val) ? val : undefined;
}

function pickRawCosmetic(val: unknown): CosmeticThemeId | undefined {
  if (val === "none" || isWaterSpiritId(val)) return val;
  return undefined;
}

function cosmeticFreshnessScore(h: HydrationState): number {
  if (typeof h.cosmeticsUpdatedAtMs === "number" && Number.isFinite(h.cosmeticsUpdatedAtMs) && h.cosmeticsUpdatedAtMs > 0) {
    return h.cosmeticsUpdatedAtMs;
  }
  const hasCustom =
    (Boolean(h.activeSpiritId) && h.activeSpiritId !== DEFAULT_HYDRATION_STATE.activeSpiritId) ||
    (Boolean(h.avatarFrameId) && h.avatarFrameId !== "none") ||
    (Boolean(h.bannerId) && h.bannerId !== "none");
  return hasCustom ? 1 : 0;
}

export function mergeHydrationStates(
  remote?: HydrationState,
  local?: HydrationState
): HydrationState {
  const r = remote ?? DEFAULT_HYDRATION_STATE;
  const l = local ?? DEFAULT_HYDRATION_STATE;
  const byId = new Map<string, HydrationLogEntry>();
  for (const entry of r.logs ?? []) {
    if (entry && typeof entry.id === "string") byId.set(entry.id, entry);
  }
  for (const entry of l.logs ?? []) {
    if (entry && typeof entry.id === "string") byId.set(entry.id, entry);
  }
  const mergedLogs = Array.from(byId.values()).sort(
    (a, b) => (a.atMs || 0) - (b.atMs || 0)
  );
  const mergedArchive: Record<string, number> = { ...(r.dailyArchiveMl ?? {}) };
  for (const [day, ml] of Object.entries(l.dailyArchiveMl ?? {})) {
    if (typeof ml === "number" && Number.isFinite(ml)) {
      mergedArchive[day] = Math.max(mergedArchive[day] ?? 0, ml);
    }
  }
  const mergedGoalDates = Array.from(
    new Set([...(r.completedGoalDates ?? []), ...(l.completedGoalDates ?? [])])
  )
    .filter((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort()
    .slice(-365);

  const preferRemoteCosmetics = cosmeticFreshnessScore(r) > cosmeticFreshnessScore(l);
  const cosFirst = preferRemoteCosmetics ? r : l;
  const cosSecond = preferRemoteCosmetics ? l : r;
  const latestCosTs = Math.max(
    typeof l.cosmeticsUpdatedAtMs === "number" && Number.isFinite(l.cosmeticsUpdatedAtMs)
      ? l.cosmeticsUpdatedAtMs
      : 0,
    typeof r.cosmeticsUpdatedAtMs === "number" && Number.isFinite(r.cosmeticsUpdatedAtMs)
      ? r.cosmeticsUpdatedAtMs
      : 0
  );

  return {
    ...DEFAULT_HYDRATION_STATE,
    ...r,
    ...l,
    dailyGoalMl: clampHydrationGoalMl(l.dailyGoalMl ?? r.dailyGoalMl),
    vesselSizeMl: clampVesselSizeMl(l.vesselSizeMl ?? r.vesselSizeMl),
    vesselStyle:
      pickValidVessel(l.vesselStyle) ??
      pickValidVessel(r.vesselStyle) ??
      DEFAULT_HYDRATION_STATE.vesselStyle,
    liquidTheme:
      pickValidLiquid(l.liquidTheme) ??
      pickValidLiquid(r.liquidTheme) ??
      DEFAULT_HYDRATION_STATE.liquidTheme,
    inkTone:
      pickValidInk(l.inkTone) ??
      pickValidInk(r.inkTone) ??
      DEFAULT_HYDRATION_STATE.inkTone,
    activeSpiritId:
      pickValidSpirit(cosFirst.activeSpiritId) ??
      pickValidSpirit(cosSecond.activeSpiritId) ??
      DEFAULT_HYDRATION_STATE.activeSpiritId,
    avatarFrameId:
      pickRawCosmetic(cosFirst.avatarFrameId) ??
      pickRawCosmetic(cosSecond.avatarFrameId) ??
      "none",
    bannerId:
      pickRawCosmetic(cosFirst.bannerId) ??
      pickRawCosmetic(cosSecond.bannerId) ??
      "none",
    profileEffectId:
      pickRawCosmetic(cosFirst.profileEffectId) ??
      pickRawCosmetic(cosSecond.profileEffectId) ??
      "none",
    ...(latestCosTs > 0 ? { cosmeticsUpdatedAtMs: latestCosTs } : {}),
    completedGoalDates: mergedGoalDates,
    logs: mergedLogs,
    dailyArchiveMl: mergedArchive,
  };
}

export interface HydrationFocusCorrelation {
  daysTracked: number;
  goalHitDays: number;
  avgFocusOnHydratedDaysMin: number | null;
  avgFocusOnLowDaysMin: number | null;
  hydratedDayCount: number;
  lowDayCount: number;
}

export function computeHydrationFocusCorrelation(
  hydration: HydrationState,
  logs: StudySessionLog[],
  dailyArchive?: Record<string, { seconds: number; sessions: number }>
): HydrationFocusCorrelation {
  const waterByDay = new Map<string, number>();
  for (const [day, ml] of Object.entries(hydration.dailyArchiveMl ?? {})) {
    if (ml > 0) waterByDay.set(day, (waterByDay.get(day) ?? 0) + ml);
  }
  for (const item of hydration.logs ?? []) {
    if (item?.dateKey) {
      waterByDay.set(
        item.dateKey,
        Math.max(0, (waterByDay.get(item.dateKey) ?? 0) + item.amountMl)
      );
    }
  }

  const focusByDay = new Map<string, number>();
  if (dailyArchive) {
    for (const [day, entry] of Object.entries(dailyArchive)) {
      if (entry?.seconds > 0) {
        focusByDay.set(day, (focusByDay.get(day) ?? 0) + entry.seconds);
      }
    }
  }
  for (const log of logs) {
    focusByDay.set(
      log.dateKey,
      (focusByDay.get(log.dateKey) ?? 0) + log.durationSeconds
    );
  }

  const thresholdMl = Math.max(800, Math.round(hydration.dailyGoalMl * 0.7));
  let goalHitDays = 0;
  let hydratedFocusSec = 0;
  let hydratedCount = 0;
  let lowFocusSec = 0;
  let lowCount = 0;

  for (const [day, ml] of waterByDay.entries()) {
    if (ml >= hydration.dailyGoalMl) goalHitDays += 1;
    const fSec = focusByDay.get(day) ?? 0;
    if (fSec < 300) continue;
    if (ml >= thresholdMl) {
      hydratedFocusSec += fSec;
      hydratedCount += 1;
    } else {
      lowFocusSec += fSec;
      lowCount += 1;
    }
  }

  return {
    daysTracked: waterByDay.size,
    goalHitDays,
    avgFocusOnHydratedDaysMin:
      hydratedCount > 0 ? Math.round(hydratedFocusSec / hydratedCount / 60) : null,
    avgFocusOnLowDaysMin:
      lowCount > 0 ? Math.round(lowFocusSec / lowCount / 60) : null,
    hydratedDayCount: hydratedCount,
    lowDayCount: lowCount,
  };
}
