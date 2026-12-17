import type { CompanionId } from "@/types/studio";

export type WorldPropId =
  | "bamboo"
  | "wheat"
  | "carrot"
  | "treat"
  | "petals"
  | "poppy"
  | "bread"
  | "log"
  | "office_desk"
  | "office_desk_2"
  | "open_book"
  | "bookshelf"
  | "plant"
  | "campfire"
  | "boombox"
  | "pillow_amber"
  | "pillow_rose"
  | "pillow_blue"
  | "picnic_mat";

export interface PropDefinition {
  id: WorldPropId;
  label: string;
  src: string;
  sizePx: number;
  edible: boolean;
}

export const WORLD_PROPS: Record<WorldPropId, PropDefinition> = {
  bamboo: { id: "bamboo", label: "bamboo", src: "/props/bamboo.png", sizePx: 26, edible: true },
  wheat: { id: "wheat", label: "wheat", src: "/props/wheat.png", sizePx: 22, edible: true },
  carrot: { id: "carrot", label: "carrot", src: "/props/carrot.png", sizePx: 22, edible: true },
  treat: { id: "treat", label: "snack", src: "/props/treat.png", sizePx: 20, edible: true },
  petals: { id: "petals", label: "petals", src: "/props/petals.png", sizePx: 20, edible: false },
  poppy: { id: "poppy", label: "poppy", src: "/props/poppy.png", sizePx: 20, edible: false },
  bread: { id: "bread", label: "toast", src: "/props/bread.png", sizePx: 22, edible: true },
  log: { id: "log", label: "log", src: "/props/log.png", sizePx: 26, edible: false },
  office_desk: { id: "office_desk", label: "work desk", src: "/props/office_desk.png", sizePx: 54, edible: false },
  office_desk_2: { id: "office_desk_2", label: "work desk", src: "/props/office_desk_2.png", sizePx: 54, edible: false },
  open_book: { id: "open_book", label: "open book", src: "/props/open_book.png", sizePx: 30, edible: false },
  bookshelf: { id: "bookshelf", label: "bookshelf", src: "/props/bookshelf.png", sizePx: 38, edible: false },
  plant: { id: "plant", label: "plant", src: "/props/plant.png", sizePx: 32, edible: false },
  campfire: { id: "campfire", label: "campfire", src: "/props/campfire.gif", sizePx: 64, edible: false },
  boombox: { id: "boombox", label: "boombox", src: "/props/boombox.gif", sizePx: 52, edible: false },
  pillow_amber: { id: "pillow_amber", label: "pillow", src: "/props/pillow_amber.png", sizePx: 58, edible: false },
  pillow_rose: { id: "pillow_rose", label: "pillow", src: "/props/pillow_rose.png", sizePx: 58, edible: false },
  pillow_blue: { id: "pillow_blue", label: "pillow", src: "/props/pillow_blue.png", sizePx: 58, edible: false },
  picnic_mat: { id: "picnic_mat", label: "picnic mat", src: "/props/picnic_mat.png", sizePx: 156, edible: false },
};

export type CompanionRole =
  | "climber_napper"
  | "tag_captain"
  | "book_scholar"
  | "bamboo_lounger"
  | "forest_keeper"
  | "office_coder"
  | "ledge_acrobat"
  | "daydream_scholar"
  | "explorer";

export interface HomeZoneSpec {
  xFrac: number;
  yFrac: number;
  preferWidgetRoof?: boolean;
  stationProp?: WorldPropId;
  stationPropAlt?: WorldPropId;
  sleepPillow: "pillow_amber" | "pillow_rose" | "pillow_blue";
}

export interface SpeciesProfile {
  name: string;
  role: CompanionRole;
  biomeTitle: string;
  homeZone: HomeZoneSpec;
  backdropProps: [WorldPropId];
  favProp: WorldPropId;
  initialStash: WorldPropId[];
  speed: number;
  hungerRate: number;
  energyDrain: number;
  curiosityRate: number;
  socialRate: number;
  playfulness: number;
  mischiefRate: number;
  dwellMinMs: number;
  dwellMaxMs: number;
}

