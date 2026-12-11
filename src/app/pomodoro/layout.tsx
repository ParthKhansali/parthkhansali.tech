import type { Metadata } from "next";
import {
  DM_Serif_Display,
  Fredoka,
  Instrument_Serif,
  JetBrains_Mono,
  Outfit,
  Syne,
} from "next/font/google";
import { pageMetadata } from "@/lib/seo";

const studioOutfit = Outfit({
  subsets: ["latin"],
  variable: "--font-studio-outfit",
  display: "swap",
});

const studioFredoka = Fredoka({
  subsets: ["latin"],
  variable: "--font-studio-fredoka",
  display: "swap",
});

const studioInstrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-studio-instrument-serif",
  display: "swap",
});

const studioDmSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-studio-dm-serif",
  display: "swap",
});

const studioMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-studio-mono",
  display: "swap",
});

const studioSyne = Syne({
  subsets: ["latin"],
  variable: "--font-studio-syne",
  display: "swap",
});

const studioFontVars = [
  studioOutfit.variable,
  studioFredoka.variable,
  studioInstrumentSerif.variable,
  studioDmSerif.variable,
  studioMono.variable,
  studioSyne.variable,
].join(" ");

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Study Studio: Free Customizable Online Pomodoro & 24h Study Timer",
    description:
      "Free customizable online study timer with Pomodoro, Flowtime, 24h marathon & stopwatch widgets, custom video/image backgrounds, ambient sound & local storage.",
    path: "/pomodoro/",
  }),
  title: { absolute: "Study Studio: Free Customizable Online Pomodoro & 24h Study Timer" },
};

export default function PomodoroLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className={studioFontVars}>{children}</div>;
}
