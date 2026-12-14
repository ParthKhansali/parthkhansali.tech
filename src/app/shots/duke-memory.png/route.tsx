import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { duke } from "@/data/duke";
import { siteConfig } from "@/data/site";

export const dynamic = "force-static";

async function asset(path: string) {
  return `data:image/png;base64,${await readFile(join(process.cwd(), "public", path), "base64")}`;
}

/** Use the launcher's artwork and the same Android capture as the case study. */
export async function GET() {
  const [icon, screen] = await Promise.all([asset(duke.icon), asset(duke.screens[0].src)]);
  return new ImageResponse(
    <div style={{
      display: "flex", width: "100%", height: "100%", alignItems: "center",
      background: "#eee9ff", color: "#252132", overflow: "hidden",
    }}>
      <div style={{ display: "flex", flexDirection: "column", marginLeft: 70 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={icon} alt="" width={124} height={124} style={{ borderRadius: 34 }} />
        <div style={{ display: "flex", marginTop: 32, fontSize: 89, letterSpacing: -3, fontWeight: 700 }}>
          Duke Memory
        </div>
        <div style={{ display: "flex", marginTop: 14, fontSize: 32 }}>Bluetooth volume for Android and Mac</div>
        <div style={{ display: "flex", marginTop: 80, color: "#544876", fontSize: 26 }}>
          {siteConfig.name} · Android {duke.version} · Mac {duke.macVersion}
        </div>
      </div>
      <div style={{
        position: "absolute", right: -123, display: "flex", alignItems: "center",
        justifyContent: "center", height: 660, width: 660, borderRadius: 330, background: "#252132",
      }}>
        {[620, 592, 564, 536, 508, 480].map((size) => (
          <div key={size} style={{
            position: "absolute", width: size, height: size, borderRadius: size / 2,
            border: "2px solid #494155",
          }} />
        ))}
        <div style={{ width: 435, height: 435, borderRadius: 218, background: "#cebaff" }} />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={screen} width={243} height={540} alt=""
        style={{ position: "absolute", right: 104, borderRadius: 25, transform: "rotate(5deg)" }}
      />
    </div>,
    { width: 1200, height: 630 },
  );
}
