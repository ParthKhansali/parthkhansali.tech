"use client";

import { useState } from "react";
import { IconPlay } from "@/components/ui/Icons";
import { duke } from "@/data/duke";
import { withBasePath } from "@/data/site";

export default function DukeVideo({ compact = false }: { compact?: boolean }) {
  const [playing, setPlaying] = useState(false);

  return (
    <figure className={compact ? "detail-media duke-video duke-video--compact" : "detail-media duke-video"}>
      <div className="detail-media__frame duke-video__stage">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${duke.youtubeId}?autoplay=1&rel=0`}
            title="Fix Bluetooth Volume Jumping to Max on Android | Duke Memory walkthrough"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={withBasePath(duke.videoPoster)}
              alt="Duke Memory walkthrough: multipoint Bluetooth headphones jumping from 19% to 88% on laptop disconnect, and the offline Android volume-memory fix."
              width={1280}
              height={720}
              loading={compact ? "lazy" : "eager"}
              decoding="async"
            />
            <button
              type="button"
              className="duke-video__play"
              onClick={() => setPlaying(true)}
              aria-label="Play 58-second Duke Memory walkthrough video via privacy-enhanced YouTube player"
            >
              <span className="duke-video__badge" aria-hidden="true">
                <IconPlay size={14} />
              </span>
              <span className="duke-video__label">Watch walkthrough</span>
              <span className="duke-video__meta">0:58 · 1440p60</span>
            </button>
          </>
        )}
      </div>
      <figcaption className="duke-caption">
        <span>Story &amp; 60fps Android walkthrough: Mac disconnect spike, waveform control, and ZEB-DUKE recovery.</span>
        <a className="link" href={duke.youtubeUrl} target="_blank" rel="noopener noreferrer">
          Watch on YouTube <span aria-hidden="true">↗</span>
        </a>
      </figcaption>
    </figure>
  );
}