export const SPECIES_PROFILES: Record<CompanionId, SpeciesProfile> = {
  cat: {
    name: "Oneko Cat",
    role: "climber_napper",
    biomeTitle: "Sunny Ledge",
    homeZone: { xFrac: 0.16, yFrac: 0.28, preferWidgetRoof: true, sleepPillow: "pillow_rose" },
    backdropProps: ["petals"],
    favProp: "treat",
    initialStash: ["petals", "treat"],
    speed: 1.75,
    hungerRate: 1.0,
    energyDrain: 1.4,
    curiosityRate: 1.9,
    socialRate: 0.95,
    playfulness: 1.45,
    mischiefRate: 1.65,
    dwellMinMs: 7500,
    dwellMaxMs: 12500,
  },
  dog: {
    name: "Akita Pup",
    role: "tag_captain",
    biomeTitle: "Campus Lawn",
    homeZone: { xFrac: 0.80, yFrac: 0.62, sleepPillow: "pillow_amber" },
    backdropProps: ["log"],
    favProp: "treat",
    initialStash: ["treat", "bread"],
    speed: 2.05,
    hungerRate: 1.35,
    energyDrain: 1.25,
    curiosityRate: 1.35,
    socialRate: 2.2,
    playfulness: 2.4,
    mischiefRate: 0.8,
    dwellMinMs: 7000,
    dwellMaxMs: 11500,
  },
  fox: {
    name: "Red Fox",
    role: "book_scholar",
    biomeTitle: "Study Corner",
    homeZone: { xFrac: 0.84, yFrac: 0.30, stationProp: "open_book", sleepPillow: "pillow_amber" },
    backdropProps: ["bookshelf"],
    favProp: "bread",
    initialStash: ["bread", "poppy"],
    speed: 1.85,
    hungerRate: 1.1,
    energyDrain: 1.2,
    curiosityRate: 1.65,
    socialRate: 1.3,
    playfulness: 1.4,
    mischiefRate: 1.5,
    dwellMinMs: 8500,
    dwellMaxMs: 14000,
  },
  panda: {
    name: "Red Panda",
    role: "bamboo_lounger",
    biomeTitle: "Bamboo Patch",
    homeZone: { xFrac: 0.22, yFrac: 0.80, stationProp: "bamboo", sleepPillow: "pillow_blue" },
    backdropProps: ["bamboo"],
    favProp: "bamboo",
    initialStash: ["bamboo", "bamboo"],
    speed: 1.35,
    hungerRate: 2.1,
    energyDrain: 1.5,
    curiosityRate: 1.4,
    socialRate: 1.25,
    playfulness: 0.9,
    mischiefRate: 0.9,
    dwellMinMs: 8500,
    dwellMaxMs: 14000,
  },
  totoro: {
    name: "Forest Spirit",
    role: "forest_keeper",
    biomeTitle: "Canopy Edge",
    homeZone: { xFrac: 0.77, yFrac: 0.78, preferWidgetRoof: true, stationProp: "plant", sleepPillow: "pillow_blue" },
    backdropProps: ["plant"],
    favProp: "petals",
    initialStash: ["wheat", "petals"],
    speed: 1.32,
    hungerRate: 0.9,
    energyDrain: 0.95,
    curiosityRate: 1.85,
    socialRate: 1.65,
    playfulness: 1.45,
    mischiefRate: 0.35,
    dwellMinMs: 7500,
    dwellMaxMs: 12500,
  },
  raccoon: {
    name: "Bandit Raccoon",
    role: "office_coder",
    biomeTitle: "Debug Desk",
    homeZone: {
      xFrac: 0.14,
      yFrac: 0.56,
      stationProp: "office_desk",
      stationPropAlt: "office_desk_2",
      sleepPillow: "pillow_amber",
    },
    backdropProps: ["plant"],
    favProp: "bread",
    initialStash: ["treat", "bread"],
    speed: 1.65,
    hungerRate: 1.35,
    energyDrain: 1.15,
    curiosityRate: 1.85,
    socialRate: 1.35,
    playfulness: 1.35,
    mischiefRate: 2.0,
    dwellMinMs: 8500,
    dwellMaxMs: 14000,
  },
  shimeji: {
    name: "Pocket Shimeji",
    role: "ledge_acrobat",
    biomeTitle: "Roof Perch",
    homeZone: { xFrac: 0.26, yFrac: 0.38, preferWidgetRoof: true, sleepPillow: "pillow_rose" },
    backdropProps: ["poppy"],
    favProp: "treat",
    initialStash: ["treat", "wheat"],
    speed: 1.8,
    hungerRate: 1.05,
    energyDrain: 1.15,
    curiosityRate: 2.0,
    socialRate: 1.75,
    playfulness: 1.9,
    mischiefRate: 1.25,
    dwellMinMs: 7500,
    dwellMaxMs: 12500,
  },
  miku: {
    name: "Chibi Scholar",
    role: "daydream_scholar",
    biomeTitle: "Dream Corner",
    homeZone: { xFrac: 0.82, yFrac: 0.48, preferWidgetRoof: true, stationProp: "open_book", sleepPillow: "pillow_blue" },
    backdropProps: ["bookshelf"],
    favProp: "bread",
    initialStash: ["bread", "wheat"],
    speed: 1.65,
    hungerRate: 1.0,
    energyDrain: 0.98,
    curiosityRate: 1.8,
    socialRate: 1.8,
    playfulness: 1.85,
    mischiefRate: 0.55,
    dwellMinMs: 8500,
    dwellMaxMs: 13500,
  },
  custom: {
    name: "Custom Pet",
    role: "explorer",
    biomeTitle: "Desk Nook",
    homeZone: { xFrac: 0.34, yFrac: 0.72, stationProp: "open_book", sleepPillow: "pillow_amber" },
    backdropProps: ["poppy"],
    favProp: "bread",
    initialStash: ["bread"],
    speed: 1.55,
    hungerRate: 1.2,
    energyDrain: 1.2,
    curiosityRate: 1.45,
    socialRate: 1.4,
    playfulness: 1.4,
    mischiefRate: 1.0,
    dwellMinMs: 8000,
    dwellMaxMs: 12500,
  },
};

