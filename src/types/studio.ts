export type TimerMode = "marathon" | "pomodoro" | "flowtime" | "stopwatch";

export type TimerPhase = "focus" | "short-break" | "long-break";

export type TimerVisualStyle =
  | "companion-ring"
  | "precision-arc"
  | "flocus-hero"
  | "editorial-flip"
  | "horizon-minimal";

export type WaterSpiritId =
  | "oak-dryad"
  | "shark-cat"
  | "star-bunny"
  | "bonsai-frog"
  | "ember-dragon"
  | "grove-serpent"
  | "mist-kirin"
  | "ocean-whale";

export type CosmeticThemeId = "none" | WaterSpiritId;

export type CompanionId =
  | "cat"
  | "dog"
  | "fox"
  | "panda"
  | "totoro"
  | "raccoon"
  | "shimeji"
  | "miku"
  | "custom";

export type CompanionState =
  | "focus"
  | "break"
  | "paused"
  | "loading"
  | "error"
  | "empty"
  | "celebrate";

export type ClockFormat = "12h" | "24h";
export type ClockVisualStyle = "editorial" | "digital" | "analog" | "flip";

export type FontChoiceId =
  | "flocus-modern"
  | "maiky-retro"
  | "editorial-serif"
  | "jakarta-clean"
  | "digital-mono"
  | "custom-uploaded";

export type StudioThemeId =
  | "kyoto-dusk"
  | "warm-library"
  | "matcha-linen"
  | "midnight-slate"
  | "portfolio-cyber";

export type CanvasSceneId =
  | "sunset-selfie-cat"
  | "sleepy-doorcam-cat"
  | "peeping-kitten"
  | "four-cats-gang"
  | "snowy-leopard-paw"
  | "dancing-night-cat"
  | "sakura-leopard-paw"
  | "nightvision-beer-cat"
  | "kyoto-cafe"
  | "kyoto-dusk-river"
  | "reading-room"
  | "forest-mist"
  | "ryoanji-garden"
  | "pixel-library"
  | "pixel-winter";

export type BackgroundKind =
  | "scene"
  | "uploaded-media"
  | "media-url"
  | "youtube"
  | "solid";

export type WidgetKind =
  | "timer"
  | "clock"
  | "battery"
  | "companion"
  | "study-anchor"
  | "tasks"
  | "sound"
  | "stats"
  | "notes"
  | "quote"
  | "hydration";

export type HydrationUnit = "ml" | "oz";

export type HydrationVesselStyle =
  | "bottle"
  | "plant"
  | "tumbler"
  | "teacup"
  | "bowl"
  | "flask";

export type HydrationLiquidTheme =
  | "sky"
  | "matcha"
  | "sakura"
  | "amber"
  | "lavender"
  | "accent";

export type HydrationInkTone = "auto" | "chalk" | "ink";

export type HydrationVitality =
  | "dehydrated"
  | "thirsty"
  | "steady"
  | "hydrated"
  | "blooming";

export interface HydrationShiftEvent {
  id: number;
  direction: "up" | "down" | "bloom";
  deltaMl: number;
  atMs: number;
}

export interface HydrationLogEntry {
  id: string;
  dateKey: string;
  atMs: number;
  amountMl: number;
  source: "bottle-drag" | "quick-sip" | "break-prompt" | "manual";
}

export type SideCompanionProgressStyle =
  | "minimal-bar"
  | "aura-glow"
  | "circular"
  | "pct-only";

export interface HydrationState {
  dailyGoalMl: number;
  vesselSizeMl: number;
  vesselStyle: HydrationVesselStyle;
  liquidTheme: HydrationLiquidTheme;
  inkTone: HydrationInkTone;
  unit: HydrationUnit;
  remindersEnabled: boolean;
  chimeOnReminder: boolean;
  intervalMinutes: number;
  sipPresetMl: number;
  showSideCompanion?: boolean;
  sideProgressStyle?: SideCompanionProgressStyle;
  spiritAtmosphereEnabled?: boolean;
  logs: HydrationLogEntry[];
  dailyArchiveMl: Record<string, number>;
  lastReminderAtMs: number | null;
  snoozedUntilMs: number | null;
  focusSecondsSinceLastSip: number;
  activeSpiritId?: WaterSpiritId;
  completedGoalDates?: string[];
  avatarFrameId?: CosmeticThemeId;
  bannerId?: CosmeticThemeId;
  profileEffectId?: CosmeticThemeId;
  cosmeticsUpdatedAtMs?: number;
}

