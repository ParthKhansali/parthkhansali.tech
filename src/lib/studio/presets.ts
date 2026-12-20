import { DEFAULT_HYDRATION_STATE } from "@/lib/studio/hydration";
import { createTimerInstanceFromSettings } from "@/lib/studio/widgetRegistry";
import type {
  CanvasSceneId,
  ClockConfig,
  CompanionId,
  FontChoiceId,
  StudioPersistedState,
  StudioSceneSnapshot,
  StudioThemeId,
  WidgetLayoutItem,
} from "@/types/studio";

export interface ThemeDefinition {
  id: StudioThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  vars: {
    ground: string;
    surface: string;
    surfaceStrong: string;
    ink: string;
    inkMuted: string;
    accent: string;
    onAccent: string;
    secondary: string;
    ringTrack: string;
    border: string;
  };
}

export const STUDIO_THEMES: Record<StudioThemeId, ThemeDefinition> = {
  "kyoto-dusk": {
    id: "kyoto-dusk",
    name: "Kyoto Evening",
    tagline: "Crisp white numerals & warm paper lantern accents",
    isDark: true,
    vars: {
      ground: "#14110f",
      surface: "rgba(18, 15, 14, 0.56)",
      surfaceStrong: "rgba(22, 19, 18, 0.94)",
      ink: "#ffffff",
      inkMuted: "rgba(255, 255, 255, 0.74)",
      accent: "#ffffff",
      onAccent: "#14110f",
      secondary: "#eab676",
      ringTrack: "rgba(255, 255, 255, 0.18)",
      border: "rgba(255, 255, 255, 0.16)",
    },
  },
  "warm-library": {
    id: "warm-library",
    name: "Reading Room Amber",
    tagline: "Classic warm wood, brass sand & parchment ink",
    isDark: true,
    vars: {
      ground: "#17110d",
      surface: "rgba(26, 19, 14, 0.56)",
      surfaceStrong: "rgba(31, 23, 17, 0.94)",
      ink: "#faf6ef",
      inkMuted: "rgba(250, 246, 239, 0.74)",
      accent: "#f3b079",
      onAccent: "#1f140c",
      secondary: "#94c9a9",
      ringTrack: "rgba(250, 246, 239, 0.16)",
      border: "rgba(250, 246, 239, 0.16)",
    },
  },
  "matcha-linen": {
    id: "matcha-linen",
    name: "Matcha Paper",
    tagline: "Daylight cream linen & pine botanical green",
    isDark: false,
    vars: {
      ground: "#efeadd",
      surface: "rgba(252, 249, 243, 0.80)",
      surfaceStrong: "rgba(252, 250, 246, 0.96)",
      ink: "#1c241e",
      inkMuted: "#4e5b51",
      accent: "#3a694b",
      onAccent: "#ffffff",
      secondary: "#b86448",
      ringTrack: "rgba(28, 36, 30, 0.12)",
      border: "rgba(28, 36, 30, 0.15)",
    },
  },
  "midnight-slate": {
    id: "midnight-slate",
    name: "Midnight Slate",
    tagline: "Deep twilight slate with soft silver dial",
    isDark: true,
    vars: {
      ground: "#0c131c",
      surface: "rgba(15, 22, 34, 0.58)",
      surfaceStrong: "rgba(17, 25, 39, 0.94)",
      ink: "#f8fafc",
      inkMuted: "rgba(248, 250, 252, 0.72)",
      accent: "#e2e8f0",
      onAccent: "#0c131c",
      secondary: "#93c5fd",
      ringTrack: "rgba(248, 250, 252, 0.15)",
      border: "rgba(248, 250, 252, 0.15)",
    },
  },
  "portfolio-cyber": {
    id: "portfolio-cyber",
    name: "Portfolio Accent",
    tagline: "Parth Khansali signature dark charcoal & green",
    isDark: true,
    vars: {
      ground: "#141416",
      surface: "rgba(20, 20, 24, 0.62)",
      surfaceStrong: "rgba(24, 24, 28, 0.95)",
      ink: "#ededed",
      inkMuted: "#b5b5b5",
      accent: "#00ef4e",
      onAccent: "#07190b",
      secondary: "#00cbf0",
      ringTrack: "rgba(237, 237, 237, 0.14)",
      border: "rgba(255, 255, 255, 0.15)",
    },
  },
};

