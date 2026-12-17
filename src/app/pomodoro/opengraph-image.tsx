import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const alt =
  "Plomodoro: Online Pomodoro Timer, Flowtime & Hydration Workspace by Parth Khansali";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function PlomodoroOpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "#141210",
          color: "#fbf6eb",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "8px 18px",
                borderRadius: "999px",
                background: "#fbf6eb",
                color: "#1e1b18",
                fontSize: "20px",
                fontWeight: 700,
              }}
            >
              PLOMODORO
            </div>
            <div style={{ display: "flex", color: "#38bdf8", fontSize: "20px", fontWeight: 600 }}>
              Focus + Hydration
            </div>
          </div>
          <div style={{ display: "flex", color: "#a8a29e", fontSize: "20px" }}>
            parthkhansali.tech/pomodoro
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              fontSize: "88px",
              fontWeight: 800,
              letterSpacing: "-0.04em",
              lineHeight: 1.02,
            }}
          >
            Plomodoro Timer
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "30px",
              color: "#d6d3cd",
              lineHeight: 1.35,
              maxWidth: "880px",
            }}
          >
            Pomodoro cycles, Flowtime, 24h Marathon, draggable water reminder bottle, custom scenes, and ambient focus soundscapes.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(251, 246, 235, 0.16)",
            paddingTop: "24px",
            fontSize: "21px",
            color: "#c7c2b9",
          }}
        >
          <div style={{ display: "flex", gap: "24px" }}>
            <span>Free in Browser</span>
            <span>Paper Craft Widgets</span>
            <span>Break-Timed Water Alerts</span>
          </div>
          <div style={{ display: "flex", color: "#eab676", fontWeight: 700 }}>
            By Parth Khansali
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