export type StudioWorldEventType =
  | "bonfire_gathering"
  | "pillow_slumber"
  | "music_dance_party"
  | "picnic_circle";

export interface WorldEventConfig {
  type: StudioWorldEventType;
  title: string;
  centerProp?: WorldPropId;
  durationMinMs: number;
  durationMaxMs: number;
  glowColor?: string;
}

export const WORLD_EVENT_CYCLE: WorldEventConfig[] = [
  {
    type: "bonfire_gathering",
    title: "Warm Bonfire Gathering",
    centerProp: "campfire",
    durationMinMs: 15000,
    durationMaxMs: 20000,
    glowColor: "radial-gradient(circle, rgba(255,140,48,0.28) 0%, rgba(255,95,25,0.08) 48%, transparent 72%)",
  },
  {
    type: "pillow_slumber",
    title: "Cozy Pillow Slumber",
    durationMinMs: 14000,
    durationMaxMs: 19000,
  },
  {
    type: "music_dance_party",
    title: "Mini Boombox Jam",
    centerProp: "boombox",
    durationMinMs: 13000,
    durationMaxMs: 17000,
    glowColor: "radial-gradient(circle, rgba(56,189,248,0.18) 0%, transparent 68%)",
  },
  {
    type: "picnic_circle",
    title: "Studio Snack Blanket",
    centerProp: "picnic_mat",
    durationMinMs: 14000,
    durationMaxMs: 18000,
  },
];

export type LineMoment =
  | "huntStart"
  | "shoving"
  | "foundProp"
  | "ateSnack"
  | "napping"
  | "working"
  | "reading"
  | "perching"
  | "climbing"
  | "bonfire"
  | "music"
  | "picnic"
  | "tagStart"
  | "tagCaught"
  | "patrol"
  | "groom"
  | "raid"
  | "caught"
  | "gift"
  | "greet"
  | "milestone";

