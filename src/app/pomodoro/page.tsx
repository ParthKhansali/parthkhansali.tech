import Link from "next/link";
import { projects } from "@/data/projects";
import JsonLd from "@/components/seo/JsonLd";
import { PomodoroCommunitySection } from "@/components/studio/PomodoroCommunitySection";
import { StudyStudio } from "@/components/studio/StudyStudio";
import { pomodoroGraph } from "@/lib/seo";

const MODES = [
  {
    name: "24h Marathon",
    detail:
      "Set one countdown for a longer study window. Hourly reminders let you check in without stopping the clock.",
  },
  {
    name: "Pomodoro Cycles",
    detail:
      "Start with 50 minutes of work and ten minutes off. Every fourth round gives you a 25-minute break. You can change all three durations.",
  },
  {
    name: "Flowtime & Earned Breaks",
    detail:
      "Work until a natural stopping point. The default setting gives you a seven-minute break after 35 minutes of focus.",
  },
  {
    name: "Stopwatch",
    detail:
      "Count up from zero to see how long a problem set or a coding exercise takes.",
  },
];

const FAQS = [
  {
    q: "Where do my files and study history go?",
    a: "Guests save their workspace in this browser. Sign in with Google to sync settings, tasks, notes and study logs. Your imported images, videos, audio, fonts and companion artwork stay in this browser even when you sign in. Leaderboard sharing is off by default.",
  },
  {
    q: "How do I arrange multiple timers or clocks?",
    a: "Choose Add Widget to place another timer or world clock. Press E or tap Arrange to move and resize widgets. Guides help line them up. Hold Alt while dragging on a computer to place a widget freely.",
  },
  {
    q: "Which keyboard shortcuts can I use?",
    a: "Space starts or pauses the active timer. Press H to hide the controls, F for fullscreen or Shift+F to do both. Press ? for the full shortcut list.",
  },
  {
    q: "Can I cut down on background motion?",
    a: "Yes. The built-in video scenes use still images when your device requests reduced motion or the site switches to its lighter display mode.",
  },
  {
    q: "Can I bring my own music, wallpaper or font?",
    a: "Open Customize to choose files from this device. You can also paste a compatible YouTube video link for the background. Imported files stay local, so keep a separate copy if you clear browser storage.",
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
          <header className="pomodoro-guide__intro">
            <span className="label pomodoro-guide__label">01 / Workspace guide</span>
            <h1 id="pomodoro-guide-title">
              Study Studio: Free Customizable Online Pomodoro, Flowtime &amp; 24h Study Timer
            </h1>
            <p className="lede">
              Start a timer without signing in. Put a task list beside it, choose a
              background and mix rain or brown noise while you work. Sign in if
              you want your study history on another device.
            </p>
          </header>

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

          <nav className="trail" aria-label="Related reading and projects">
            <Link className="trail-row trail-row--link" href="/notes/pomodoro-vs-flowtime-vs-24h-marathon/">
              <div>
                <h3 className="trail-row__name">Pomodoro vs. Flowtime vs. 24-Hour Marathon</h3>
                <p className="trail-row__what">When to set a deadline and when to let the clock run</p>
              </div>
              <span aria-hidden="true">→</span>
            </Link>
            <Link className="trail-row trail-row--link" href="/notes/study-studio-zero-server-architecture/">
              <div>
                <h3 className="trail-row__name">What Study Studio keeps in your browser</h3>
                <p className="trail-row__what">How timers recover and what syncs when you sign in</p>
              </div>
              <span aria-hidden="true">→</span>
            </Link>
            <Link className="trail-row trail-row--link" href="/projects/study-studio/">
              <div>
                <h3 className="trail-row__name">Read the Study Studio Case Study</h3>
                <p className="trail-row__what">How the workspace handles two devices editing the same study log</p>
              </div>
              <span aria-hidden="true">→</span>
            </Link>
            <Link className="trail-row trail-row--link" href="/projects/">
              <div>
                <h3 className="trail-row__name">Explore all software projects</h3>
                <p className="trail-row__what">{projects.filter((project) => project.slug !== "study-studio").map((project) => project.name).join(", ")}</p>
              </div>
              <span aria-hidden="true">→</span>
            </Link>
          </nav>
        </div>
      </section>
    </>
  );
}
