export type TimerMode = "marathon" | "pomodoro" | "flowtime" | "stopwatch";

export type TimerPhase = "focus" | "short-break" | "long-break";

export type TimerVisualStyle =
  | "companion-ring"
  | "precision-arc"
  | "flocus-hero"
  | "editorial-flip"
  | "horizon-minimal";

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
  | "quote";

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
}

export interface WidgetLayoutItem {
  id: string;
  kind: WidgetKind;
  title: string;
  visible: boolean;
  xPct: number;
  yPct: number;
  width: number;
  height: number;
  zIndex: number;
  sizePreset: SizePreset;
  locked: boolean;
  appearance?: WidgetAppearance;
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
  version: 1;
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
  background: BackgroundSettings;
  clockConfigs: ClockConfig[];
  batterySettings: BatterySettings;
  widgets: WidgetLayoutItem[];
  showReelsGuide: boolean;
  snapToGrid: boolean;
}

export interface StudioPersistedState {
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
  background: BackgroundSettings;
  sound: SoundSettings;
  clockConfigs: ClockConfig[];
  batterySettings: BatterySettings;
  widgets: WidgetLayoutItem[];
  tasks: TaskItem[];
  activeTaskId: string | null;
  science: SciencePlanState;
  notesText: string;
  quotes: string[];
  activeQuoteIndex: number;
  logs: StudySessionLog[];
  /** Compact YYYY-MM-DD rollups for older logs folded out of raw logs (>300). */
  dailyArchive?: Record<string, { seconds: number; sessions: number }>;
  dailyGoalMinutes: number;
  showReelsGuide: boolean;
  snapToGrid: boolean;
  runtime: {
    phase: TimerPhase;
    running: boolean;
    startedAtMs: number | null;
    accumulatedElapsedMs: number;
    targetDurationMs: number;
    pomodoroCycle: number;
    lastCheckpointHour: number;
  };
}