export interface FontDefinition {
  id: FontChoiceId;
  label: string;
  description: string;
  displayStack: string;
  scriptStack: string;
  uiStack: string;
  digitStack: string;
}

export const FONT_CHOICES: Record<FontChoiceId, FontDefinition> = {
  "flocus-modern": {
    id: "flocus-modern",
    label: "Clean Studio Sans",
    description: "Geometric Outfit headlines, digits, and UI controls everywhere",
    displayStack: 'var(--font-studio-outfit), var(--font-jakarta), system-ui, sans-serif',
    scriptStack: 'var(--font-studio-outfit), var(--font-studio-instrument-serif), Georgia, sans-serif',
    uiStack: 'var(--font-studio-outfit), var(--font-jakarta), system-ui, sans-serif',
    digitStack: 'var(--font-studio-outfit), var(--font-jakarta), system-ui, sans-serif',
  },
  "maiky-retro": {
    id: "maiky-retro",
    label: "Retro Display (Syne)",
    description: "Wide editorial display letterforms powered by Syne with Fredoka fallback",
    displayStack: 'var(--font-studio-syne), var(--font-studio-fredoka), sans-serif',
    scriptStack: 'var(--font-studio-syne), var(--font-studio-fredoka), sans-serif',
    uiStack: 'var(--font-studio-syne), var(--font-studio-fredoka), sans-serif',
    digitStack: 'var(--font-studio-syne), var(--font-studio-fredoka), sans-serif',
  },
  "editorial-serif": {
    id: "editorial-serif",
    label: "Instrument & DM Serif",
    description: "Warm bookish serif across headings, timer digits, labels, and quotes",
    displayStack: 'var(--font-studio-dm-serif), var(--font-studio-instrument-serif), Georgia, serif',
    scriptStack: 'var(--font-studio-instrument-serif), Georgia, serif',
    uiStack: 'var(--font-studio-instrument-serif), var(--font-studio-dm-serif), Georgia, serif',
    digitStack: 'var(--font-studio-dm-serif), var(--font-studio-instrument-serif), Georgia, serif',
  },
  "jakarta-clean": {
    id: "jakarta-clean",
    label: "Fredoka Rounded",
    description: "Soft friendly rounded typography consistently across every widget",
    displayStack: 'var(--font-studio-fredoka), var(--font-jakarta), sans-serif',
    scriptStack: 'var(--font-studio-fredoka), var(--font-jakarta), sans-serif',
    uiStack: 'var(--font-studio-fredoka), var(--font-jakarta), sans-serif',
    digitStack: 'var(--font-studio-fredoka), var(--font-jakarta), sans-serif',
  },
  "digital-mono": {
    id: "digital-mono",
    label: "JetBrains Mono",
    description: "Crisp monospace typography across countdowns, dates, notes, and UI",
    displayStack: 'var(--font-studio-mono), ui-monospace, monospace',
    scriptStack: 'var(--font-studio-mono), ui-monospace, monospace',
    uiStack: 'var(--font-studio-mono), ui-monospace, monospace',
    digitStack: 'var(--font-studio-mono), ui-monospace, monospace',
  },
  "custom-uploaded": {
    id: "custom-uploaded",
    label: "My Uploaded Font",
    description: "Applies your local .woff2/.ttf/.otf font across every panel and readout",
    displayStack: '"AmorettiUploaded", var(--font-studio-outfit), var(--font-jakarta), sans-serif',
    scriptStack: '"AmorettiUploaded", var(--font-studio-instrument-serif), serif',
    uiStack: '"AmorettiUploaded", var(--font-jakarta), sans-serif',
    digitStack: '"AmorettiUploaded", var(--font-studio-outfit), var(--font-jakarta), sans-serif',
  },
};

