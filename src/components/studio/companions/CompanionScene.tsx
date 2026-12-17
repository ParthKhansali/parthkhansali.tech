"use client";

import { UpscaledSpriteImg } from "./UpscaledSpriteImg";
import type { SpriteUpscaleMode } from "@/lib/studio/spriteUpscaler";

const UPSCALED_SPRITE_COMPANIONS: Partial<Record<string, SpriteUpscaleMode>> = {
  totoro: "totoro",
  miku: "miku",
  shimeji: "shimeji",
};

import { useEffect, useState } from "react";
import type {
  CompanionId,
  CompanionState,
  HydrationVitality,
} from "@/types/studio";

export type PetSpritePose =
  | "idle"
  | "walk"
  | "walk_fast"
  | "run"
  | "sleep"
  | "sit"
  | "dance"
  | "think"
  | "dangle"
  | "swipe"
  | "with_ball"
  | "scratch"
  | "climb"
  | "wallgrab"
  | "jump"
  | "land";

export type OnekoSpriteKey =
  | "idle"
  | "alert"
  | "scratchSelf"
  | "scratchWallN"
  | "scratchWallS"
  | "scratchWallE"
  | "scratchWallW"
  | "tired"
  | "sleeping"
  | "N"
  | "NE"
  | "E"
  | "SE"
  | "S"
  | "SW"
  | "W"
  | "NW";

export interface CompanionSceneProps {
  companionId: CompanionId;
  state: CompanionState;
  size?: number;
  customUrl?: string | null;
  className?: string;
  label?: string;
  facing?: "left" | "right";
  spritePose?: PetSpritePose;
  onekoKey?: OnekoSpriteKey;
  hydrationVitality?: HydrationVitality;
  evolutionStage?: 1 | 2 | 3;
  showTree?: boolean;
  locked?: boolean;
}

export function studioAsset(path: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
  return path.startsWith("/") ? `${base}${path}` : path;
}

const DEFAULT_TITLES: Record<CompanionId, Record<CompanionState, string>> = {
  cat: {
    focus: "Cat companion watching from above while you study",
    break: "Cat curled up sleeping on a soft pillow",
    paused: "Cat resting calmly while timer is paused",
    loading: "Cat trotting across the desk while loading",
    error: "Cat startled by an unexpected hiccup",
    empty: "Cat waiting beside an empty shelf",
    celebrate: "Cat grooming happily after your milestone",
  },
  dog: {
    focus: "Akita pup patrolling and playing tag while you focus",
    break: "Akita lying down resting during break",
    paused: "Akita resting calmly while timer is paused",
    loading: "Akita sprinting across the canvas while loading",
    error: "Akita pawing curiously at a problem",
    empty: "Akita waiting for an item here",
    celebrate: "Akita chasing the toy ball to celebrate",
  },
  fox: {
    focus: "Red fox studying quietly with an open book",
    break: "Fox curled up sleeping on a cozy pillow",
    paused: "Fox resting calmly while paused",
    loading: "Fox trotting through while loading",
    error: "Fox poking curiously at an issue",
    empty: "Fox sitting quietly nearby",
    celebrate: "Fox playing happily after your session",
  },
  panda: {
    focus: "Red panda lounging or nibbling bamboo beside you",
    break: "Red panda sprawling flat on a pillow for a nap",
    paused: "Red panda resting while paused",
    loading: "Red panda scurrying while loading",
    error: "Red panda batting at a small error",
    empty: "Red panda waiting quietly here",
    celebrate: "Red panda rolling the toy ball",
  },
  totoro: {
    focus: "Forest spirit tending greenery and climbing screen edges",
    break: "Forest spirit sleeping peacefully on its belly",
    paused: "Forest spirit resting calmly while paused",
    loading: "Forest spirit hopping through while loading",
    error: "Forest spirit peeking curiously at an error",
    empty: "Forest spirit resting beside calm leaves",
    celebrate: "Forest spirit cheering softly for your block",
  },
  raccoon: {
    focus: "Bandit raccoon tinkering at its computer desk",
    break: "Bandit raccoon curled up resting by warm embers",
    paused: "Bandit raccoon waiting patiently while paused",
    loading: "Bandit raccoon dashing across while loading",
    error: "Bandit raccoon inspecting a weird bug",
    empty: "Bandit raccoon checking an empty shelf",
    celebrate: "Bandit raccoon celebrating your finished block",
  },
  shimeji: {
    focus: "Pocket Shimeji sitting on widgets and studying beside you",
    break: "Pocket Shimeji sprawling asleep on a pillow",
    paused: "Pocket Shimeji sitting calmly swinging its feet",
    loading: "Pocket Shimeji scooting quickly while loading",
    error: "Pocket Shimeji tilting its head curiously",
    empty: "Pocket Shimeji waiting cheerfully here",
    celebrate: "Pocket Shimeji dancing joyfully for your streak",
  },
  miku: {
    focus: "Chibi scholar daydreaming and studying with her notes",
    break: "Chibi scholar resting softly during break",
    paused: "Chibi scholar listening quietly while paused",
    loading: "Chibi scholar hurrying through while loading",
    error: "Chibi scholar pondering a tough question",
    empty: "Chibi scholar sitting patiently nearby",
    celebrate: "Chibi scholar dancing happily to celebrate",
  },
  custom: {
    focus: "Your uploaded companion focusing with you",
    break: "Your custom companion on break",
    paused: "Your custom companion paused",
    loading: "Your custom companion loading",
    error: "Your custom companion spotted an issue",
    empty: "Your custom companion waiting",
    celebrate: "Your custom companion celebrating",
  },
};

