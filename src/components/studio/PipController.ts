import { formatDurationClock } from "@/lib/studio/studyScience";
import type { CompanionId, TimerPhase } from "@/types/studio";

interface PipSnapshot {
  displaySeconds: number;
  progress: number;
  phase: TimerPhase;
  subject: string;
  companionId: CompanionId;
  accentColor: string;
  groundColor: string;
  inkColor: string;
}

/**
 * Renders the live timer + animated ring onto an offscreen canvas and streams
 * it into an OS-level Picture-in-Picture floating window.
 */
export class StudioPipController {
  private canvas: HTMLCanvasElement | null = null;
  private video: HTMLVideoElement | null = null;
  private active = false;

  public isActive(): boolean {
    return this.active;
  }

  public async toggle(snapshot: PipSnapshot): Promise<boolean> {
    if (typeof document === "undefined") return false;

    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
      this.active = false;
      return false;
    }

    if (!document.pictureInPictureEnabled) {
      throw new Error("Picture-in-Picture is not supported in this browser.");
    }

    if (!this.canvas) {
      this.canvas = document.createElement("canvas");
      this.canvas.width = 480;
      this.canvas.height = 300;
    }

    if (!this.video) {
      this.video = document.createElement("video");
      this.video.muted = true;
      this.video.playsInline = true;
      this.video.style.position = "fixed";
      this.video.style.opacity = "0";
      this.video.style.pointerEvents = "none";
      this.video.style.width = "1px";
      this.video.style.height = "1px";
      document.body.appendChild(this.video);

      this.video.addEventListener("leavepictureinpicture", () => {
        this.active = false;
      });
    }

    this.draw(snapshot);

    if (!this.video.srcObject) {
      const stream = this.canvas.captureStream(10);
      this.video.srcObject = stream;
    }

    await this.video.play();
    await this.video.requestPictureInPicture();
    this.active = true;
    return true;
  }

  public draw(snapshot: PipSnapshot): void {
    if (!this.canvas) return;
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;

    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.fillStyle = snapshot.groundColor || "#121017";
    ctx.fillRect(0, 0, w, h);

    // Circular ring on left
    const cx = 130;
    const cy = h / 2;
    const r = 82;

    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const start = -Math.PI / 2;
    const end = start + Math.max(0.01, snapshot.progress) * Math.PI * 2;
    ctx.strokeStyle = snapshot.accentColor || "#f3a678";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, start, end);
    ctx.stroke();

    // Cute minimal mascot badge inside PiP ring
    ctx.fillStyle = snapshot.inkColor || "#f8f3eb";
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    const mascotTag =
      snapshot.companionId === "cat"
        ? "NEKO"
        : snapshot.companionId === "dog"
        ? "AKITA"
        : snapshot.companionId === "fox"
        ? "FOX"
        : snapshot.companionId === "panda"
        ? "PANDA"
        : snapshot.companionId === "totoro"
        ? "SPIRIT"
        : snapshot.companionId === "raccoon"
        ? "RACCOON"
        : snapshot.companionId === "shimeji"
        ? "SHIMEJI"
        : snapshot.companionId === "miku"
        ? "CHIBI"
        : "FOCUS";
    ctx.fillText(mascotTag, cx, cy - 22);

    const parts = formatDurationClock(snapshot.displaySeconds);
    const timeText = parts.hasHours
      ? `${parts.hours}:${parts.minutes}:${parts.seconds}`
      : `${parts.minutes}:${parts.seconds}`;

    ctx.font = "700 32px Georgia, serif";
    ctx.fillText(timeText, cx, cy + 12);

    ctx.font = "500 12px system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.fillText(
      snapshot.phase === "focus" ? "FOCUSING" : "REST BREAK",
      cx,
      cy + 36
    );

    // Right side subject summary
    ctx.textAlign = "left";
    ctx.fillStyle = snapshot.accentColor || "#f3a678";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText("CURRENTLY STUDYING", 248, 118);

    ctx.fillStyle = snapshot.inkColor || "#f8f3eb";
    ctx.font = "600 22px Georgia, serif";
    const title = (snapshot.subject || "Deep Focus").slice(0, 20);
    ctx.fillText(title, 248, 152);
  }

  public dispose(): void {
    if (this.video) {
      this.video.remove();
      this.video = null;
    }
    this.canvas = null;
    this.active = false;
  }
}