export interface CompanionDefinition {
  id: CompanionId;
  name: string;
  species: string;
  credit: string;
  description: string;
}

export const COMPANION_ROSTER: CompanionDefinition[] = [
  {
    id: "cat",
    name: "Oneko Cat",
    species: "8-direction pixel cat (adryd325/oneko.js, MIT)",
    credit: "oneko.js",
    description: "Climbs onto widget ledges, naps on pillows, and joins campfire circles.",
  },
  {
    id: "dog",
    name: "Akita Pup",
    species: "Animated Akita pixel pet (vscode-pets, MIT)",
    credit: "vscode-pets",
    description: "Initiates erratic tag chases, fetches balls, and stretches beside the bonfire.",
  },
  {
    id: "fox",
    name: "Red Fox",
    species: "Animated woodland fox (vscode-pets, MIT)",
    credit: "vscode-pets",
    description: "Reads open books through multi-pose focus cycles and sleeps curled on pillows.",
  },
  {
    id: "panda",
    name: "Red Panda",
    species: "Animated panda sprite (vscode-pets, MIT)",
    credit: "vscode-pets",
    description: "Munches bamboo, sleeps on plush pillows, and basks warmly around bonfires.",
  },
  {
    id: "totoro",
    name: "Forest Spirit",
    species: "11-pose climbing spirit (vscode-pets, MIT)",
    credit: "vscode-pets",
    description: "Climbs edges, leaps down, roars joyfully, and lounges serenely by campfires.",
  },
  {
    id: "raccoon",
    name: "Bandit Raccoon",
    species: "Animated raccoon tinkerer (vscode-pets, MIT)",
    credit: "vscode-pets",
    description: "Works at an animated computer desk, swipes snacks, and naps on pillows.",
  },
  {
    id: "shimeji",
    name: "Pocket Shimeji",
    species: "46-frame mascot (webmeji, Unlicense)",
    credit: "webmeji",
    description: "Sits kicking legs on widgets, dances around boomboxes, climbs, and sleeps flat.",
  },
  {
    id: "miku",
    name: "Chibi Scholar",
    species: "49-frame studio mascot (webmeji, Unlicense)",
    credit: "webmeji",
    description: "Daydreams over open books, dances to music breaks, and relaxes around campfires.",
  },
  {
    id: "custom",
    name: "Custom Upload",
    species: "Your Local GIF / WebP / PNG",
    credit: "IndexedDB local",
    description: "Upload any animated sticker or sprite stored locally inside your browser.",
  },
];

export type SceneCategoryId = "scenery" | "meow";

export const SCENE_CATEGORIES: Array<{
  id: SceneCategoryId;
  label: string;
}> = [
  { id: "scenery", label: "Scenery" },
  { id: "meow", label: "Meow" },
];