const SINGLE_EMOJIS: Partial<Record<CompanionId, Partial<Record<LineMoment, string[]>>>> = {
  cat: {
    napping: ["💤", "☀️", "😴"],
    perching: ["👀", "🧶"],
    bonfire: ["🔥", "😌"],
    music: ["🎵", "😺"],
    picnic: ["🐟", "😋"],
    tagStart: ["⚡", "🐾"],
    tagCaught: ["😼", "🐾"],
    greet: ["🐾", "👀"],
  },
  dog: {
    napping: ["💤", "🦴"],
    bonfire: ["🔥", "🐕"],
    music: ["🎶", "🐕"],
    picnic: ["🍖", "😋"],
    tagStart: ["🏃", "🏷️"],
    tagCaught: ["🎉", "🐾"],
    patrol: ["🐕", "🐾"],
    greet: ["👋", "💛"],
  },
  fox: {
    reading: ["📖", "💡", "🍵"],
    napping: ["💤", "🍂"],
    bonfire: ["🔥", "☕"],
    music: ["🎵", "🦊"],
    picnic: ["🥐", "🍵"],
    tagStart: ["⚡", "🦊"],
    tagCaught: ["😅", "💨"],
    greet: ["📖", "👋"],
  },
  panda: {
    napping: ["💤", "🌙"],
    bonfire: ["🔥", "🎍"],
    music: ["🎵", "🐼"],
    picnic: ["🎋", "😋"],
    huntStart: ["🔍", "🎋"],
    ateSnack: ["🎋", "😋"],
    gift: ["🎋", "💚"],
    greet: ["🌿", "👋"],
  },
  totoro: {
    climbing: ["🌲", "🍃"],
    napping: ["💤", "☁️"],
    bonfire: ["🔥", "🌲"],
    music: ["🎶", "✨"],
    picnic: ["🍙", "🍃"],
    patrol: ["🍃", "✨"],
    greet: ["🌱", "👋"],
  },
  raccoon: {
    working: ["💻", "☕", "🔧"],
    napping: ["💤", "🦝"],
    bonfire: ["🔥", "🪵"],
    music: ["🎶", "🦝"],
    picnic: ["🥐", "☕"],
    huntStart: ["🔍", "📐"],
    greet: ["🦝", "👋"],
  },
  shimeji: {
    perching: ["🧦", "👀"],
    music: ["💃", "🎶"],
    bonfire: ["🔥", "🫧"],
    napping: ["💤", "☁️"],
    picnic: ["🍰", "✨"],
    reading: ["💭", "📖"],
    tagStart: ["⚡", "💨"],
    greet: ["🙌", "✨"],
  },
  miku: {
    reading: ["📖", "💭", "🍵"],
    music: ["🎵", "🎤"],
    bonfire: ["🔥", "🎶"],
    napping: ["💤", "🌙"],
    picnic: ["🍓", "🍵"],
    greet: ["🎶", "👋"],
  },
};

