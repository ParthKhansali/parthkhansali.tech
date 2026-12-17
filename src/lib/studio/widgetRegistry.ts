import {
  findSmartWidgetPlacement,
  isMobileStage,
  type StageDimensions,
} from "@/lib/studio/canvasCoords";
import type {
  ClockConfig,
  TimerInstanceConfig,
  TimerSettings,
  WidgetKind,
  WidgetLayoutItem,
} from "@/types/studio";

export interface WidgetBlueprint {
  templateId: string;
  kind: WidgetKind;
  category: "timer" | "clock" | "utility";
  title: string;
  description: string;
  defaultWidth: number;
  defaultHeight: number;
  allowMultiple: boolean;
  timerPreset?: {
    settings: Partial<TimerSettings>;
    subject: string;
    countsTowardStudy: boolean;
  };
  clockPreset?: Partial<ClockConfig>;
}

export const WIDGET_BLUEPRINTS: WidgetBlueprint[] = [
  {
    templateId: "timer-pomodoro",
    kind: "timer",
    category: "timer",
    title: "Pomodoro Timer",
    description: "50m focus / 10m break cycle",
    defaultWidth: 460,
    defaultHeight: 420,
    allowMultiple: true,
    timerPreset: {
      settings: { mode: "pomodoro", visualStyle: "companion-ring", pomodoroFocusMinutes: 50, pomodoroShortBreakMinutes: 10 },
      subject: "Study Block",
      countsTowardStudy: true,
    },
  },
  {
    templateId: "timer-countdown",
    kind: "timer",
    category: "timer",
    title: "Session Countdown",
    description: "Custom duration or marathon timer",
    defaultWidth: 440,
    defaultHeight: 400,
    allowMultiple: true,
    timerPreset: {
      settings: { mode: "marathon", visualStyle: "precision-arc", marathonDurationSeconds: 3600 },
      subject: "Deep Work Countdown",
      countsTowardStudy: true,
    },
  },
  {
    templateId: "timer-flowtime",
    kind: "timer",
    category: "timer",
    title: "Flowtime Timer",
    description: "Count up + earned break ratio",
    defaultWidth: 440,
    defaultHeight: 400,
    allowMultiple: true,
    timerPreset: {
      settings: { mode: "flowtime", visualStyle: "flocus-hero" },
      subject: "Deep Flow",
      countsTowardStudy: true,
    },
  },
  {
    templateId: "timer-stopwatch",
    kind: "timer",
    category: "timer",
    title: "Study Stopwatch",
    description: "Open elapsed time counter",
    defaultWidth: 380,
    defaultHeight: 300,
    allowMultiple: true,
    timerPreset: {
      settings: { mode: "stopwatch", visualStyle: "flocus-hero" },
      subject: "Open Practice",
      countsTowardStudy: true,
    },
  },
  {
    templateId: "timer-sleep",
    kind: "timer",
    category: "timer",
    title: "Sleep / Break Timer",
    description: "Personal rest countdown (non-study)",
    defaultWidth: 340,
    defaultHeight: 280,
    allowMultiple: true,
    timerPreset: {
      settings: { mode: "marathon", visualStyle: "flocus-hero", marathonDurationSeconds: 8 * 3600 },
      subject: "Sleep Countdown",
      countsTowardStudy: false,
    },
  },
  {
    templateId: "clock-digital",
    kind: "clock",
    category: "clock",
    title: "Digital Clock",
    description: "Local wall time with seconds & date",
    defaultWidth: 240,
    defaultHeight: 86,
    allowMultiple: true,
    clockPreset: { label: "Local Time", format: "12h", style: "digital", timeZone: "local" },
  },
  {
    templateId: "clock-world",
    kind: "clock",
    category: "clock",
    title: "World Time Clock",
    description: "London / Tokyo / UTC / NY zone",
    defaultWidth: 250,
    defaultHeight: 96,
    allowMultiple: true,
    clockPreset: { label: "Tokyo", format: "24h", style: "digital", timeZone: "Asia/Tokyo" },
  },
  {
    templateId: "clock-analog",
    kind: "clock",
    category: "clock",
    title: "Analog Clock",
    description: "Minimal SVG watch face",
    defaultWidth: 220,
    defaultHeight: 112,
    allowMultiple: true,
    clockPreset: { label: "Analog Watch", format: "12h", style: "analog", timeZone: "local" },
  },
  {
    templateId: "clock-flip",
    kind: "clock",
    category: "clock",
    title: "Split-Flap Clock",
    description: "Mechanical flip clock card",
    defaultWidth: 280,
    defaultHeight: 116,
    allowMultiple: true,
    clockPreset: { label: "Flip Clock", format: "12h", style: "flip", timeZone: "local" },
  },
  {
    templateId: "tasks",
    kind: "tasks",
    category: "utility",
    title: "Study Tasks",
    description: "Priority checklist + subtasks",
    defaultWidth: 310,
    defaultHeight: 360,
    allowMultiple: false,
  },
  {
    templateId: "sound",
    kind: "sound",
    category: "utility",
    title: "Ambient Mixer",
    description: "Rain, brown noise, fireplace & custom MP3",
    defaultWidth: 310,
    defaultHeight: 350,
    allowMultiple: false,
  },
  {
    templateId: "notes",
    kind: "notes",
    category: "utility",
    title: "Brain Dump Notes",
    description: "Independent scratchpad note card",
    defaultWidth: 300,
    defaultHeight: 210,
    allowMultiple: true,
  },
  {
    templateId: "quote",
    kind: "quote",
    category: "utility",
    title: "Study Quote",
    description: "Editable reminder or mantra",
    defaultWidth: 390,
    defaultHeight: 76,
    allowMultiple: true,
  },
  {
    templateId: "stats",
    kind: "stats",
    category: "utility",
    title: "Today & Streak",
    description: "Daily focus total & streak progress",
    defaultWidth: 240,
    defaultHeight: 112,
    allowMultiple: false,
  },
  {
    templateId: "study-anchor",
    kind: "study-anchor",
    category: "utility",
    title: "If-Then Prompt",
    description: "Implementation intention trigger",
    defaultWidth: 420,
    defaultHeight: 92,
    allowMultiple: false,
  },
  {
    templateId: "hydration",
    kind: "hydration",
    category: "utility",
    title: "Water Bottle",
    description: "Hand-drawn fillable bottle & break sip tracker",
    defaultWidth: 214,
    defaultHeight: 288,
    allowMultiple: false,
  },
  {
    templateId: "battery",
    kind: "battery",
    category: "utility",
    title: "Battery Telemetry",
    description: "Live charge level & rate monitor",
    defaultWidth: 260,
    defaultHeight: 62,
    allowMultiple: false,
  },
  {
    templateId: "companion",
    kind: "companion",
    category: "utility",
    title: "Companion Lounge",
    description: "Desk pet card",
    defaultWidth: 240,
    defaultHeight: 210,
    allowMultiple: false,
  },
];