export const BUILTIN_SCENES: Array<{
  id: CanvasSceneId;
  category: SceneCategoryId;
  name: string;
  subtitle: string;
  credit: string;
  animated?: boolean;
}> = [
  {
    id: "sunset-selfie-cat",
    category: "meow",
    name: "Sunset Selfie Cat",
    subtitle: "Warm golden sunset lake, blocky clouds & selfie cat",
    credit: "Pinterest · Meow",
  },
  {
    id: "sleepy-doorcam-cat",
    category: "meow",
    name: "Sleepy Doorcam Cat",
    subtitle: "Curled tricolor cat dozing on a moonlit entry rug",
    credit: "Pinterest · Meow",
  },
  {
    id: "peeping-kitten",
    category: "meow",
    name: "Peeping Bedside Kitten",
    subtitle: "Wide-eyed tabby kitten peeking up from a warm floor",
    credit: "Pinterest · Meow",
  },
  {
    id: "four-cats-gang",
    category: "meow",
    name: "Four Cats Night Squad",
    subtitle: "Animated loop panning across monochrome meme cats",
    credit: "Pinterest · Meow",
    animated: true,
  },
  {
    id: "snowy-leopard-paw",
    category: "meow",
    name: "Snow Leopard & Paw",
    subtitle: "Two curious snow leopards reaching with a fluffy paw",
    credit: "Pinterest · Meow",
  },
  {
    id: "dancing-night-cat",
    category: "meow",
    name: "Dancing Night Cat",
    subtitle: "Playful ginger kitty bobbing happily under night lights",
    credit: "Pinterest · Meow",
    animated: true,
  },
  {
    id: "sakura-leopard-paw",
    category: "meow",
    name: "Sakura Leopard Dawn",
    subtitle: "Soft sakura blossoms, retro sunset & resting leopard",
    credit: "Pinterest · Meow",
  },
  {
    id: "nightvision-beer-cat",
    category: "meow",
    name: "Nightvision Porch Cat",
    subtitle: "Green infrared doorstep cam white cat holding up a note",
    credit: "Pinterest · Meow",
  },
  {
    id: "kyoto-cafe",
    category: "scenery",
    name: "Kyoto Dusk Cafe",
    subtitle: "Warm illuminated lantern cafe front in Arashiyama",
    credit: "Wikimedia Commons (CC BY-SA 4.0)",
  },
  {
    id: "kyoto-dusk-river",
    category: "scenery",
    name: "Katsura Dusk River",
    subtitle: "Quiet river boat & misty Kyoto hillside at twilight",
    credit: "Wikimedia Commons (CC BY-SA 4.0)",
  },
  {
    id: "reading-room",
    category: "scenery",
    name: "Main Reading Room",
    subtitle: "Warm wood study desks at the Library of Congress",
    credit: "Carol M. Highsmith / Library of Congress (Public Domain)",
  },
  {
    id: "forest-mist",
    category: "scenery",
    name: "Morning Mist Forest",
    subtitle: "Soft morning sunbeams filtering through tall trees",
    credit: "Wikimedia Commons (CC BY 2.0)",
  },
  {
    id: "ryoanji-garden",
    category: "scenery",
    name: "Ryoan-ji Moss Garden",
    subtitle: "Calm cherry blossoms & green moss garden in Kyoto",
    credit: "Wikimedia Commons (CC BY-SA 2.0)",
  },
  {
    id: "pixel-library",
    category: "scenery",
    name: "Pixel Desk Library",
    subtitle: "Retro pixel library shelves & wood desk ledge",
    credit: "tonybaloney/vscode-pets (MIT)",
  },
  {
    id: "pixel-winter",
    category: "scenery",
    name: "Pixel Winter Study",
    subtitle: "Crisp starry winter night scene",
    credit: "tonybaloney/vscode-pets (MIT)",
  },
];

export const DEFAULT_CLOCK_CONFIGS: ClockConfig[] = [
  {
    id: "clock-primary",
    label: "Local Time",
    format: "12h",
    style: "digital",
    showSeconds: true,
    showDate: true,
    timeZone: "local",
  },
];