const EMOJI_BUNDLES: Partial<Record<CompanionId, Partial<Record<LineMoment, string[]>>>> = {
  cat: {
    napping: ["☀️😸💤", "🛏️🐱💤"],
    perching: ["👀🎯🐾", "🧶✨😸"],
    bonfire: ["🔥🐱☕", "🪵🔥😌"],
    music: ["🎵🐱✨", "🎶🐾"],
    tagStart: ["⚡🐱💨", "🏃💨🐾"],
    tagCaught: ["😼🏷️✨"],
    greet: ["🐱👀✨", "🧶☕🐾"],
  },
  dog: {
    tagStart: ["🏷️🐕💨", "🏃‍♂️💨⚡"],
    tagCaught: ["🏷️🎉🐾", "🐶😆✨"],
    bonfire: ["🔥🐶🪵", "🔥🦴😌"],
    music: ["🎵🐕🎶", "💃🐾✨"],
    picnic: ["🥐🐶💛", "🍖😋✨"],
    napping: ["🛏️🐶💤", "😴🌙🐾"],
  },
  fox: {
    reading: ["📖🍵💡", "🦊📚✨", "🕯️📖💭"],
    bonfire: ["🔥🦊🍵", "🪵📖✨"],
    music: ["🎵🦊✨"],
    napping: ["🍂🦊💤", "🛏️🌙😴"],
    tagStart: ["🦊⚡💨"],
    raid: ["🦊🥷💨", "🍞🤫✨"],
  },
  panda: {
    napping: ["🛏️🐼💤", "🐼🎋💤"],
    bonfire: ["🔥🐼🎋", "🪵😋✨"],
    music: ["🎵🐼💃", "🎶🎍✨"],
    picnic: ["🎋🥐🐼", "🐼🍴💚"],
    foundProp: ["🎋😍✨", "🎍🙌💚"],
    ateSnack: ["🎋😋💚", "🐼🍴✨"],
  },
  totoro: {
    climbing: ["🌲🐾✨", "🍃⬆️☁️"],
    bonfire: ["🔥🌲✨", "☂️🔥😌"],
    music: ["🎶🍃✨", "🎵🌱💃"],
    napping: ["🛏️🌲💤", "🌙☂️😴"],
    picnic: ["🍙🌱🍵"],
  },
  raccoon: {
    working: ["🦝💻☕", "🐛🔧💡", "⌨️📊🔥"],
    bonfire: ["🔥🦝☕", "🪵🔥💡"],
    music: ["🎶🦝⚡"],
    picnic: ["🦝🥐☕", "🕵️🍓✨"],
    napping: ["🛏️🦝💤", "☕🔋😴"],
  },
  shimeji: {
    music: ["🎶✨🙌", "🕺⚡🎵"],
    bonfire: ["🔥☁️✨", "🔥😌🫧"],
    perching: ["🧱🧦✨", "👀💭✨"],
    napping: ["🛏️☁️💤", "😴✨🌙"],
    picnic: ["🍰🍵🙌"],
    tagStart: ["⚡💨🏷️"],
  },
  miku: {
    reading: ["📖💭🍵", "📚🎧✨", "📝☕💡"],
    music: ["🎶💚🎤", "🎧✨🎵"],
    bonfire: ["🔥🎧✨", "🪵🎶☕"],
    napping: ["🛏️💚💤", "🌙🎶😴"],
    picnic: ["🍵🍓🎶"],
  },
};

const GENERIC_EMOJIS: Record<LineMoment, string[]> = {
  huntStart: ["🔍", "❓👀"],
  shoving: ["💪💨", "📦💢"],
  foundProp: ["✨🎉", "🎁😋"],
  ateSnack: ["😋", "🍴✨"],
  napping: ["💤", "🛏️😴"],
  working: ["💻", "⌨️☕"],
  reading: ["📖", "📚💡"],
  perching: ["👀", "☀️✨"],
  climbing: ["⬆️🐾", "🧗✨"],
  bonfire: ["🔥", "🔥☕✨"],
  music: ["🎵", "🎶✨💃"],
  picnic: ["🥐", "🍵🥐✨"],
  tagStart: ["🏷️💨", "🏃⚡"],
  tagCaught: ["🏷️🎉", "😄🙌"],
  patrol: ["🐾", "🌿👀"],
  groom: ["✨", "🪮😌"],
  raid: ["🥷💨", "🤫❗"],
  caught: ["❗💢", "🙀🏷️"],
  gift: ["🎁💛", "✨🫶"],
  greet: ["👋", "👋🐾✨"],
  milestone: ["🎉✨🏆"],
};

const RARE_COMEDY_LINES: Partial<Record<CompanionId, string[]>> = {
  cat: ["claimed the high ground.", "looks knockable."],
  dog: ["tag champion incoming!!", "best focus streak yet!!"],
  fox: ["just one more chapter...", "plot twist on page 42."],
  panda: ["bamboo break is mandatory.", "pillow claims another victim."],
  totoro: ["embers feel peaceful tonight.", "tall view from up here."],
  raccoon: ["fixed 1 bug, spawned 3.", "stashed snacks behind the desk."],
  shimeji: ["legs swinging in zero-g.", "campfire gravity = optional."],
  miku: ["lo-fi beats unlock focus!", "daydreaming at 120% capacity."],
};

export const RARE_TEXT_COOLDOWN_MS = 58_000;