/** Exact tile coordinates from adryd325/oneko.js (32x32 tiles in 256x128 sheet) */
const ONEKO_SPRITE_SETS: Record<OnekoSpriteKey, ReadonlyArray<readonly [number, number]>> = {
  idle: [[-3, -3]],
  alert: [[-7, -3]],
  scratchSelf: [
    [-5, 0],
    [-6, 0],
    [-7, 0],
  ],
  scratchWallN: [
    [0, 0],
    [0, -1],
  ],
  scratchWallS: [
    [-7, -1],
    [-6, -2],
  ],
  scratchWallE: [
    [-2, -2],
    [-2, -3],
  ],
  scratchWallW: [
    [-4, 0],
    [-4, -1],
  ],
  tired: [[-3, -2]],
  sleeping: [
    [-2, 0],
    [-2, -1],
  ],
  N: [
    [-1, -2],
    [-1, -3],
  ],
  NE: [
    [0, -2],
    [0, -3],
  ],
  E: [
    [-3, 0],
    [-3, -1],
  ],
  SE: [
    [-5, -1],
    [-5, -2],
  ],
  S: [
    [-6, -3],
    [-7, -2],
  ],
  SW: [
    [-5, -3],
    [-6, -1],
  ],
  W: [
    [-4, -2],
    [-4, -3],
  ],
  NW: [
    [-1, 0],
    [-1, -1],
  ],
};

function resolveOnekoKey(
  state: CompanionState,
  spritePose?: PetSpritePose,
  explicitKey?: OnekoSpriteKey,
  facing?: "left" | "right"
): OnekoSpriteKey {
  if (explicitKey) return explicitKey;
  if (spritePose === "run" || spritePose === "walk" || spritePose === "walk_fast") {
    return facing === "left" ? "W" : "E";
  }
  if (spritePose === "sleep") return "sleeping";
  if (spritePose === "think" || spritePose === "sit") return "tired";
  if (spritePose === "dangle") return "alert";
  if (
    spritePose === "swipe" ||
    spritePose === "scratch" ||
    spritePose === "dance" ||
    spritePose === "with_ball"
  ) {
    return "scratchSelf";
  }
  if (state === "loading") return "E";
  if (state === "break") return "sleeping";
  if (state === "paused" || state === "empty") return "tired";
  if (state === "error") return "alert";
  if (state === "celebrate") return "scratchSelf";
  return "idle";
}

type GifCompanionId = Exclude<CompanionId, "cat" | "custom">;

const PET_SPRITE_TABLES: Record<
  GifCompanionId,
  {
    folder: string;
    prefix: string;
    poses: Partial<Record<PetSpritePose, string>>;
    defaultFile: string;
  }