export const DEFAULT_WIDGETS: WidgetLayoutItem[] = [
  {
    id: "timer",
    kind: "timer",
    title: "Main Timer",
    showTitle: false,
    visible: true,
    x: 0.5,
    y: 0.455,
    width: 660,
    height: 490,
    zIndex: 20,
    sizePreset: "M",
    locked: false,
  },
  {
    id: "clock-primary",
    kind: "clock",
    title: "Live Clock",
    showTitle: false,
    visible: true,
    x: 0.138,
    y: 0.086,
    width: 240,
    height: 82,
    zIndex: 24,
    sizePreset: "S",
    locked: false,
  },
  {
    id: "battery",
    kind: "battery",
    title: "Battery Power",
    visible: true,
    x: 0.138,
    y: 0.265,
    width: 260,
    height: 62,
    zIndex: 23,
    sizePreset: "S",
    locked: false,
  },
  {
    id: "quote",
    kind: "quote",
    title: "Quote",
    visible: true,
    x: 0.815,
    y: 0.087,
    width: 390,
    height: 76,
    zIndex: 21,
    sizePreset: "M",
    locked: false,
  },
  {
    id: "study-anchor",
    kind: "study-anchor",
    title: "Studying Prompt",
    visible: false,
    x: 0.5,
    y: 0.78,
    width: 440,
    height: 92,
    zIndex: 21,
    sizePreset: "M",
    locked: false,
  },
  {
    id: "stats",
    kind: "stats",
    title: "Today & Streak",
    visible: false,
    x: 0.113,
    y: 0.222,
    width: 240,
    height: 112,
    zIndex: 18,
    sizePreset: "S",
    locked: false,
  },
  {
    id: "tasks",
    kind: "tasks",
    title: "Study Tasks",
    visible: false,
    x: 0.138,
    y: 0.46,
    width: 310,
    height: 360,
    zIndex: 19,
    sizePreset: "M",
    locked: false,
  },
  {
    id: "sound",
    kind: "sound",
    title: "Ambient Mixer",
    visible: false,
    x: 0.855,
    y: 0.435,
    width: 310,
    height: 350,
    zIndex: 19,
    sizePreset: "M",
    locked: false,
  },
  {
    id: "companion",
    kind: "companion",
    title: "Companion Lounge",
    visible: false,
    x: 0.823,
    y: 0.717,
    width: 240,
    height: 210,
    zIndex: 18,
    sizePreset: "M",
    locked: false,
  },
  {
    id: "notes",
    kind: "notes",
    title: "Brain Dump Notes",
    visible: false,
    x: 0.144,
    y: 0.697,
    width: 300,
    height: 210,
    zIndex: 18,
    sizePreset: "M",
    locked: false,
  },
  {
    id: "hydration",
    kind: "hydration",
    title: "Water Bottle",
    showTitle: false,
    visible: false,
    x: 0.885,
    y: 0.5,
    width: 214,
    height: 288,
    zIndex: 22,
    sizePreset: "M",
    locked: false,
  },
];

export const DEFAULT_QUOTES = [
  '"If it takes two minutes, do it now"',
  '"One quiet hour stacks into twenty-four."',
  '"Recall beats rereading every single time."',
  '"Leave one open thread so tomorrow pulls you back in."',
  '"Deep work rewards patience over panic."',
];

const DEFAULT_TIMER_SETTINGS = {
  mode: "marathon" as const,
  visualStyle: "companion-ring" as const,
  marathonDurationSeconds: 24 * 60 * 60,
  pomodoroFocusMinutes: 50,
  pomodoroShortBreakMinutes: 10,
  pomodoroLongBreakMinutes: 25,
  pomodoroLongBreakEvery: 4,
  flowtimeBreakRatio: 0.2,
  autoStartNext: false,
  hourlyCheckpointNudge: true,
  showMillisecondsInRing: false,
};