export function pickCompanionExpression(
  id: CompanionId,
  moment: LineMoment,
  nowMs: number,
  lastGlobalTextAt: number,
  allowRareText = true
): { text: string; isTextLine: boolean } {
  const canSpeak =
    allowRareText &&
    nowMs - lastGlobalTextAt >= RARE_TEXT_COOLDOWN_MS &&
    (moment === "milestone" ||
      moment === "caught" ||
      (moment === "tagCaught" && Math.random() < 0.22) ||
      Math.random() < 0.06);

  if (canSpeak) {
    const lines = RARE_COMEDY_LINES[id];
    if (lines && lines.length > 0) {
      return {
        text: lines[Math.floor(Math.random() * lines.length)]!,
        isTextLine: true,
      };
    }
  }

  const singles = SINGLE_EMOJIS[id]?.[moment];
  const bundles = EMOJI_BUNDLES[id]?.[moment];
  const useSingle =
    singles &&
    singles.length > 0 &&
    (!bundles || bundles.length === 0 || Math.random() < 0.5);

  if (useSingle) {
    return {
      text: singles[Math.floor(Math.random() * singles.length)]!,
      isTextLine: false,
    };
  }
  if (bundles && bundles.length > 0) {
    return {
      text: bundles[Math.floor(Math.random() * bundles.length)]!,
      isTextLine: false,
    };
  }

  const fallback = GENERIC_EMOJIS[moment];
  return {
    text: fallback[Math.floor(Math.random() * fallback.length)] ?? "✨",
    isTextLine: false,
  };
}

export function pickMutualEmojiExchange(
  initiator: CompanionId,
  responder: CompanionId,
  context: "greet" | "gift" | "caught" | "tagStart" | "tagCaught",
  nowMs: number,
  lastGlobalTextAt: number
): { opening: string; reply: string; usedRareText: boolean } {
  const openExp = pickCompanionExpression(
    initiator,
    context,
    nowMs,
    lastGlobalTextAt,
    context === "caught" || context === "tagCaught"
  );
  const replyMoment: LineMoment =
    context === "gift"
      ? "ateSnack"
      : context === "caught"
      ? "caught"
      : context === "tagStart"
      ? "tagStart"
      : context === "tagCaught"
      ? "tagCaught"
      : "greet";
  const repExp = pickCompanionExpression(
    responder,
    replyMoment,
    nowMs,
    openExp.isTextLine ? nowMs : lastGlobalTextAt,
    false
  );
  return {
    opening: openExp.text,
    reply: repExp.text,
    usedRareText: openExp.isTextLine,
  };
}

export function pickFriendlyActivity(
  id: CompanionId,
  moment: LineMoment,
  targetLabel?: string
): string {
  const name = SPECIES_PROFILES[id].name;
  switch (moment) {
    case "working":
      return "Working at desk & debugging";
    case "reading":
      return "Studying quietly with an open book";
    case "perching":
      return `Lounging on top of ${targetLabel ?? "a widget"}`;
    case "climbing":
      return "Climbing up the border";
    case "bonfire":
      return "Soaking in bonfire heat with friends";
    case "music":
      return "Dancing around the boombox";
    case "picnic":
      return "Relaxing on the snack blanket";
    case "tagStart":
      return `Playing tag with ${targetLabel ?? "a friend"}`;
    case "tagCaught":
      return `Tagged ${targetLabel ?? "a friend"}!`;
    case "huntStart":
      return `Checking behind ${targetLabel ?? "a widget"}`;
    case "shoving":
      return `Shoving ${targetLabel ?? "the widget"} aside`;
    case "foundProp":
      return `Tucking away ${targetLabel ?? "a snack"}`;
    case "ateSnack":
      return id === "panda" ? "Nibbling fresh bamboo" : `Munching ${targetLabel ?? "a snack"}`;
    case "napping":
      return "Curled up sleeping on a soft pillow";
    case "patrol":
      return "Meandering around the studio";
    case "groom":
      return "Stretching & grooming calmly";
    case "raid":
      return `Sneaking snacks from ${targetLabel ?? "a friend"}`;
    case "caught":
      return "Chasing down stolen food";
    case "gift":
      return `Delivering ${targetLabel ?? "a snack"} to a friend`;
    case "greet":
      return `Checking in on ${targetLabel ?? name}`;
    case "milestone":
      return "Celebrating a focus milestone";
  }
}

export interface PetNeeds {
  hunger: number;
  energy: number;
  curiosity: number;
  social: number;
  studyDrive: number;
  mischief: number;
}