> = {
  dog: {
    folder: "/pets/dog",
    prefix: "akita_",
    defaultFile: "akita_idle_8fps.gif",
    poses: {
      sleep: "akita_lie_8fps.gif",
      walk: "akita_walk_8fps.gif",
      walk_fast: "akita_walk_fast_8fps.gif",
      run: "akita_run_8fps.gif",
      swipe: "akita_swipe_8fps.gif",
      scratch: "akita_swipe_8fps.gif",
      dance: "akita_swipe_8fps.gif",
      sit: "akita_idle_8fps.gif",
      think: "akita_idle_8fps.gif",
      dangle: "akita_swipe_8fps.gif",
      with_ball: "akita_with_ball_8fps.gif",
    },
  },
  fox: {
    folder: "/pets/fox",
    prefix: "red_",
    defaultFile: "red_idle_8fps.gif",
    poses: {
      sleep: "red_lie_8fps.gif",
      walk: "red_walk_8fps.gif",
      walk_fast: "red_walk_fast_8fps.gif",
      run: "red_run_8fps.gif",
      swipe: "red_swipe_8fps.gif",
      scratch: "red_swipe_8fps.gif",
      dance: "red_swipe_8fps.gif",
      sit: "red_idle_8fps.gif",
      think: "red_swipe_8fps.gif",
      dangle: "red_idle_8fps.gif",
      with_ball: "red_with_ball_8fps.gif",
    },
  },
  panda: {
    folder: "/pets/panda",
    prefix: "brown_",
    defaultFile: "brown_idle_8fps.gif",
    poses: {
      sleep: "brown_lie_8fps.gif",
      walk: "brown_walk_8fps.gif",
      walk_fast: "brown_walk_fast_8fps.gif",
      run: "brown_run_8fps.gif",
      swipe: "brown_swipe_8fps.gif",
      scratch: "brown_swipe_8fps.gif",
      dance: "brown_swipe_8fps.gif",
      sit: "brown_idle_8fps.gif",
      think: "brown_idle_8fps.gif",
      dangle: "brown_swipe_8fps.gif",
      with_ball: "brown_with_ball_8fps.gif",
    },
  },
  totoro: {
    folder: "/pets/totoro",
    prefix: "gray_",
    defaultFile: "gray_idle_8fps.gif",
    poses: {
      sleep: "gray_lie_8fps.gif",
      walk: "gray_walk_8fps.gif",
      walk_fast: "gray_walk_8fps.gif",
      run: "gray_run_8fps.gif",
      climb: "gray_wallclimb_8fps.gif",
      wallgrab: "gray_wallgrab_8fps.gif",
      jump: "gray_jump_8fps.gif",
      land: "gray_land_8fps.gif",
      swipe: "gray_swipe_8fps.gif",
      scratch: "gray_wallclimb_8fps.gif",
      dance: "gray_swipe_8fps.gif",
      sit: "gray_idle_8fps.gif",
      think: "gray_wallgrab_8fps.gif",
      dangle: "gray_jump_8fps.gif",
      with_ball: "gray_with_ball_8fps.gif",
    },
  },
  raccoon: {
    folder: "/pets/raccoon",
    prefix: "gray_",
    defaultFile: "gray_idle_8fps.gif",
    poses: {
      sleep: "gray_lie_8fps.gif",
      walk: "gray_walk_8fps.gif",
      walk_fast: "gray_walk_fast_8fps.gif",
      run: "gray_run_8fps.gif",
      swipe: "gray_swipe_8fps.gif",
      scratch: "gray_swipe_8fps.gif",
      dance: "gray_swipe_8fps.gif",
      sit: "gray_idle_8fps.gif",
      think: "gray_idle_8fps.gif",
      dangle: "gray_swipe_8fps.gif",
      with_ball: "gray_with_ball_8fps.gif",
    },
  },
  shimeji: {
    folder: "/pets/shimeji",
    prefix: "",
    defaultFile: "idle.gif",
    poses: {
      sleep: "sleep.gif",
      walk: "walk.gif",
      walk_fast: "run.gif",
      run: "run.gif",
      sit: "sit.gif",
      dance: "dance.gif",
      think: "think.gif",
      dangle: "dangle.gif",
      swipe: "swipe.gif",
      scratch: "swipe.gif",
      climb: "climb.gif",
      wallgrab: "wallgrab.gif",
      jump: "jump.gif",
      land: "land.gif",
      with_ball: "with_ball.gif",
    },
  },
  miku: {
    folder: "/pets/miku",
    prefix: "",
    defaultFile: "idle.gif",
    poses: {
      sleep: "sleep.gif",
      walk: "walk.gif",
      walk_fast: "run.gif",
      run: "run.gif",
      sit: "sit.gif",
      dance: "dance.gif",
      think: "think.gif",
      dangle: "jump.gif",
      swipe: "swipe.gif",
      scratch: "swipe.gif",
      climb: "climb.gif",
      wallgrab: "wallgrab.gif",
      jump: "jump.gif",
      land: "land.gif",
      with_ball: "with_ball.gif",
    },
  },
};

