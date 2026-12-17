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
      "Set one countdown for a longer study window. Hourly posture and hydration check-ins keep you steady without stopping the clock.",
  },
  {
    name: "Pomodoro Cycles",
    detail:
      "Start with 50 minutes of work and ten minutes off. Every fourth round gives you a 25-minute break, and transitions cue quick water sips.",
  },
  {
    name: "Flowtime & Earned Breaks",
    detail:
      "Work until a natural stopping point. The default setting gives you a seven-minute break after 35 minutes of focus.",
  },
  {
    name: "Stopwatch",
    detail:
      "Count up from zero to see how long a problem set or a coding exercise takes, with active-focus hydration tracking running quietly beside it.",
  },
  {
    name: "Paper Water Bottle & Sip Reminders",
    detail:
      "Drag the water level directly inside the hand-drawn carafe or tap +150 ml / +250 ml from the dock. Reminders appear at break windows or 45-minute focus milestones instead of interrupting mid-flow.",
  },
];

const FAQS = [
  {
    q: "What is Plomodoro?",
    a: "Plomodoro (built on the Study Studio engine) is a free browser Pomodoro timer app combining 24-hour Marathon, Flowtime, Stopwatch, ambient soundscapes, and a break-aware hydration tracker on one customizable desk canvas.",
  },
  {
    q: "How do the drinking water reminders work without distracting me?",
    a: "Plomodoro tracks active focus minutes and pauses whenever you pause or leave. Reminders prompt cleanly when a Pomodoro or Flowtime break begins (after 20+ focus minutes since your last sip) or after a configurable 45-minute focus cap in open timers.",
  },
  {
    q: "Where do my files, water logs and study history go?",
    a: "Guests save their timers, tasks, hydration logs and custom goals in this browser. Sign in with Google to sync settings, tasks, hydration logs and study history. Your imported images, videos, audio, fonts and companion artwork stay local to this browser. Leaderboard sharing is off by default.",
  },
  {
    q: "How do I arrange widgets or switch to Paper Craft surfaces?",
    a: "Choose Add Widget to place timers, world clocks or the Water Bottle. Press E or tap Arrange to move, resize, or open Style to switch widgets between Paper Craft cardstock and translucent glass. Hold Alt while dragging on desktop to place freely.",
  },
  {
    q: "Which keyboard shortcuts can I use?",
    a: "Space starts or pauses the active timer. Press H to hide controls, F for fullscreen or Shift+F for both. Press T to toss a ball for companions and ? for all shortcuts.",
  },
  {
    q: "Can I cut down on background motion or bring my own media?",
    a: "Yes. Built-in video scenes and water animations automatically tone down under reduced motion or lite display mode. Open Customize to import your own local wallpapers, audio tracks, fonts, or compatible YouTube scenes.",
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
            <span className="label pomodoro-guide__label">01 / Plomodoro workspace guide</span>
            <h1 id="pomodoro-guide-title">
              Plomodoro: Online Pomodoro Timer App, Flowtime &amp; Hydration Desk
            </h1>
            <p className="lede">
              Start a focus timer without signing in. Set up your desk with a draggable
              paper water bottle, task checklist, custom scenes and mixed ambient sound,
              then let break-aware sip reminders keep you steady across long study blocks.
            </p>
          </header>

          <h2 className="visually-hidden">Focus timer modes &amp; hydration workflow</h2>
          <div className="pomodoro-guide__grid">
            {MODES.map((mode) => (
              <article key={mode.name} className="pomodoro-guide__card">
                <h3>{mode.name}</h3>
                <p>{mode.detail}</p>
              </article>
            ))}
          </div>

          <h2 className="visually-hidden">Common questions</h2>
          <div className="pomodoro-faq" aria-label="Plomodoro questions">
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
                <h3 className="trail-row__name">Read the Plomodoro &amp; Study Studio Case Study</h3>
                <p className="trail-row__what">How the workspace handles local storage, sync merges, and break ergonomics</p>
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