export const INITIAL_STUDIO_STATE: StudioPersistedState = {
  layoutVersion: 2,
  themeId: "kyoto-dusk",
  fontChoice: "flocus-modern",
  companionId: "cat",
  activeCompanions: ["panda"],
  followCursor: false,
  showCompanionBiomes: false,
  allowWidgetNudging: false,
  companionDialogueOpacity: 0.62,
  customCompanionAssetId: null,
  timerSettings: DEFAULT_TIMER_SETTINGS,
  timers: {
    timer: createTimerInstanceFromSettings(
      "timer",
      DEFAULT_TIMER_SETTINGS,
      "What do you want to focus on?",
      true
    ),
  },
  background: {
    kind: "scene",
    sceneId: "sunset-selfie-cat",
    uploadedAssetId: null,
    mediaUrl: "",
    mediaUrlIsVideo: false,
    youtubeUrl: "",
    solidColor: "#141416",
    dimOpacity: 0.28,
    blurPx: 0,
    warmthFilter: 0,
  },
  sound: {
    muted: false,
    masterVolume: 0.65,
    channels: {
      rain: 0,
      cafe: 0,
      fireplace: 0,
      brownNoise: 0,
      keyboard: 0,
      night: 0,
    },
    chime: "singing-bowl",
    customAudioAssetId: null,
    customAudioVolume: 0.6,
    customAudioPlaying: false,
  },
  clockConfigs: DEFAULT_CLOCK_CONFIGS,
  batterySettings: {
    style: "minimal",
    showPercentage: true,
    showChargingState: true,
    showTimeRemaining: true,
    showChargeRate: true,
    lowThresholdPct: 20,
  },
  widgets: DEFAULT_WIDGETS,
  tasks: [
    {
      id: "task-1",
      title: "24h Marathon Study Session",
      priority: "high",
      estimatedPomos: 12,
      completedPomos: 0,
      completed: false,
      subtasks: [
        { id: "sub-1", title: "Set If-Then start trigger", done: true },
        { id: "sub-2", title: "Complete active recall checkpoint", done: false },
      ],
      createdAt: 1700000000000,
    },
  ],
  activeTaskId: "task-1",
  science: {
    currentSubject: "What do you want to focus on?",
    ifTrigger: "If I sit at my desk with the camera rolling",
    thenAction: "then phone goes face-down and I finish Block 1.",
    zeigarnikHook: "",
    promptRecallOnComplete: true,
  },
  notesText:
    "Quick brain dump:\n- Write down 3 things from memory before taking a break.",
  quotes: DEFAULT_QUOTES,
  activeQuoteIndex: 0,
  logs: [],
  dailyGoalMinutes: 240,
  snapToGrid: true,
  hydration: DEFAULT_HYDRATION_STATE,
  runtime: {
    phase: "focus",
    running: false,
    startedAtMs: null,
    accumulatedElapsedMs: 0,
    targetDurationMs: 24 * 60 * 60 * 1000,
    pomodoroCycle: 1,
    lastCheckpointHour: 0,
  },
};

