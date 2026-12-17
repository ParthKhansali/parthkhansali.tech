import { studioAsset } from "@/components/studio/companions/CompanionScene";
import type { ChimeSoundId, SoundChannelLevels } from "@/types/studio";

type ChannelName = keyof SoundChannelLevels;

interface ActiveChannelNodes {
  gain: GainNode;
  cleanup: () => void;
}

interface FilterPreset {
  highpassHz?: number;
  lowpassHz?: number;
  lowshelfDb?: number;
  lowshelfHz?: number;
}

/**
 * Hybrid Sample + DSP Web Audio Engine:
 * Plays local CC0/CC-BY recordings in `public/sounds/` with equal-power overlap
 * crossfading so MP3/OGG loops never click or drift, shaped through warm analog filters
 * (including a two-layer Minecraft-style muffled hearth fireplace bed).
 */
class StudioSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private channels = new Map<ChannelName, ActiveChannelNodes>();
  private bufferCache = new Map<string, AudioBuffer>();
  private pendingLoads = new Map<string, Promise<AudioBuffer | null>>();
  private smoothBrownBuffer: AudioBuffer | null = null;
  private softNoiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (this.ctx && this.ctx.state === "closed") {
      this.ctx = null;
      this.masterGain = null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.72;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private loadBuffer(assetPath: string, ctx: AudioContext): Promise<AudioBuffer | null> {
    const url = studioAsset(assetPath);
    const cached = this.bufferCache.get(url);
    if (cached) return Promise.resolve(cached);

    const inflight = this.pendingLoads.get(url);
    if (inflight) return inflight;

    const task = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`Audio load HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.bufferCache.set(url, decoded);
        this.pendingLoads.delete(url);
        return decoded;
      })
      .catch(() => {
        this.pendingLoads.delete(url);
        return null;
      });

    this.pendingLoads.set(url, task);
    return task;
  }

  private getSmoothBrownBuffer(ctx: AudioContext): AudioBuffer {
    if (this.smoothBrownBuffer) return this.smoothBrownBuffer;
    const length = ctx.sampleRate * 6;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      let last1 = 0;
      let last2 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        last1 = (last1 + 0.018 * white) / 1.018;
        last2 = (last2 + 0.045 * last1) / 1.045;
        data[i] = Math.max(-0.95, Math.min(0.95, last2 * 3.1));
      }
    }
    this.smoothBrownBuffer = buffer;
    return buffer;
  }

  private getSoftNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.softNoiseBuffer) return this.softNoiseBuffer;
    const length = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
      }
    }
    this.softNoiseBuffer = buffer;
    return buffer;
  }

  private attachFilterChain(
    ctx: AudioContext,
    destination: AudioNode,
    preset: FilterPreset
  ): AudioNode {
    let head: AudioNode = destination;
    if (preset.lowshelfDb && preset.lowshelfHz) {
      const shelf = ctx.createBiquadFilter();
      shelf.type = "lowshelf";
      shelf.frequency.value = preset.lowshelfHz;
      shelf.gain.value = preset.lowshelfDb;
      shelf.connect(head);
      head = shelf;
    }
    if (preset.lowpassHz) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = preset.lowpassHz;
      lp.Q.value = 0.65;
      lp.connect(head);
      head = lp;
    }
    if (preset.highpassHz) {
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = preset.highpassHz;
      hp.Q.value = 0.7;
      hp.connect(head);
      head = hp;
    }
    return head;
  }

  /**
   * Seamless overlapping slice looper: skips MP3 head/tail padding (~70ms) and crossfades
   * cleanly between iterations so real recordings loop invisibly with zero clicks.
   */
  private startSeamlessSampleLayer(
    ctx: AudioContext,
    buffer: AudioBuffer,
    destination: AudioNode,
    gainScale = 1
  ): () => void {
    let stopped = false;
    const activeSources = new Set<AudioBufferSourceNode>();
    let timerId = 0;

    const edgePad = buffer.duration > 1.8 ? 0.07 : 0.01;
    const usableDuration = Math.max(0.4, buffer.duration - edgePad * 2);
    const fadeSec = Math.min(0.45, usableDuration * 0.22);

    const schedulePass = (startAt: number) => {
      if (stopped) return;
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startAt);
      env.gain.linearRampToValueAtTime(gainScale, startAt + fadeSec);
      env.gain.setValueAtTime(gainScale, Math.max(startAt + fadeSec, startAt + usableDuration - fadeSec));
      env.gain.linearRampToValueAtTime(0.0001, startAt + usableDuration);

      src.connect(env);
      env.connect(destination);

      src.start(startAt, edgePad, usableDuration);
      src.stop(startAt + usableDuration + 0.02);
      activeSources.add(src);
      src.onended = () => {
        activeSources.delete(src);
      };

      const nextTriggerMs = Math.max(250, (usableDuration - fadeSec) * 1000 - 40);
      timerId = window.setTimeout(() => {
        if (!stopped) {
          const nextStart = Math.max(ctx.currentTime + 0.02, startAt + usableDuration - fadeSec);
          schedulePass(nextStart);
        }
      }, nextTriggerMs);
    };

    schedulePass(ctx.currentTime + 0.02);

    return () => {
      stopped = true;
      window.clearTimeout(timerId);
      activeSources.forEach((s) => {
        try {
          s.stop();
        } catch {
          // already ended
        }
      });
      activeSources.clear();
    };
  }

  private createSampleBackedChannel(
    ctx: AudioContext,
    channelGain: GainNode,
    layers: Array<{ path: string; scale: number; filter: FilterPreset }>,
    fallbackBuilder?: (ctx: AudioContext, target: GainNode) => () => void
  ): ActiveChannelNodes {
    let cleanedUp = false;
    const layerCleanups: Array<() => void> = [];
    let fallbackCleanup: (() => void) | null = null;

    Promise.all(layers.map((l) => this.loadBuffer(l.path, ctx))).then((buffers) => {
      if (cleanedUp) return;
      const validPairs = layers
        .map((layer, idx) => ({ layer, buf: buffers[idx] }))
        .filter((x): x is { layer: (typeof layers)[number]; buf: AudioBuffer } => x.buf !== null);

      if (validPairs.length === 0) {
        if (fallbackBuilder) {
          fallbackCleanup = fallbackBuilder(ctx, channelGain);
        }
        return;
      }

      validPairs.forEach(({ layer, buf }) => {
        const filteredInput = this.attachFilterChain(ctx, channelGain, layer.filter);
        layerCleanups.push(this.startSeamlessSampleLayer(ctx, buf, filteredInput, layer.scale));
      });
    });

    return {
      gain: channelGain,
      cleanup: () => {
        cleanedUp = true;
        layerCleanups.forEach((fn) => fn());
        fallbackCleanup?.();
        channelGain.disconnect();
      },
    };
  }

  private createCreamyKeyFallback(ctx: AudioContext, channelGain: GainNode): () => void {
    const noise = this.getSoftNoiseBuffer(ctx);
    const interval = window.setInterval(() => {
      if (!this.ctx || channelGain.gain.value < 0.015 || Math.random() > 0.62) return;
      const now = ctx.currentTime;

      // Damped PBT/pom thock click: bandpass transient + muted switch body thud
      const click = ctx.createBufferSource();
      click.buffer = noise;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 820 + Math.random() * 520;
      bp.Q.value = 1.6;
      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0.001, now);
      clickGain.gain.exponentialRampToValueAtTime(0.22, now + 0.004);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
      click.connect(bp);
      bp.connect(clickGain);
      clickGain.connect(channelGain);
      click.start(now, Math.random() * 2, 0.03);

      const body = ctx.createOscillator();
      body.type = "sine";
      body.frequency.setValueAtTime(125 + Math.random() * 35, now);
      body.frequency.exponentialRampToValueAtTime(58, now + 0.028);
      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.001, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.14, now + 0.003);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      body.connect(bodyGain);
      bodyGain.connect(channelGain);
      body.start(now);
      body.stop(now + 0.036);
    }, 145);

    return () => window.clearInterval(interval);
  }

  private createChannel(name: ChannelName, ctx: AudioContext): ActiveChannelNodes {
    const channelGain = ctx.createGain();
    channelGain.gain.value = 0;
    if (this.masterGain) {
      channelGain.connect(this.masterGain);
    }

    if (name === "rain") {
      return this.createSampleBackedChannel(ctx, channelGain, [
        {
          path: "/sounds/rain.mp3",
          scale: 0.95,
          filter: { highpassHz: 95, lowpassHz: 5200 },
        },
      ]);
    }

    if (name === "fireplace") {
      // Cozy Minecraft hearth profile: deep cabin stove warmth + softly rolled-off oak crackle
      return this.createSampleBackedChannel(ctx, channelGain, [
        {
          path: "/sounds/fireplace-rumble.mp3",
          scale: 0.72,
          filter: { lowpassHz: 340, lowshelfHz: 120, lowshelfDb: 4 },
        },
        {
          path: "/sounds/fireplace-crackle.mp3",
          scale: 0.68,
          filter: { highpassHz: 240, lowpassHz: 2800 },
        },
      ]);
    }

    if (name === "cafe") {
      return this.createSampleBackedChannel(ctx, channelGain, [
        {
          path: "/sounds/cafe.mp3",
          scale: 0.78,
          filter: { highpassHz: 110, lowpassHz: 2600, lowshelfHz: 200, lowshelfDb: 2.5 },
        },
      ]);
    }

    if (name === "night") {
      return this.createSampleBackedChannel(ctx, channelGain, [
        {
          path: "/sounds/night.mp3",
          scale: 0.75,
          filter: { highpassHz: 140, lowpassHz: 5800 },
        },
      ]);
    }

    if (name === "keyboard") {
      return this.createSampleBackedChannel(
        ctx,
        channelGain,
        [
          {
            path: "/sounds/keyboard.ogg",
            scale: 0.85,
            filter: { highpassHz: 120, lowpassHz: 3800, lowshelfHz: 160, lowshelfDb: 2 },
          },
        ],
        (c, target) => this.createCreamyKeyFallback(c, target)
      );
    }

    // Velvety double-integrated stereo brown noise
    const src = ctx.createBufferSource();
    src.buffer = this.getSmoothBrownBuffer(ctx);
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 340;
    const warm = ctx.createBiquadFilter();
    warm.type = "lowshelf";
    warm.frequency.value = 110;
    warm.gain.value = 3.5;

    src.connect(lp);
    lp.connect(warm);
    warm.connect(channelGain);
    src.start();

    return {
      gain: channelGain,
      cleanup: () => {
        src.stop();
        channelGain.disconnect();
      },
    };
  }

  public sync(levels: SoundChannelLevels, masterVolume: number, muted: boolean): void {
    const anyActive =
      !muted &&
      masterVolume > 0 &&
      Object.values(levels).some((value) => value > 0.01);

    if (!anyActive) {
      if (this.masterGain && this.ctx && this.ctx.state !== "closed") {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.masterGain.gain.setTargetAtTime(
      muted ? 0 : Math.max(0, Math.min(1, masterVolume)),
      ctx.currentTime,
      0.08
    );

    (Object.keys(levels) as ChannelName[]).forEach((name) => {
      const targetLevel = levels[name];
      const existing = this.channels.get(name);
      if (targetLevel > 0.01) {
        const node = existing ?? this.createChannel(name, ctx);
        if (!existing) {
          this.channels.set(name, node);
        }
        node.gain.gain.setTargetAtTime(targetLevel * 0.72, ctx.currentTime, 0.14);
      } else if (existing) {
        existing.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      }
    });
  }

  public playUiTap(masterVolume: number, muted: boolean, pitch: "start" | "pause" | "mode" = "mode"): void {
    if (muted || masterVolume <= 0.02) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.min(0.14, masterVolume * 0.14);

    // Warm marimba-like wooden tick instead of a cold digital beep
    const baseFreq = pitch === "start" ? 523.25 : pitch === "pause" ? 392.0 : 440.0;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * (pitch === "start" ? 1.12 : 0.94), now + 0.06);

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1400;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playChime(chime: ChimeSoundId, masterVolume: number, muted: boolean): void {
    if (muted || chime === "none") return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const vol = Math.max(0.18, Math.min(1, masterVolume)) * 0.65;

    if (chime === "singing-bowl" || chime === "soft-bell") {
      const path = chime === "singing-bowl" ? "/sounds/singing-bowl.m4a" : "/sounds/soft-bell.m4a";
      void this.loadBuffer(path, ctx).then((buf) => {
        if (ctx.state === "closed") return;
        if (buf) {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = 5200;
          const gain = ctx.createGain();
          gain.gain.value = vol;
          src.connect(lp);
          lp.connect(gain);
          gain.connect(ctx.destination);
          src.start();
          return;
        }
        this.playSynthBowlFallback(ctx, chime, vol);
      });
      return;
    }

    // Warm suspended Maj9 chord pad
    const now = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1650;
    lp.connect(ctx.destination);

    [261.63, 329.63, 392.0, 493.88, 587.33].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const offset = idx * 0.085;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime((vol * 0.24) / (1 + idx * 0.18), now + offset + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 2.4);
      osc.connect(gain);
      gain.connect(lp);
      osc.start(now + offset);
      osc.stop(now + offset + 2.45);
    });
  }

  public playWaterDrop(
    masterVolume: number,
    muted: boolean,
    variant: "nudge" | "glug" | "drain" | "bloom" = "nudge"
  ): void {
    if (muted || masterVolume <= 0.02) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.min(0.15, Math.max(0.05, masterVolume * 0.14));

    const playBubble = (startOffset: number, startHz: number, endHz: number, dur: number) => {
      const start = now + startOffset;
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(startHz, start);
      osc.frequency.exponentialRampToValueAtTime(endHz, start + dur);

      lp.type = "lowpass";
      lp.frequency.value = 2200;

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.01);
    };

    if (variant === "bloom") {
      playBubble(0, 440, 880, 0.11);
      playBubble(0.08, 587, 1174, 0.12);
      playBubble(0.16, 784, 1568, 0.15);
    } else if (variant === "drain") {
      playBubble(0, 580, 290, 0.12);
    } else if (variant === "glug") {
      playBubble(0, 440, 920, 0.095);
      playBubble(0.075, 580, 1280, 0.11);
    } else {
      playBubble(0, 520, 1080, 0.13);
    }
  }

  private playSynthBowlFallback(ctx: AudioContext, chime: "singing-bowl" | "soft-bell", vol: number) {
    const now = ctx.currentTime;
    const partials =
      chime === "singing-bowl"
        ? [293.66, 815.0, 1490.0]
        : [523.25, 783.99];
    partials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = now + (chime === "soft-bell" ? idx * 0.14 : 0);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime((vol * 0.32) / (idx + 1), start + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + (chime === "singing-bowl" ? 3.2 : 1.8));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 3.3);
    });
  }

  public dispose(): void {
    this.channels.forEach((node) => {
      try {
        node.cleanup();
      } catch {
        // Ignore already-stopped nodes on unmount
      }
    });
    this.channels.clear();
    const ctx = this.ctx;
    this.ctx = null;
    this.masterGain = null;
    if (ctx && ctx.state !== "closed") {
      void ctx.close().catch(() => undefined);
    }
  }
}

export const soundEngine = new StudioSoundEngine();
