import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";
import { PomodoroCommunitySection } from "@/components/studio/PomodoroCommunitySection";
import { StudyStudio } from "@/components/studio/StudyStudio";
import { pomodoroGraph } from "@/lib/seo";

const MODES = [
  {
    name: "24h Marathon",
    detail:
      "Long-endurance deep work countdown with hourly hydration and posture checkpoints that chime gently without pausing your clock.",
  },
  {
    name: "Pomodoro Cycles",
    detail:
      "Structured focus blocks (default 50 min focus, 10 min short break, 25 min long break every 4 cycles) with quick 25/5, 50/10, and 40/20 presets.",
  },
  {
    name: "Flowtime & Earned Breaks",
    detail:
      "Count up until your natural focus peaks, then convert accumulated concentration into a proportional break at your chosen ratio.",
  },
  {
    name: "Precision Stopwatch",
    detail:
      "Zero-cap timing when you want to measure an open research session, problem set, or coding sprint without artificial boundaries.",
  },
];

const FAQS = [
  {
    q: "Where are my uploaded wallpapers, custom fonts, tasks, and focus logs stored?",
    a: "Everything stays strictly inside your browser. Lightweight preferences, tasks, quotes, and study logs live in localStorage, while larger uploaded videos, scenes, companions, audio tracks, and fonts are stored locally in IndexedDB under study-studio-vault-v1 with zero server uploads.",
  },
  {
    q: "How do multiple timers, Smart Snapping, and mobile Arrange Mode work?",
    a: "Click Add Widget or open Arrange Mode (E on desktop, Arrange in the bottom dock on phones and tablets) to add extra Pomodoro timers, countdowns, stopwatches, or world clocks. Canva-style alignment guides snap cleanly to canvas centers and other widgets (hold Alt on desktop to place freely), and mobile edits save separately without overwriting your desktop arrangement.",
  },
  {
    q: "How do shortcuts and Film Mode work inside the portfolio navigation?",
    a: "Press E to rearrange or resize any widget, Space to start or pause the active timer, H for clean Film Mode (which temporarily hides both studio controls and the top portfolio header), F or Shift+F for fullscreen, and ? to inspect the full keyboard shortcut guide.",
  },
  {
    q: "Does the Study Studio adapt for slower hardware or reduced motion?",
    a: "Yes. On low-power devices detected by the adaptive boot monitor or when prefers-reduced-motion is enabled, looping background MP4 scenes fall back to crisp still posters, glass blur effects lighten, and the interactive companion physics step throttles cleanly or pauses when the browser tab is hidden.",
  },
  {
    q: "Can I use a custom YouTube ambience stream, local MP3, or custom typeface?",
    a: "Yes. Open Customize in the bottom dock to paste any watch or live YouTube URL (loaded via youtube-nocookie.com), upload local MP4/image backgrounds or MP3/WAV tracks, upload custom sprite companions, or install .woff2/.ttf/.otf fonts directly into IndexedDB.",
  },
];

export default function PomodoroPage() {
  return (
    <>
      <JsonLd data={pomodoroGraph(FAQS)} />

      <StudyStudio />

      <section
        className="pomodoro-guide"
        aria-labelledby="pomodoro-guide-title"
      >
        <div className="shell">
          <div className="section-head">
            <span className="eyebrow">01 / WORKSPACE GUIDE</span>
            <h1 id="pomodoro-guide-title" className="page-title">
              Study Studio: Free Customizable Online Pomodoro, Flowtime &amp; 24h Study Timer
            </h1>
            <p className="lede">
              A free customizable focus canvas built for Pomodoro cycles, Flowtime sprints,
              24-hour endurance blocks, and multi-timezone desk setups. Drag widgets freely
              with Canva-style snapping, upload custom video or image wallpapers and fonts
              locally, mix ambient soundscapes, and keep everything private inside your
              browser with zero login wall.
            </p>
          </div>

          <h2 className="visually-hidden">Focus timer modes</h2>
          <div className="pomodoro-guide__grid">
            {MODES.map((mode) => (
              <article key={mode.name} className="pomodoro-guide__card">
                <h3>{mode.name}</h3>
                <p>{mode.detail}</p>
              </article>
            ))}
          </div>

          <h2 className="visually-hidden">Common questions</h2>
          <div className="pomodoro-faq" aria-label="Study Studio questions">
            {FAQS.map((item) => (
              <details key={item.q} className="pomodoro-faq__item">
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>

          <PomodoroCommunitySection />

          <div className="trail" style={{ marginTop: "2.25rem" }}>
            <Link className="trail-row" href="/notes/pomodoro-vs-flowtime-vs-24h-marathon/">
              <div>
                <h3>Pomodoro vs. Flowtime vs. 24-Hour Marathon</h3>
                <p>When to use rigid blocks, earned breaks, or open endurance timing</p>
              </div>
              <span aria-hidden="true">→</span>
            </Link>
            <Link className="trail-row" href="/notes/study-studio-zero-server-architecture/">
              <div>
                <h3>Zero-Server Study Studio Architecture</h3>
                <p>How epoch timing, IndexedDB media vaults, and Spark rules work</p>
              </div>
              <span aria-hidden="true">→</span>
            </Link>
            <Link className="trail-row" href="/projects/study-studio/">
              <div>
                <h3>Read the Study Studio Case Study</h3>
                <p>Multi-widget canvas engineering, coordinate normalization, and security</p>
              </div>
              <span aria-hidden="true">→</span>
            </Link>
            <Link className="trail-row" href="/projects/">
              <div>
                <h3>Explore all software projects</h3>
                <p>GEHU Connect, Netwich, MeghaVyuha, ORVESS-PAT, and ARANYA</p>
              </div>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