export const QUICK_SCENE_PRESETS: Array<{
  id: string;
  label: string;
  description: string;
  patch: Partial<StudioSceneSnapshot>;
}> = [
  {
    id: "sunset-selfie-studio",
    label: "Sunset Selfie Cat (Default)",
    description: "Golden sunset blocks, crisp centered timer & selfie cat wallpaper.",
    patch: {
      themeId: "kyoto-dusk",
      fontChoice: "flocus-modern",
      companionId: "cat",
      activeCompanions: ["panda"],
      showCompanionBiomes: false,
      companionDialogueOpacity: 0.62,
      timerSettings: {
        ...INITIAL_STUDIO_STATE.timerSettings,
        mode: "marathon",
        visualStyle: "companion-ring",
        marathonDurationSeconds: 24 * 60 * 60,
      },
      background: {
        ...INITIAL_STUDIO_STATE.background,
        kind: "scene",
        sceneId: "sunset-selfie-cat",
        dimOpacity: 0.28,
        blurPx: 0,
      },
      widgets: DEFAULT_WIDGETS,
    },
  },
  {
    id: "flocus-cafe-24h",
    label: "Clean Cafe Hero (Minimal)",
    description: "Centered typography floating directly over Kyoto Dusk Cafe.",
    patch: {
      themeId: "kyoto-dusk",
      fontChoice: "flocus-modern",
      companionId: "cat",
      activeCompanions: ["panda"],
      showCompanionBiomes: false,
      timerSettings: {
        ...INITIAL_STUDIO_STATE.timerSettings,
        mode: "marathon",
        visualStyle: "flocus-hero",
        marathonDurationSeconds: 24 * 60 * 60,
      },
      background: {
        ...INITIAL_STUDIO_STATE.background,
        kind: "scene",
        sceneId: "kyoto-cafe",
        dimOpacity: 0.34,
      },
      widgets: DEFAULT_WIDGETS.map((w) => {
        if (w.id === "timer") {
          return { ...w, visible: true, x: 0.5, y: 0.5, width: 660, height: 420 };
        }
        if (w.id === "clock-primary" || w.id === "quote") {
          return { ...w, visible: true };
        }
        return { ...w, visible: false };
      }),
    },
  },
  {
    id: "multi-timezone-scholar",
    label: "Multi-Timezone Desk",
    description: "Centered Pomodoro + Local & Tokyo clocks with tasks docked left.",
    patch: {
      themeId: "midnight-slate",
      fontChoice: "jakarta-clean",
      companionId: "cat",
      activeCompanions: ["fox"],
      showCompanionBiomes: false,
      timerSettings: {
        ...INITIAL_STUDIO_STATE.timerSettings,
        mode: "pomodoro",
        visualStyle: "precision-arc",
      },
      background: {
        ...INITIAL_STUDIO_STATE.background,
        kind: "scene",
        sceneId: "kyoto-dusk-river",
        dimOpacity: 0.35,
      },
      clockConfigs: [
        ...DEFAULT_CLOCK_CONFIGS,
        {
          id: "clock-tokyo",
          label: "Tokyo",
          format: "24h",
          style: "digital",
          showSeconds: false,
          showDate: true,
          timeZone: "Asia/Tokyo",
        },
      ],
      widgets: [
        ...DEFAULT_WIDGETS.map((w) => {
          if (w.id === "tasks") return { ...w, visible: true, x: 0.14, y: 0.52 };
          if (w.id === "quote") return { ...w, visible: true };
          return w;
        }),
        {
          id: "clock-tokyo",
          kind: "clock",
          title: "Tokyo Time",
          showTitle: true,
          visible: true,
          x: 0.138,
          y: 0.21,
          width: 240,
          height: 82,
          zIndex: 25,
          sizePreset: "S",
          locked: false,
        },
      ],
    },
  },
  {
    id: "library-precision",
    label: "Reading Room Precision Arc",
    description: "Library of Congress wood study hall + smooth iPhone timer dial.",
    patch: {
      themeId: "warm-library",
      fontChoice: "editorial-serif",
      companionId: "fox",
      activeCompanions: ["fox", "cat"],
      background: {
        ...INITIAL_STUDIO_STATE.background,
        kind: "scene",
        sceneId: "reading-room",
        dimOpacity: 0.48,
      },
      timerSettings: {
        ...INITIAL_STUDIO_STATE.timerSettings,
        mode: "pomodoro",
        visualStyle: "precision-arc",
      },
      widgets: DEFAULT_WIDGETS,
    },
  },
  {
    id: "pixel-pet-desk",
    label: "Pixel Desk + Trio",
    description: "Retro pixel library shelves with Totoro on the ring and Fox & Raccoon below.",
    patch: {
      themeId: "midnight-slate",
      fontChoice: "flocus-modern",
      companionId: "totoro",
      activeCompanions: ["fox", "raccoon"],
      showCompanionBiomes: false,
      background: {
        ...INITIAL_STUDIO_STATE.background,
        kind: "scene",
        sceneId: "pixel-library",
        dimOpacity: 0.25,
      },
      timerSettings: {
        ...INITIAL_STUDIO_STATE.timerSettings,
        mode: "flowtime",
        visualStyle: "companion-ring",
      },
      widgets: DEFAULT_WIDGETS.map((w) => {
        if (w.id === "tasks") {
          return { ...w, visible: true, x: 0.14, y: 0.48, width: 300, height: 350 };
        }
        if (w.id === "sound") {
          return { ...w, visible: true, x: 0.85, y: 0.48, width: 290, height: 340 };
        }
        return w;
      }),
    },
  },
];