export type SimGoalType =
  | "work_at_office"
  | "read_book_study"
  | "perch_widget_roof"
  | "climb_edge_lookout"
  | "join_world_event"
  | "play_tag"
  | "gather_world_prop"
  | "hunt_behind_widget"
  | "raid_neighbor_biome"
  | "gift_friend"
  | "meander_patrol"
  | "groom_self"
  | "long_sleep_dwell";

export interface SimStoryEntry {
  id: number;
  timeStr: string;
  actor: CompanionId;
  text: string;
}

export interface PetStatusSummary {
  id: CompanionId;
  name: string;
  activity: string;
  carrying: WorldPropId | null;
  biomeCount: number;
  needs: PetNeeds;
}

export interface GoalScoringContext {
  id: CompanionId;
  needs: PetNeeds;
  isBreakPhase: boolean;
  hasActiveWorldEvent: boolean;
  ownBiomeCount: number;
  hasLooseWorldProp: boolean;
  hasUnlockedNudgeWidget: boolean;
  hasPerchableWidget: boolean;
  hasTagPartner: boolean;
  hasRaidableNeighbor: boolean;
  hasGiftRecipient: boolean;
}

export function createInitialNeeds(id: CompanionId): PetNeeds {
  const p = SPECIES_PROFILES[id];
  return {
    hunger: id === "panda" ? 50 : Math.round(18 + p.hungerRate * 12),
    energy: Math.round(70 - p.energyDrain * 5 + Math.random() * 22),
    curiosity: Math.round(28 + p.curiosityRate * 14),
    social: Math.round(26 + p.socialRate * 14),
    studyDrive:
      p.role === "office_coder" || p.role === "book_scholar" || p.role === "daydream_scholar"
        ? 78
        : 42,
    mischief: Math.round(14 + p.mischiefRate * 12),
  };
}

export function decayPetNeeds(
  needs: PetNeeds,
  id: CompanionId,
  dtSec: number,
  stateType: "sleep" | "work" | "active"
) {
  const p = SPECIES_PROFILES[id];
  needs.hunger = Math.min(100, needs.hunger + dtSec * 0.9 * p.hungerRate);
  if (stateType === "sleep") {
    needs.energy = Math.min(100, needs.energy + dtSec * 5.8);
  } else if (stateType === "work") {
    needs.energy = Math.max(4, needs.energy - dtSec * 0.55 * p.energyDrain);
    needs.studyDrive = Math.max(0, needs.studyDrive - dtSec * 2.2);
  } else {
    needs.energy = Math.max(4, needs.energy - dtSec * 0.68 * p.energyDrain);
  }
  needs.curiosity = Math.min(100, needs.curiosity + dtSec * 1.15 * p.curiosityRate);
  needs.social = Math.min(100, needs.social + dtSec * 1.15 * p.socialRate);
  if (stateType !== "work") {
    needs.studyDrive = Math.min(100, needs.studyDrive + dtSec * 1.3);
  }
  needs.mischief = Math.min(100, needs.mischief + dtSec * 0.95 * p.mischiefRate);
}

