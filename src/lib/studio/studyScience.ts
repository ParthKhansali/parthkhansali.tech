export interface ResearchMethodCard {
  id: string;
  name: string;
  citation: string;
  finding: string;
  whenToUse: string;
  inAppHook: string;
}

/**
 * Peer-reviewed study timing & cognitive learning protocols integrated directly into the studio.
 */
export const STUDY_SCIENCE_CARDS: ResearchMethodCard[] = [
  {
    id: "flowtime",
    name: "Flowtime (Proportional Self-Paced Breaks)",
    citation:
      "Biwer et al., 2023 (Br. J. Educ. Psychol.); Smits, Wenzel & de Bruin, 2025 (Behavioral Sciences)",
    finding:
      "University experiments found Pomodoro, Flowtime, and self-regulated breaks achieved similar task completion, but rigid 25/5 Pomodoro increased subjective fatigue faster. Flowtime lets you decide when concentration dips and earns a break scaled to the block worked.",
    whenToUse:
      "Deep problem-solving, coding, essay drafting, or 24-hour study streams where an artificial alarm would snap a fragile flow state.",
    inAppHook: "Select Flowtime mode to count up freely while live calculating your earned break (default 20% of focus time).",
  },
  {
    id: "pomodoro",
    name: "Structured Intervals (Pomodoro / 50-10)",
    citation: "Biwer et al., 2023; Micro-break vigilance meta-analyses",
    finding:
      "Fixed intervals excel at lowering task-initiation friction when procrastination is high, and brief breaks under 10 minutes measurably curb vigilance drop and restore subjective vigor.",
    whenToUse:
      "Starting intimidating reading, review drills, or late-night fatigue hours when getting started feels hardest.",
    inAppHook: "Use Pomodoro with presets (25/5, 50/10, Animedoro 40/20, or 52/17) and gentle hourly posture/water reminders.",
  },
  {
    id: "implementation-intentions",
    name: "Implementation Intentions (If-Then Trigger)",
    citation: "Peter Gollwitzer, Implementation Intention Research",
    finding:
      "Converting a vague intention ('study tonight') into a concrete If-Then plan ('If 9 PM hits, then I close social tabs and solve 3 past papers') delegates initiation to environmental cues.",
    whenToUse:
      "Right before pressing Start on any marathon or Pomodoro block.",
    inAppHook: "Fill the If-Then card inside the Studying Anchor widget to lock your start cue.",
  },
  {
    id: "retrieval-practice",
    name: "Retrieval Practice (Testing Effect)",
    citation: "Cognitive Psychology Testing Effect Literature",
    finding:
      "Actively pulling concepts from memory outperforms passive rereading (which creates an illusion of competence). Short recall bursts consolidate memory far more durably.",
    whenToUse:
      "During the final 60 seconds of a study block before stepping away for break.",
    inAppHook: "Enable the end-of-block Active Recall Brain Dump modal to jot three points you remember without looking at notes.",
  },
  {
    id: "zeigarnik-hook",
    name: "Strategic Zeigarnik Open Loop",
    citation: "Bluma Zeigarnik, Interrupted Task Recall",
    finding:
      "Unfinished cognitive loops stay prioritized in working memory. Stopping deliberately mid-problem or mid-sentence makes returning after break noticeably easier.",
    whenToUse:
      "Right before starting a 5-to-15 minute break during long study marathons.",
    inAppHook: "Save a 1-line 'Paused Mid-Thought At...' bookmark in your Study Anchor so resuming takes zero warm-up.",
  },
];

export function calculateEarnedBreakSeconds(
  focusedSeconds: number,
  ratio = 0.2
): number {
  if (focusedSeconds < 120) return 60;
  const raw = Math.round(focusedSeconds * ratio);
  return Math.max(60, Math.min(raw, 45 * 60));
}

export function formatDurationClock(totalSeconds: number): {
  hours: string;
  minutes: string;
  seconds: string;
  hasHours: boolean;
} {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return {
    hours: String(h).padStart(2, "0"),
    minutes: String(m).padStart(2, "0"),
    seconds: String(s).padStart(2, "0"),
    hasHours: h > 0,
  };
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
