"use client";

import { useEffect, useRef, useState } from "react";
import {
  getUpscaledGifSequence,
  peekUpscaledGifSequence,
  type SpriteUpscaleMode,
  type UpscaledGifSequence,
} from "@/lib/studio/spriteUpscaler";

interface UpscaledSpriteImgProps {
  src: string;
  alt: string;
  size: number;
  facing: "left" | "right";
  mode?: SpriteUpscaleMode;
}

function drawFrameCrisp(
  canvas: HTMLCanvasElement,
  seq: UpscaledGifSequence,
  frameIdx: number,
  displaySize: number
) {
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const targetPx = Math.max(1, Math.round(displaySize * dpr));
  if (canvas.width !== targetPx || canvas.height !== targetPx) {
    canvas.width = targetPx;
    canvas.height = targetPx;
  }

  const ctx = canvas.getContext("2d");
  const frame = seq.frames[frameIdx % seq.frames.length];
  if (!ctx || !frame) return;

  ctx.clearRect(0, 0, targetPx, targetPx);
  // Keep pixel art edges razor-sharp like oneko cat and bandit raccoon (zero blur)
  ctx.imageSmoothingEnabled = false;

  const srcW = frame.canvas.width;
  const srcH = frame.canvas.height;
  const scale = Math.min(targetPx / srcW, targetPx / srcH);
  const drawW = Math.round(srcW * scale);
  const drawH = Math.round(srcH * scale);
  const dx = Math.round((targetPx - drawW) / 2);
  const dy = Math.round((targetPx - drawH) / 2);

  ctx.drawImage(frame.canvas, dx, dy, drawW, drawH);
}

/**
 * Renders animated GIF sprites upscaled frame-by-frame cleanly with crisp pixelated
 * rendering (no bilinear blur) so original character details and outlines shine.
 */
export function UpscaledSpriteImg({
  src,
  alt,
  size,
  facing,
  mode = "shimeji",
}: UpscaledSpriteImgProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const syncSeq = peekUpscaledGifSequence(src, mode);
  const [loaded, setLoaded] = useState<{
    key: string;
    seq: UpscaledGifSequence | null;
  } | null>(null);

  const reqKey = `${mode}:${src}`;
  const activeSeq =
    syncSeq ?? (loaded && loaded.key === reqKey ? loaded.seq : null);

  useEffect(() => {
    if (syncSeq) return;
    let cancelled = false;

    getUpscaledGifSequence(src, mode)
      .then((seq) => {
        if (!cancelled) {
          setLoaded({ key: reqKey, seq });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoaded({ key: reqKey, seq: null });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [src, mode, reqKey, syncSeq]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeSeq || activeSeq.frames.length === 0) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let frameIdx = 0;
    let timerId: number | null = null;

    const step = () => {
      drawFrameCrisp(canvas, activeSeq, frameIdx, size);
      if (reduceMotion || activeSeq.frames.length <= 1) return;
      const delay =
        activeSeq.frames[frameIdx % activeSeq.frames.length]?.durationMs ?? 100;
      frameIdx = (frameIdx + 1) % activeSeq.frames.length;
      timerId = window.setTimeout(step, delay);
    };

    step();

    return () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [activeSeq, size]);

  if (activeSeq) {
    return (
      <canvas
        ref={canvasRef}
        aria-label={alt}
        className="studio-pixel pointer-events-none h-full w-full"
        style={{
          transform: facing === "left" ? "scaleX(-1)" : undefined,
        }}
      />
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      draggable={false}
      className="studio-pixel h-full w-full object-contain"
      style={{
        transform: facing === "left" ? "scaleX(-1)" : undefined,
      }}
    />
  );
}
