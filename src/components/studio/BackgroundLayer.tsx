"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CompanionScene,
  studioAsset,
} from "@/components/studio/companions/CompanionScene";
import type {
  BackgroundSettings,
  CanvasSceneId,
  CompanionId,
} from "@/types/studio";

interface BackgroundLayerProps {
  background: BackgroundSettings;
  activeBgUrl: string | null;
  activeBgMime: string;
  companionId: CompanionId;
  customCompanionUrl: string | null;
}

const SCENE_MEDIA_MAP: Record<
  CanvasSceneId,
  {
    src: string;
    videoSrc?: string;
    fgSrc?: string;
    pixelated?: boolean;
    objectPosition?: string;
    bgColor: string;
  }
> = {
  "sunset-selfie-cat": {
    src: "/scenes/meow/sunset-selfie-cat.jpg",
    objectPosition: "35% center",
    bgColor: "#1b1410",
  },
  "sleepy-doorcam-cat": {
    src: "/scenes/meow/sleepy-doorcam-cat.jpg",
    objectPosition: "75% bottom",
    bgColor: "#0e1014",
  },
  "peeping-kitten": {
    src: "/scenes/meow/peeping-kitten.jpg",
    objectPosition: "78% center",
    bgColor: "#14100d",
  },
  "four-cats-gang": {
    src: "/scenes/meow/four-cats-gang-poster.jpg",
    videoSrc: "/scenes/meow/four-cats-gang.mp4",
    objectPosition: "center bottom",
    bgColor: "#050505",
  },
  "snowy-leopard-paw": {
    src: "/scenes/meow/snowy-leopard-paw.jpg",
    objectPosition: "65% center",
    bgColor: "#13171d",
  },
  "dancing-night-cat": {
    src: "/scenes/meow/dancing-night-cat-poster.jpg",
    videoSrc: "/scenes/meow/dancing-night-cat.mp4",
    objectPosition: "center center",
    bgColor: "#09090b",
  },
  "sakura-leopard-paw": {
    src: "/scenes/meow/sakura-leopard-paw.jpg",
    objectPosition: "72% center",
    bgColor: "#241920",
  },
  "nightvision-beer-cat": {
    src: "/scenes/meow/nightvision-beer-cat.jpg",
    objectPosition: "42% bottom",
    bgColor: "#0b140d",
  },
  "kyoto-cafe": {
    src: "/scenes/kyoto-cafe.jpg",
    objectPosition: "center center",
    bgColor: "#14110f",
  },
  "kyoto-dusk-river": {
    src: "/scenes/kyoto-dusk-river.jpg",
    objectPosition: "center center",
    bgColor: "#0e131b",
  },
  "reading-room": {
    src: "/scenes/reading-room.jpg",
    objectPosition: "center center",
    bgColor: "#17110d",
  },
  "forest-mist": {
    src: "/scenes/forest-mist.jpg",
    objectPosition: "center center",
    bgColor: "#0e1612",
  },
  "ryoanji-garden": {
    src: "/scenes/ryoanji-garden.jpg",
    objectPosition: "center center",
    bgColor: "#232a24",
  },
  "pixel-library": {
    src: "/scenes/pixel-library-bg.png",
    fgSrc: "/scenes/pixel-library-fg.png",
    pixelated: true,
    objectPosition: "center bottom",
    bgColor: "#18141c",
  },
  "pixel-winter": {
    src: "/scenes/pixel-winter-bg.png",
    pixelated: true,
    objectPosition: "center center",
    bgColor: "#0f1722",
  },
};

function extractYouTubeEmbedUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    let videoId = "";
    if (url.hostname.includes("youtu.be")) {
      videoId = url.pathname.replace(/^\//, "").split("/")[0] ?? "";
    } else if (url.searchParams.get("v")) {
      videoId = url.searchParams.get("v") ?? "";
    } else if (url.pathname.includes("/embed/")) {
      videoId = url.pathname.split("/embed/")[1]?.split("/")[0] ?? "";
    } else if (url.pathname.includes("/shorts/")) {
      videoId = url.pathname.split("/shorts/")[1]?.split("/")[0] ?? "";
    }
    if (!videoId || !/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) return null;
    return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}&controls=0&modestbranding=1&rel=0`;
  } catch {
    return null;
  }
}

export function BackgroundLayer({
  background,
  activeBgUrl,
  activeBgMime,
  companionId,
  customCompanionUrl,
}: BackgroundLayerProps) {
  const [failedSourceKey, setFailedSourceKey] = useState<string | null>(null);
  const sourceKey = `${background.kind}:${background.uploadedAssetId ?? ""}:${background.mediaUrl}:${background.youtubeUrl}`;
  const mediaLoadError = failedSourceKey === sourceKey;

  const youtubeEmbed = useMemo(
    () => extractYouTubeEmbedUrl(background.youtubeUrl),
    [background.youtubeUrl]
  );

  const isUploadedVideo =
    activeBgMime.startsWith("video/") ||
    /\.(mp4|webm|mov|m4v)$/i.test(activeBgMime);

  const filterStyle = [
    background.blurPx > 0 ? `blur(${background.blurPx}px)` : "",
    background.warmthFilter !== 0
      ? `sepia(${Math.max(0, background.warmthFilter)}%) saturate(${
          100 + background.warmthFilter * 0.5
        }%)`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const [liteMotion, setLiteMotion] = useState(false);

  useEffect(() => {
    const sync = () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const lite = document.documentElement.dataset.perf === "lite";
      setLiteMotion(reduced || lite);
    };
    sync();
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener("change", sync);
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-perf"] });
    return () => {
      mq.removeEventListener("change", sync);
      obs.disconnect();
    };
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {background.kind === "solid" && (
        <div
          className="absolute inset-0"
          style={{ backgroundColor: background.solidColor }}
        />
      )}

      {background.kind === "scene" && (
        <PhotographicScene
          sceneId={background.sceneId}
          filterStyle={filterStyle}
          blurPx={background.blurPx}
          preferPosterOnly={liteMotion}
        />
      )}

      {background.kind === "uploaded-media" && activeBgUrl && !mediaLoadError && (
        <div
          className="absolute inset-0"
          style={{
            filter: filterStyle || undefined,
            transform: background.blurPx > 0 ? "scale(1.06)" : undefined,
          }}
        >
          {isUploadedVideo ? (
            <video
              key={activeBgUrl}
              src={activeBgUrl}
              autoPlay
              loop
              muted
              playsInline
              onError={() => setFailedSourceKey(sourceKey)}
              className="h-full w-full object-cover"
            />
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={activeBgUrl}
              alt=""
              onError={() => setFailedSourceKey(sourceKey)}
              className="h-full w-full object-cover"
            />
          )}
        </div>
      )}

      {background.kind === "media-url" && background.mediaUrl && !mediaLoadError && (
        <div
          className="absolute inset-0"
          style={{
            filter: filterStyle || undefined,
            transform: background.blurPx > 0 ? "scale(1.06)" : undefined,
          }}
        >
          {background.mediaUrlIsVideo ||
          /\.(mp4|webm|mov)(\?|$)/i.test(background.mediaUrl) ? (
            <video
              key={background.mediaUrl}
              src={background.mediaUrl}
              autoPlay
              loop
              muted
              playsInline
              onError={() => setFailedSourceKey(sourceKey)}
              className="h-full w-full object-cover"
            />
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={background.mediaUrl}
              alt=""
              onError={() => setFailedSourceKey(sourceKey)}
              className="h-full w-full object-cover"
            />
          )}
        </div>
      )}

      {background.kind === "youtube" && youtubeEmbed && (
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ filter: filterStyle || undefined }}
        >
          <iframe
            title="Ambient study background video"
            src={youtubeEmbed}
            allow="autoplay; encrypted-media"
            className="h-[120%] w-[120%] -translate-x-[8%] -translate-y-[8%] border-0"
          />
        </div>
      )}

      {mediaLoadError && (
        <div className="absolute inset-x-0 top-20 z-10 flex justify-center px-4">
          <div className="studio-panel pointer-events-auto flex items-center gap-3 rounded-2xl px-4 py-2.5 text-xs">
            <CompanionScene
              companionId={companionId}
              state="error"
              size={38}
              customUrl={customCompanionUrl}
            />
            <span>
              Background media could not load. Check the URL or file, or pick another scene in Customize.
            </span>
          </div>
        </div>
      )}

      {/* Subtle cinema vignette for effortless numeral contrast */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background: `linear-gradient(180deg, rgba(10, 9, 14, ${
            background.dimOpacity * 0.85
          }) 0%, rgba(10, 9, 14, ${background.dimOpacity * 0.55}) 50%, rgba(10, 9, 14, ${
            Math.min(0.86, background.dimOpacity + 0.16)
          }) 100%)`,
        }}
      />
    </div>
  );
}

function PhotographicScene({
  sceneId,
  filterStyle,
  blurPx,
  preferPosterOnly,
}: {
  sceneId: CanvasSceneId;
  filterStyle: string;
  blurPx: number;
  preferPosterOnly: boolean;
}) {
  const entry = SCENE_MEDIA_MAP[sceneId] ?? SCENE_MEDIA_MAP["kyoto-cafe"];
  return (
    <div
      className="absolute inset-0"
      style={{
        backgroundColor: entry.bgColor,
        filter: filterStyle || undefined,
        transform: blurPx > 0 ? "scale(1.06)" : undefined,
      }}
    >
      {entry.videoSrc && !preferPosterOnly ? (
        <video
          key={sceneId}
          src={studioAsset(entry.videoSrc)}
          poster={studioAsset(entry.src)}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          disablePictureInPicture
          className="pointer-events-none h-full w-full object-cover"
          style={{
            objectPosition: entry.objectPosition ?? "center center",
          }}
        />
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={studioAsset(entry.src)}
          alt=""
          draggable={false}
          className={`h-full w-full object-cover ${
            entry.pixelated ? "studio-pixel" : ""
          }`}
          style={{
            objectPosition: entry.objectPosition ?? "center center",
          }}
        />
      )}
      {entry.fgSrc && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={studioAsset(entry.fgSrc)}
          alt=""
          draggable={false}
          className="studio-pixel pointer-events-none absolute inset-x-0 bottom-0 h-14 w-full object-cover object-bottom"
        />
      )}
    </div>
  );
}