export type BatteryVisualStyle = "minimal" | "pill" | "bar";

export interface BatterySettings {
  style: BatteryVisualStyle;
  showPercentage: boolean;
  showChargingState: boolean;
  showTimeRemaining: boolean;
  showChargeRate: boolean;
  lowThresholdPct: number;
}

export type SizePreset = "S" | "M" | "L" | "XL" | "custom";

export type WidgetRadiusPreset = "sharp" | "soft" | "rounded" | "pill";

export interface WidgetAppearance {
  bgOpacity: number;      // 0..0.95
  bgBlurPx: number;       // 0..28
  borderOpacity: number;  // 0..0.5
  textOpacity: number;    // 0.45..1
  radius: WidgetRadiusPreset;
  tintColor: string;      // "" = theme default, or hex
  paperMode?: boolean;    // tactile sketchbook grain + ink edge treatment
}

export interface WidgetMobileOverride {
  /** Normalized horizontal center [0..1] on mobile viewports (<768px). */
  x: number;
  /** Normalized vertical center [0..1] on mobile viewports (<768px). */
  y: number;
  width: number;
  height: number;
  visible?: boolean;
}

export interface WidgetLayoutItem {
  id: string;
  kind: WidgetKind;
  title: string;
  /** Optional minimal title badge shown on the widget itself when enabled. */
  showTitle?: boolean;
  visible: boolean;
  /**
   * Normalized canvas center X coordinate (0.5 = exact horizontal center of usable stage).
   */
  x: number;
  /**
   * Normalized canvas center Y coordinate (0.5 = exact vertical center of usable stage).
   */
  y: number;
  /** Legacy v1 top-left percentage fields retained optional solely for migration safety. */
  xPct?: number;
  yPct?: number;
  width: number;
  height: number;
  zIndex: number;
  sizePreset: SizePreset;
  locked: boolean;
  appearance?: WidgetAppearance;
  /** Separate responsive override edited on compact/mobile viewports without mutating desktop layout. */
  mobile?: WidgetMobileOverride;
}

export interface ClockConfig {
  id: string;
  label: string;
  format: ClockFormat;
  style: ClockVisualStyle;
  showSeconds: boolean;
  showDate: boolean;
  timeZone: string;
}

export interface TimerSettings {
  mode: TimerMode;
  visualStyle: TimerVisualStyle;
  marathonDurationSeconds: number;
  pomodoroFocusMinutes: number;
  pomodoroShortBreakMinutes: number;
  pomodoroLongBreakMinutes: number;
  pomodoroLongBreakEvery: number;
  flowtimeBreakRatio: number;
  autoStartNext: boolean;
  hourlyCheckpointNudge: boolean;
  showMillisecondsInRing: boolean;
}

export interface TimerRuntimeState {
  phase: TimerPhase;
  running: boolean;
  startedAtMs: number | null;
  accumulatedElapsedMs: number;
  targetDurationMs: number;
  pomodoroCycle: number;
  lastCheckpointHour: number;
}

export interface TimerInstanceConfig {
  id: string;
  settings: TimerSettings;
  subject: string;
  /** Non-study timers (e.g. Sleep Countdown, Rest Timer) chime normally without crediting study logs/leaderboard. */
  countsTowardStudy: boolean;
  runtime: TimerRuntimeState;
}

export interface BackgroundSettings {
  kind: BackgroundKind;
  sceneId: CanvasSceneId;
  uploadedAssetId: string | null;
  mediaUrl: string;
  mediaUrlIsVideo: boolean;
  youtubeUrl: string;
  solidColor: string;
  dimOpacity: number;
  blurPx: number;
  warmthFilter: number;
}

