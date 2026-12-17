"use client";

import { useRef } from "react";
import { MuteIcon, PauseIcon, PlayIcon, UploadIcon, VolumeIcon } from "@/components/studio/StudyIcons";
import { soundEngine } from "@/lib/studio/soundEngine";
import type { ChimeSoundId, MediaAssetMeta, SoundChannelLevels, SoundSettings } from "@/types/studio";

interface SoundWidgetProps {
  sound: SoundSettings;
  audioAssets: MediaAssetMeta[];
  onUpdateSound: (patch: Partial<SoundSettings>) => void;
  onUploadAudio: (file: File) => void;
}

const CHANNEL_LABELS: Array<{ key: keyof SoundChannelLevels; label: string }> = [
  { key: "fireplace", label: "Cozy Hearth Fireplace" },
  { key: "rain", label: "Rain on Roof" },
  { key: "brownNoise", label: "Velvet Brown Noise" },
  { key: "cafe", label: "Library / Cafe" },
  { key: "keyboard", label: "Mechanical Keys" },
  { key: "night", label: "Night Crickets" },
];

export function SoundWidget({
  sound,
  audioAssets,
  onUpdateSound,
  onUploadAudio,
}: SoundWidgetProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="flex flex-col gap-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onUpdateSound({ muted: !sound.muted })}
          className="studio-btn !min-h-8 shrink-0 !px-3 text-xs"
        >
          {sound.muted ? (
            <>
              <MuteIcon className="h-3.5 w-3.5 text-rose-400" />
              <span>Muted</span>
            </>
          ) : (
            <>
              <VolumeIcon className="h-3.5 w-3.5 text-[var(--st-accent)]" />
              <span>Sound On</span>
            </>
          )}
        </button>

        <div className="flex min-w-0 items-center gap-2">
          <label htmlFor="master-vol" className="text-[11px] opacity-75">
            Master
          </label>
          <input
            id="master-vol"
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={sound.masterVolume}
            onChange={(e) =>
              onUpdateSound({ masterVolume: Number(e.target.value) })
            }
            className="w-20 max-w-full min-w-0 accent-[var(--st-accent)]"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        {CHANNEL_LABELS.map((ch) => (
          <div key={ch.key} className="flex items-center justify-between gap-2">
            <label
              htmlFor={`snd-${ch.key}`}
              className="min-w-0 flex-1 truncate text-[11px] opacity-85"
            >
              {ch.label}
            </label>
            <input
              id={`snd-${ch.key}`}
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={sound.channels[ch.key]}
              onChange={(e) =>
                onUpdateSound({
                  channels: {
                    ...sound.channels,
                    [ch.key]: Number(e.target.value),
                  },
                })
              }
              className="w-20 max-w-[48%] shrink-0 accent-[var(--st-accent)] sm:w-28"
            />
          </div>
        ))}
      </div>

      {/* Completion Chime & Local Audio Track */}
      <div className="space-y-2 border-t border-[var(--st-border)] pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="chime-select" className="text-[11px] opacity-75">
            Alert Chime
          </label>
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1">
            <select
              id="chime-select"
              value={sound.chime}
              onChange={(e) =>
                onUpdateSound({ chime: e.target.value as ChimeSoundId })
              }
              className="min-w-0 max-w-full rounded-lg border border-[var(--st-border)] bg-[var(--st-card-well)] px-2 py-0.5 text-[11px]"
            >
              <option value="singing-bowl">Singing Bowl</option>
              <option value="soft-bell">Soft Bell</option>
              <option value="harmonic">Warm Chord</option>
              <option value="none">Silent</option>
            </select>
            <button
              type="button"
              onClick={() =>
                soundEngine.playChime(
                  sound.chime,
                  sound.masterVolume,
                  sound.muted
                )
              }
              className="shrink-0 rounded-lg border border-[var(--st-border)] px-2 py-0.5 text-[10px] hover:border-[var(--st-accent)]"
            >
              Test
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadAudio(f);
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--st-border)] px-2.5 py-1 text-[11px] hover:border-[var(--st-accent)]"
          >
            <UploadIcon className="h-3 w-3" />
            <span>Add Local MP3/WAV</span>
          </button>

          {sound.customAudioAssetId && (
            <button
              type="button"
              onClick={() =>
                onUpdateSound({ customAudioPlaying: !sound.customAudioPlaying })
              }
              className="inline-flex items-center gap-1 rounded-full bg-[var(--st-accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--st-on-accent)]"
            >
              {sound.customAudioPlaying ? (
                <>
                  <PauseIcon className="h-3 w-3" />
                  <span>Pause Track</span>
                </>
              ) : (
                <>
                  <PlayIcon className="h-3 w-3" />
                  <span>Play Track</span>
                </>
              )}
            </button>
          )}
        </div>

        {audioAssets.length > 0 && (
          <select
            aria-label="Saved local audio track"
            value={sound.customAudioAssetId ?? ""}
            onChange={(e) =>
              onUpdateSound({
                customAudioAssetId: e.target.value || null,
                customAudioPlaying: Boolean(e.target.value),
              })
            }
            className="w-full rounded-lg border border-[var(--st-border)] bg-[var(--st-card-well)] px-2 py-1 text-[11px]"
          >
            <option value="">No local audio selected</option>
            {audioAssets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}
