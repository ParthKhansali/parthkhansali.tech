import { duke } from "@/data/duke";
import { getProject, projects, type ProjectLink } from "@/data/projects";
import { outreach, siteConfig } from "@/data/site";

// Reuse project names on the home page and resume. Catch renamed or missing
// destinations during the static build instead of publishing dead links.
function projectLink(slug: string): ProjectLink {
  const project = getProject(slug);
  if (!project) throw new Error(`Unknown portfolio project: ${slug}`);
  return { label: project.name, href: `/projects/${project.slug}/` };
}

export interface JourneyBeat {
  period: string;
  title: string;
  summary: string;
  link: ProjectLink;
}

export interface SkillGroup {
  area: string;
  items: string[];
  usedIn: ProjectLink[];
}

export interface WorkbenchItem {
  label: string;
  title: string;
  detail: string;
  links: ProjectLink[];
}

export interface BugMuseumItem {
  project: string;
  title: string;
  detail: string;
  href: string;
}

export interface OffDutyFacet {
  id: string;
  label: string;
  detail: string;
  href?: string;
}

export const heroContent = {
  tagline: "I built GEHU Connect for the campus where I study. Around 1,000 students use it.",
  proofLine: "I also built Duke Memory for Android and Mac, plus Netwich for macOS.",
} as const;

export const journeyBeats: JourneyBeat[] = [
  {
    period: "2024",
    title: "Starting at Graphic Era",
    summary:
      "I started my computer science degree in Dehradun and took on the Director General role at the university's Model UN club.",
    link: { label: "Model UN and outreach", href: "/#leadership" },
  },
  {
    period: "2025 to 2026",
    title: "A campus app for classmates",
    summary:
      "Notes, housing leads and announcements kept getting buried in group chats. GEHU Connect brought them together on one campus feed.",
    link: { label: "How GEHU Connect works", href: "/projects/gehu-connect/" },
  },
  {
    period: "2026",
    title: "Two connections on one Mac",
    summary:
      "My Mac could use Wi-Fi and USB tethering. I built Netwich in Swift to share the work of a large download across both.",
    link: { label: "Inside Netwich", href: "/projects/netwich/" },
  },
  {
    period: "December 2026",
    title: "A jump from 19% to 88%",
    summary:
      "Disconnecting my phone from a shared headset sent my Mac's volume up. I built a Mac utility, then an Android app for when I walk away with my phone.",
    link: { label: "Explore Duke Memory", href: "/projects/duke-memory/" },
  },
];

export const skillGroups: SkillGroup[] = [
  {
    area: "Cross-platform mobile",
    items: ["React Native", "Expo", "TypeScript", "RTK Query", "FlashList"],
    usedIn: [projectLink("gehu-connect")],
  },
  {
    area: "Native Android",
    items: ["Java", "Android SDK", "AudioManager", "Bluetooth A2DP", "Canvas", "GitHub Actions"],
    usedIn: [projectLink("duke-memory")],
  },
  {
    area: "Native macOS",
    items: ["Swift 6", "SwiftUI", "Core Audio", "POSIX sockets", "SOCKS5", "IP_BOUND_IF"],
    usedIn: [projectLink("netwich"), projectLink("duke-memory")],
  },
  {
    area: "Backend & cloud storage",
    items: ["Java", "Spring Boot", "REST APIs", "WebSockets", "PostgreSQL", "Redis", "Cloudflare R2", "AWS SDK"],
    usedIn: [projectLink("gehu-connect")],
  },
  {
    area: "Web apps & browser APIs",
    items: ["Next.js", "React", "TypeScript", "Tailwind CSS", "IndexedDB", "Web Audio", "Firestore"],
    usedIn: [projectLink("study-studio"), projectLink("meghavyuha")],
  },
  {
    area: "Simulation & maps",
    items: ["Python", "NumPy", "SciPy", "OpenCV", "PySide6", "CesiumJS", "deck.gl", "MapLibre GL"],
    usedIn: [projectLink("aranya"), projectLink("orvess-pat"), projectLink("meghavyuha")],
  },
];

