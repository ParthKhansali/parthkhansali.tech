import { projects } from "@/data/projects";
import { notes } from "@/data/notes";
import { outreach } from "@/data/site";

export type SearchItem = { href: string; name: string; kind: string; terms: string };

// Send the command menu a small index instead of bundling every article and case study.
export const searchItems: SearchItem[] = [
  { href: "/pomodoro/", name: "Open Plomodoro (Study Timer)", kind: "Pomodoro & Hydration App", terms: "Plomodoro Pomodoro Flowtime stopwatch marathon water bottle hydration reminder paper craft ambient sound" },
  { href: "/resume/", name: "Resume Status", kind: "Offline while building fast", terms: "CV résumé status updating" },
  { href: "/#leadership", name: "Model UN and outreach", kind: outreach, terms: "MUN leadership colleges schools workshops awards hackathons Director General" },
  { href: "/#skills", name: "Skills and tools", kind: "Home", terms: "stack technologies" },
  { href: "/#workbench", name: "On my workbench", kind: "Home", terms: "current projects" },
  { href: "/#bug-museum", name: "Things that broke", kind: "Home", terms: "bug museum fixes" },
  { href: "/#contact", name: "Contact Parth", kind: "Home", terms: "email internship hire" },
  { href: "/lounge/", name: "Lounge", kind: "Visitor board", terms: "wall drawing" },
  { href: "/notes/", name: "Engineering notes", kind: "Writing", terms: "blog articles" },
  ...projects.map((p) => ({
    href: `/projects/${p.slug}/`,
    name: p.name,
    kind: p.kind,
    terms: [p.summary, ...p.stack].join(" "),
  })),
  ...notes.map((n) => ({
    href: `/notes/${n.slug}/`,
    name: n.title,
    kind: `Note · ${n.projectName}`,
    terms: [n.summary, ...n.tags].join(" "),
  })),
];
