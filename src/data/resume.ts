import { siteConfig } from "@/data/site";

// The printable view only uses facts already published on the portfolio.
// Keep project names, tiers, skills and leadership in their shared sources.
export const cgpa = 7.6;

export const education = [
  {
    title: siteConfig.education.degree,
    org: `${siteConfig.education.institution}, ${siteConfig.location.city}`,
    period: siteConfig.education.period,
    detail: `CGPA ${cgpa}. Coursework includes data structures, algorithms, databases, operating systems and computer networks.`,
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
    "Designed a browser workspace with Pomodoro and Flowtime timers. Kept custom media on the device with IndexedDB and added optional study history sync.",
};