export function createUniqueWidgetId(kind: WidgetKind): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${kind}-${Date.now().toString(36)}-${rand}`;
}

export function getPhaseDurationMsForSettings(
  settings: TimerSettings,
  phase: "focus" | "short-break" | "long-break"
): number {
  if (settings.mode === "marathon") {
    return Math.max(1000, settings.marathonDurationSeconds * 1000);
  }
  if (settings.mode === "pomodoro") {
    if (phase === "focus") return settings.pomodoroFocusMinutes * 60 * 1000;
    if (phase === "short-break") return settings.pomodoroShortBreakMinutes * 60 * 1000;
    return settings.pomodoroLongBreakMinutes * 60 * 1000;
  }
  return 0;
}

export function createTimerInstanceFromSettings(
  id: string,
  baseSettings: TimerSettings,
  subject: string,
  countsTowardStudy: boolean
): TimerInstanceConfig {
  const settings: TimerSettings = { ...baseSettings };
  return {
    id,
    settings,
    subject,
    countsTowardStudy,
    runtime: {
      phase: "focus",
      running: false,
      startedAtMs: null,
      accumulatedElapsedMs: 0,
      targetDurationMs: getPhaseDurationMsForSettings(settings, "focus"),
      pomodoroCycle: 1,
      lastCheckpointHour: 0,
    },
  };
}

export function createWidgetFromBlueprint(
  blueprint: WidgetBlueprint,
  existingWidgets: WidgetLayoutItem[],
  baseTimerSettings: TimerSettings,
  stage: StageDimensions
): {
  widget: WidgetLayoutItem;
  clockConfig?: ClockConfig;
  timerInstance?: TimerInstanceConfig;
} {
  const id = createUniqueWidgetId(blueprint.kind);
  const mobile = isMobileStage(stage);
  const w = mobile
    ? Math.min(blueprint.defaultWidth, Math.max(200, stage.width - 28))
    : blueprint.defaultWidth;
  const h = mobile
    ? Math.min(blueprint.defaultHeight, Math.max(64, stage.height - 140))
    : blueprint.defaultHeight;
  const placed = findSmartWidgetPlacement(w, h, existingWidgets, stage);
  const maxZ = existingWidgets.reduce((m, item) => Math.max(m, item.zIndex), 20);

  const widget: WidgetLayoutItem = {
    id,
    kind: blueprint.kind,
    title: blueprint.title,
    showTitle: blueprint.kind === "timer" || blueprint.kind === "clock" ? false : undefined,
    visible: true,
    x: placed.x,
    y: placed.y,
    width: blueprint.defaultWidth,
    height: blueprint.defaultHeight,
    zIndex: maxZ + 1,
    sizePreset: "M",
    locked: false,
    ...(mobile
      ? {
          mobile: {
            x: placed.x,
            y: placed.y,
            width: w,
            height: h,
            visible: true,
          },
        }
      : {}),
  };

  let clockConfig: ClockConfig | undefined;
  if (blueprint.kind === "clock") {
    clockConfig = {
      id,
      label: blueprint.clockPreset?.label ?? blueprint.title,
      format: blueprint.clockPreset?.format ?? "12h",
      style: blueprint.clockPreset?.style ?? "digital",
      showSeconds: blueprint.clockPreset?.showSeconds ?? true,
      showDate: blueprint.clockPreset?.showDate ?? true,
      timeZone: blueprint.clockPreset?.timeZone ?? "local",
    };
  }

  let timerInstance: TimerInstanceConfig | undefined;
  if (blueprint.kind === "timer") {
    const mergedSettings: TimerSettings = {
      ...baseTimerSettings,
      ...(blueprint.timerPreset?.settings ?? {}),
    };
    timerInstance = createTimerInstanceFromSettings(
      id,
      mergedSettings,
      blueprint.timerPreset?.subject ?? blueprint.title,
      blueprint.timerPreset?.countsTowardStudy ?? true
    );
  }

  return { widget, clockConfig, timerInstance };
}

const CORE_WIDGET_IDS = new Set([
  "timer",
  "clock-primary",
  "battery",
  "study-anchor",
  "hydration",
  "tasks",
  "sound",
  "companion",
  "stats",
  "notes",
  "quote",
]);

export function canDeleteWidgetInstance(
  widget: WidgetLayoutItem,
  allWidgets: WidgetLayoutItem[]
): boolean {
  if (widget.locked) return false;
  if (CORE_WIDGET_IDS.has(widget.id)) return false;
  if (widget.kind === "timer") {
    return allWidgets.filter((w) => w.kind === "timer").length > 1;
  }
  return true;
}