export const workbenchItems: WorkbenchItem[] = [
  {
    label: `Android v${duke.version} · Mac v${duke.macVersion}`,
    title: "Duke Memory",
    detail:
      "The record turns as I drag the volume slider on either device. On Mac I can close the window and let Core Audio tell Duke when the volume changes.",
    links: [{ label: "Get Duke Memory", href: "/projects/duke-memory/" }],
  },
  {
    label: "Campus app",
    title: "GEHU Connect on patchy Wi-Fi",
    detail:
      "I'm working on how the app recovers when a student opens a feed or retries an upload in a hostel with a weak signal.",
    links: [{ label: "Read the campus case study", href: "/projects/gehu-connect/" }],
  },
  {
    label: "macOS",
    title: "Sharing downloads across networks",
    detail:
      "Netwich can send different parts of a download over different links. I'm looking at how the scheduler responds when one connection slows down.",
    links: [{ label: "How Netwich divides the work", href: "/notes/bond-wifi-ethernet-usb-tethering-macos-ip-bound-if/" }],
  },
  {
    label: "Web",
    title: "Plomodoro between devices",
    detail:
      "I can pick up my tasks, hydration goal and study history on another device. A running timer stays on the device where I started it, and wallpapers stay in that browser.",
    links: [
      { label: "Try Plomodoro", href: "/pomodoro/" },
      { label: "Plomodoro & Study Studio", href: "/projects/study-studio/" },
    ],
  },
  {
    label: "Research prototypes",
    title: "Maps, optical tracking and monsoon forecasts",
    detail:
      "I'm exploring wildlife corridors in Uttarakhand, testing how fog affects a simulated tracker and comparing rainfall forecasts with historical data.",
    links: projects.filter(({ tier }) => tier === "ongoing").map(({ slug }) => projectLink(slug)),
  },
];

export const bugMuseumItems: BugMuseumItem[] = [
  {
    project: "Duke Memory",
    title: "The volume reading looked wrong",
    detail:
      "Duke kept showing the saved headphone level after audio switched to the phone speaker. The big number now follows Android's current output. The saved level stays beside the headset.",
    href: "/notes/duke-memory-volume-jumps/",
  },
  {
    project: "GEHU Connect",
    title: "Slow uploads held up other requests",
    detail:
      "Large attachments tied up Spring Boot workers. Now the phone uploads up to three files at a time directly to Cloudflare R2 using short-lived links.",
    href: "/notes/gehu-connect-r2-and-layered-cache/",
  },
  {
    project: "Netwich",
    title: "SSH dropped after 15 quiet seconds",
    detail:
      "The proxy mistook a pause in traffic for a closed socket. I separated the two cases so idle SSH sessions and WebSockets could stay open.",
    href: "/notes/netwich-socket-pitfalls/",
  },
  {
    project: "Study Studio",
    title: "A hidden tab can lose time",
    detail:
      "Browsers slow down callbacks in background tabs. Study Studio uses timestamps to calculate how much time has passed when you return to the timer.",
    href: "/notes/study-studio-zero-server-architecture/",
  },
  {
    project: "ORVESS-PAT",
    title: "Two trackers got suspiciously similar results",
    detail:
      "Both trackers were looking through the same search window. Once each had its own, I could see when the baseline lost sight of the beacon in simulated fog.",
    href: "/notes/orvess-pat-degraded-visibility-tracking/",
  },
];

export const leadershipTimeline = [
  {
    title: "Director General",
    org: "Graphic Era MUN Club",
    period: "2024 to present",
    detail:
      `I run the university's Model United Nations club, coordinate delegates and plan two-day conferences. Our outreach has reached ${outreach} through workshops on public speaking and debate.`,
    tags: ["Conference planning", "Student outreach", "Public speaking"],
  },
  {
    title: "Model UN delegate",
    org: "Lokvidhan MUN · IIT Roorkee MUN",
    period: "2024 to 2026",
    detail:
      "I earned a High Commendation at Lokvidhan MUN and took part in IIT Roorkee MUN as a delegate.",
    tags: ["Committee debates", "Negotiation"],
  },
  {
    title: "Hackathons",
    org: "TBI Tourism · Hackaholic · iQOO Pune · SIH",
    period: "2025 to 2026",
    detail:
      "I won Best Pitch at the TBI Tourism Hackathon and placed fourth at Hackaholic. I also worked on prototypes for iQOO Pune and Smart India Hackathon.",
    tags: ["Best Pitch at TBI", "4th at Hackaholic"],
  },
];

export const offDutyItems: OffDutyFacet[] = [
  {
    id: "speaking",
    label: "Debating",
    detail: "Moderating Model UN debates and helping students practise their speeches.",
  },
  {
    id: "design",
    label: "Interface design",
    detail: "Working out how a record should turn under your thumb as you adjust the volume.",
  },
  {
    id: "content",
    label: "YouTube & Instagram",
    detail: "I share what I'm building on @Its_Parth and @parth_khansali.",
    href: siteConfig.links.youtube,
  },
  {
    id: "music",
    label: "Bansuri",
    detail: "When I need a break from screens, I play the bansuri.",
  },
  {
    id: "cat",
    label: "Resident cat",
    detail: "Keeps an eye on late-night debugging sessions.",
  },
];