export function selectBestUtilityGoal(ctx: GoalScoringContext): SimGoalType {
  const { id, needs, isBreakPhase } = ctx;
  const role = SPECIES_PROFILES[id].role;
  const hNorm = needs.hunger / 100;
  const tiredNorm = (100 - needs.energy) / 100;
  const cNorm = needs.curiosity / 100;
  const sNorm = needs.social / 100;
  const dNorm = needs.studyDrive / 100;
  const mNorm = needs.mischief / 100;

  // Strongly pull companions toward shared timed world events (bonfire, pillows, boombox, picnic)
  if (ctx.hasActiveWorldEvent && Math.random() < 0.78) {
    return "join_world_event";
  }

  const candidates: Array<{ goal: SimGoalType; score: number }> = [];

  if (role === "office_coder" || id === "custom") {
    const focusBoost = isBreakPhase ? 0.15 : 0.72;
    candidates.push({
      goal: "work_at_office",
      score: (Math.pow(dNorm, 1.1) * focusBoost + (1 - tiredNorm) * 0.35) * (0.9 + Math.random() * 0.2),
    });
  }

  if (role === "book_scholar" || role === "daydream_scholar" || role === "forest_keeper" || id === "custom") {
    const studyBoost = isBreakPhase ? 0.38 : 0.78;
    candidates.push({
      goal: "read_book_study",
      score: (Math.pow(dNorm, 1.05) * studyBoost + cNorm * 0.34) * (0.9 + Math.random() * 0.2),
    });
  }

  if (
    (role === "climber_napper" ||
      role === "ledge_acrobat" ||
      role === "daydream_scholar" ||
      role === "forest_keeper" ||
      id === "fox") &&
    ctx.hasPerchableWidget
  ) {
    candidates.push({
      goal: "perch_widget_roof",
      score:
        ((role === "climber_napper" ||
        role === "ledge_acrobat" ||
        role === "daydream_scholar" ||
        role === "forest_keeper"
          ? 0.72
          : 0.25) +
          tiredNorm * 0.36 +
          cNorm * 0.34) *
        (0.88 + Math.random() * 0.24),
    });
  }

  if (
    role === "forest_keeper" ||
    role === "ledge_acrobat" ||
    role === "climber_napper" ||
    role === "daydream_scholar"
  ) {
    candidates.push({
      goal: "climb_edge_lookout",
      score:
        ((role === "forest_keeper" || role === "ledge_acrobat" || role === "daydream_scholar"
          ? 0.68
          : 0.4) +
          cNorm * 0.44 +
          (1 - tiredNorm) * 0.24) *
        (0.85 + Math.random() * 0.28),
    });
  }

  if (ctx.hasTagPartner) {
    const tagAffinity = SPECIES_PROFILES[id].playfulness * 0.36;
    const breakPlayBoost = isBreakPhase ? 0.32 : 0;
    candidates.push({
      goal: "play_tag",
      score:
        (Math.pow(sNorm, 1.15) * 0.64 + tagAffinity + breakPlayBoost) *
        (0.85 + Math.random() * 0.3),
    });
  }

  if (ctx.hasLooseWorldProp) {
    candidates.push({
      goal: "gather_world_prop",
      score: (0.45 + hNorm * 0.65 + cNorm * 0.25) * (0.9 + Math.random() * 0.2),
    });
  }

  if (ctx.hasUnlockedNudgeWidget) {
    const nudgeRole = id === "panda" ? 0.34 : id === "raccoon" || id === "cat" ? 0.26 : 0.1;
    candidates.push({
      goal: "hunt_behind_widget",
      score:
        (Math.pow(hNorm, 1.25) * 0.56 + Math.pow(cNorm, 1.2) * 0.46 + nudgeRole) *
        (0.86 + Math.random() * 0.28),
    });
  }

  if (ctx.hasRaidableNeighbor && (id === "raccoon" || id === "fox" || id === "cat")) {
    candidates.push({
      goal: "raid_neighbor_biome",
      score: (Math.pow(mNorm, 1.35) * 0.7 + hNorm * 0.28) * (0.85 + Math.random() * 0.28),
    });
  }

  if (ctx.hasGiftRecipient && ctx.ownBiomeCount > 0) {
    candidates.push({
      goal: "gift_friend",
      score: (Math.pow(sNorm, 1.35) * 0.64 + 0.12) * (0.85 + Math.random() * 0.25),
    });
  }

  candidates.push({
    goal: "meander_patrol",
    score: (0.22 + cNorm * 0.36 + (1 - tiredNorm) * 0.22) * (0.85 + Math.random() * 0.28),
  });

  candidates.push({
    goal: "groom_self",
    score: (0.2 + (1 - hNorm) * 0.24 + tiredNorm * 0.22) * (0.85 + Math.random() * 0.25),
  });

  const restRoleBoost = id === "panda" || id === "cat" ? 0.28 : 0.14;
  candidates.push({
    goal: "long_sleep_dwell",
    score:
      (Math.pow(tiredNorm, 1.25) * 1.05 + restRoleBoost + (isBreakPhase ? 0.42 : 0)) *
      (0.88 + Math.random() * 0.2),
  });

  candidates.sort((a, b) => b.score - a.score);
  const top = candidates[0]!;
  const second = candidates[1];
  if (second && top.score - second.score < 0.08 && Math.random() < 0.32) {
    return second.goal;
  }
  return top.goal;
}
