import { siteConfig } from "@/data/site";

// Keep shared education and project contribution copy aligned without exposing grades.
export const education = [
  {
    title: siteConfig.education.degree,
    org: `${siteConfig.education.institution}, ${siteConfig.location.city}`,
    period: siteConfig.education.period,
    detail:
      "Coursework includes data structures, algorithms, databases, operating systems and computer networks.",
  },
];

// Short, first-hand contributions for a resume. New projects fall back to their
// existing summaries until there is a specific result worth highlighting.
export const projectContributions: Record<string, string> = {
  "gehu-connect":
    "Built a React Native campus app used by roughly 1,000 students. Routed uploads directly to Cloudflare R2 to keep media traffic off the Spring Boot API.",
  "duke-memory":
    "Built per-device Bluetooth volume memory for Android (Java) and macOS (SwiftUI, Core Audio). Tested 559,344 Android cases and 20,402 simulated Mac cases.",
  netwich:
    "Wrote a local SOCKS5 proxy to route macOS connections across network interfaces. Fixed a timeout that closed idle SSH sessions after 15 seconds.",
  "study-studio":
    "Designed Plomodoro (formerly Study Studio), a browser Pomodoro and Flowtime workspace with a draggable paper hydration bottle, break-timed sip prompts, local IndexedDB media, and optional Firebase sync.",
};