export interface SoundChannelLevels {
  rain: number;
  cafe: number;
  fireplace: number;
  brownNoise: number;
  keyboard: number;
  night: number;
}

export type ChimeSoundId = "singing-bowl" | "soft-bell" | "harmonic" | "none";

export interface SoundSettings {
  muted: boolean;
  masterVolume: number;
  channels: SoundChannelLevels;
  chime: ChimeSoundId;
  customAudioAssetId: string | null;
  customAudioVolume: number;
  customAudioPlaying: boolean;
}

export interface TaskSubtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  priority: "high" | "medium" | "low";
  estimatedPomos: number;
  completedPomos: number;
  completed: boolean;
  subtasks: TaskSubtask[];
  createdAt: number;
}

export interface StudySessionLog {
  id: string;
  dateKey: string;
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  mode: TimerMode;
  subject: string;
  recallNote?: string;
  zeigarnikHook?: string;
}

export interface SciencePlanState {
  currentSubject: string;
  ifTrigger: string;
  thenAction: string;
  zeigarnikHook: string;
  promptRecallOnComplete: boolean;
}

export interface MediaAssetMeta {
  id: string;
  kind: "background" | "companion" | "audio";
  name: string;
  mimeType: string;
  size: number;
  createdAt: number;
}

export interface CustomFontMeta {
  id: string;
  name: string;
  fileName: string;
  formatHint: string;
  size: number;
  createdAt: number;
}

export interface StudioSceneSnapshot {
  version: 1 | 2;
  name: string;
  themeId: StudioThemeId;
  fontChoice: FontChoiceId;
  companionId: CompanionId;
  activeCompanions: CompanionId[];
  followCursor: boolean;
  showCompanionBiomes: boolean;
  allowWidgetNudging: boolean;
  companionDialogueOpacity: number;
  customCompanionAssetId: string | null;
  timerSettings: TimerSettings;
  timers?: Record<string, TimerInstanceConfig>;
  background: BackgroundSettings;
  clockConfigs: ClockConfig[];
  batterySettings: BatterySettings;
  widgets: WidgetLayoutItem[];
  snapToGrid: boolean;
}

export interface StudioPersistedState {
  layoutVersion?: number;
  themeId: StudioThemeId;
  fontChoice: FontChoiceId;
  companionId: CompanionId;
  activeCompanions: CompanionId[];
  followCursor: boolean;
  showCompanionBiomes: boolean;
  allowWidgetNudging: boolean;
  companionDialogueOpacity: number;
  customCompanionAssetId: string | null;
  timerSettings: TimerSettings;
  /** Multi-instance timer map keyed by widget.id (`timer` holds the primary default). */
  timers: Record<string, TimerInstanceConfig>;
  background: BackgroundSettings;
  sound: SoundSettings;
  clockConfigs: ClockConfig[];
  batterySettings: BatterySettings;
  widgets: WidgetLayoutItem[];
  tasks: TaskItem[];
  activeTaskId: string | null;
  science: SciencePlanState;
  notesText: string;
  /** Per-widget scratchpad text keyed by widget.id (legacy notes widget reads notesText). */
  notesByWidget?: Record<string, string>;
  quotes: string[];
  activeQuoteIndex: number;
  /** Per-widget quote deck overrides keyed by widget.id. */
  quotesByWidget?: Record<string, { quotes: string[]; activeIndex: number }>;
  logs: StudySessionLog[];
  /** Compact YYYY-MM-DD rollups for older logs folded out of raw logs (>420). */
  dailyArchive?: Record<string, { seconds: number; sessions: number }>;
  dailyGoalMinutes: number;
  /** Persistent Smart Snapping toggle (true by default). */
  snapToGrid: boolean;
  /** Break-aware hydration goal, logs, and interactive vessel preferences. */
  hydration?: HydrationState;
  runtime: TimerRuntimeState;
}
