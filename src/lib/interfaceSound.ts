let context: AudioContext | undefined;
let idle: number | undefined;
let lastClick = -Infinity;

export function releaseInterfaceSound() {
  clearTimeout(idle);
  lastClick = -Infinity;
  void context?.close().catch(() => {});
  context = undefined;
}

/** Call synchronously from an opted-in user gesture. No assets or background loop. */
export function playInterfaceSound(kind: "tap" | "on" | "navigate") {
  if (typeof AudioContext === "undefined" || document.hidden || navigator.userActivation?.isActive === false) return;
  if (performance.now() - lastClick < 70) return;

  try {
    const audio = (context ??= new AudioContext({ latencyHint: "interactive" }));
    if (audio.state === "suspended") void audio.resume().catch(() => {});
    lastClick = performance.now();
    clearTimeout(idle);
    idle = window.setTimeout(releaseInterfaceSound, 1500);

    const start = audio.currentTime;
    function pulse(hz: number, endHz: number, peak: number, length: number, delay = 0) {
      const at = start + delay;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.setValueAtTime(hz, at);
      tone.frequency.exponentialRampToValueAtTime(endHz, at + length);
      volume.gain.setValueAtTime(0, at);
      volume.gain.linearRampToValueAtTime(peak, at + 0.002);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + length);
      tone.connect(volume).connect(audio.destination);
      tone.start(at);
      tone.stop(at + length);
    }

    if (kind === "on") {
      pulse(523, 523, 0.035, 0.065);
      pulse(784, 784, 0.03, 0.085, 0.046);
    } else {
      // A short upper transient and a damped, lower keycap sound.
      pulse(1520, 630, 0.017, 0.016);
      pulse(kind === "tap" ? 480 : 650, 155, 0.055, 0.047);
    }
  } catch {
    // A blocked audio device must never interfere with navigation.
    releaseInterfaceSound();
  }
}