function resolveSpritePath(
  companionId: GifCompanionId,
  state: CompanionState,
  spritePose?: PetSpritePose
): string {
  const effectivePose: PetSpritePose =
    spritePose ??
    (state === "loading"
      ? "run"
      : state === "break" || state === "paused"
      ? "sleep"
      : state === "celebrate"
      ? "dance"
      : state === "error"
      ? "swipe"
      : "idle");

  const table = PET_SPRITE_TABLES[companionId];
  const file = table.poses[effectivePose] ?? table.defaultFile;
  return `${table.folder}/${file}`;
}

export function CompanionScene({
  companionId,
  state,
  size = 64,
  customUrl,
  className = "",
  label,
  facing = "right",
  spritePose,
  onekoKey,
  hydrationVitality,
  evolutionStage,
  showTree = false,
  locked = false,
}: CompanionSceneProps) {
  void hydrationVitality;
  void evolutionStage;
  void showTree;
  void locked;
  const title = label ?? DEFAULT_TITLES[companionId]?.[state] ?? "Study companion";
  const resolvedOnekoKey = resolveOnekoKey(state, spritePose, onekoKey, facing);
  const onekoFrames = ONEKO_SPRITE_SETS[resolvedOnekoKey];

  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    if (companionId !== "cat" && !(companionId === "custom" && !customUrl)) {
      return;
    }
    if (onekoFrames.length <= 1) return;
    const intervalMs =
      resolvedOnekoKey === "sleeping"
        ? 460
        : resolvedOnekoKey.startsWith("scratch")
        ? 190
        : 140;
    const id = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % onekoFrames.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [companionId, customUrl, onekoFrames.length, resolvedOnekoKey]);

  if (companionId === "custom" && customUrl) {
    return (
      <div
        role="img"
        aria-label={title}
        title={title}
        className={`relative inline-flex shrink-0 items-center justify-center select-none ${className}`}
        style={{
          width: size,
          height: size,
          transform: facing === "left" ? "scaleX(-1)" : undefined,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={customUrl}
          alt={title}
          className={`h-full w-full object-contain ${
            state === "loading" || state === "celebrate" ? "animate-bounce" : ""
          }`}
        />
      </div>
    );
  }

  if (companionId === "cat" || companionId === "custom") {
    const [col, row] = onekoFrames[frameIndex % onekoFrames.length] ?? [-3, -3];
    return (
      <div
        role="img"
        aria-label={title}
        title={title}
        className={`studio-pixel relative inline-block shrink-0 select-none ${className}`}
        style={{
          width: size,
          height: size,
          backgroundImage: `url(${studioAsset("/pets/oneko/oneko.gif")})`,
          backgroundRepeat: "no-repeat",
          backgroundSize: `${size * 8}px ${size * 4}px`,
          backgroundPosition: `${col * size}px ${row * size}px`,
        }}
      />
    );
  }

  const gifSrc = studioAsset(resolveSpritePath(companionId, state, spritePose));
  const upscaleMode = UPSCALED_SPRITE_COMPANIONS[companionId];

  return (
    <div
      role="img"
      aria-label={title}
      title={title}
      className={`relative inline-flex shrink-0 items-end justify-center select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {upscaleMode ? (
        <UpscaledSpriteImg
          src={gifSrc}
          alt={title}
          size={size}
          facing={facing}
          mode={upscaleMode}
        />
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={gifSrc}
          alt={title}
          draggable={false}
          className="studio-pixel h-full w-full object-contain"
          style={{
            transform: facing === "left" ? "scaleX(-1)" : undefined,
          }}
        />
      )}
    </div>
  );
}
