import { duke } from "@/data/duke";
import type { Metadata } from "next";
import {
  absoluteUrl,
  canonicalPath,
  CONTENT_UPDATED,
  PROFILE_CREATED,
  outreach,
  ROUTE_UPDATED,
  siteConfig,
} from "@/data/site";
import { projects, profileDescription, type Project } from "@/data/projects";

const DEFAULT_OG_IMAGE = "/opengraph-image";
const ISO_DATETIME_TZ_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function validIsoDateTime(value?: string): string | undefined {
  if (!value || !ISO_DATETIME_TZ_RE.test(value) || Number.isNaN(Date.parse(value))) {
    return undefined;
  }
  return value;
}

type PageMeta = {
  title: string;
  description: string;
  path: string;
  /** Absolute or site-relative image path. */
  image?: string;
  type?: "website" | "profile" | "article";
  noIndex?: boolean;
};

/**
 * Every page builds its metadata here so canonical, Open Graph and Twitter
 * can never drift apart. `metadataBase` in the root layout turns the relative
 * URLs into absolutes, so `path` is always normalized with `canonicalPath`.
 */
export function pageMetadata({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  type = "website",
  noIndex = false,
}: PageMeta): Metadata {
  const canonical = canonicalPath(path);
  const url = absoluteUrl(canonical);

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type,
      ...(type === "profile"
        ? {
            firstName: siteConfig.givenName,
            lastName: siteConfig.familyName,
            username: siteConfig.handle,
          }
        : {}),
      locale: "en_IN",
      url,
      siteName: siteConfig.name,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: `${title}` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    ...(noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}

/* -------------------------------------------------------------------------- */
/* JSON-LD                                                                    */
/* -------------------------------------------------------------------------- */

const personId = `${siteConfig.url}/#person`;
const websiteId = `${siteConfig.url}/#website`;

/** The one Person entity every other node points at. */
export function personNode() {
  return {
    "@type": "Person",
    "@id": personId,
    name: siteConfig.name,
    givenName: siteConfig.givenName,
    familyName: siteConfig.familyName,
    alternateName: [siteConfig.handle, "Parth"],
    url: `${siteConfig.url}/`,
    mainEntityOfPage: { "@id": `${siteConfig.url}/#webpage` },
    image: {
      "@type": "ImageObject",
      url: absoluteUrl("/profile.jpg"),
      caption: "Parth Khansali - Computer science student and software developer",
    },
    jobTitle: "Software developer",
    hasOccupation: {
      "@type": "Occupation",
      name: "Software Developer",
      occupationLocation: {
        "@type": "City",
        name: siteConfig.location.city,
      },
    },
    description: `${profileDescription} As Director General of the Graphic Era MUN Club, he led outreach to ${outreach}.`,
    email: `mailto:${siteConfig.email}`,
    nationality: {
      "@type": "Country",
      name: siteConfig.location.country,
    },
    knowsLanguage: ["English", "Hindi"],
    homeLocation: {
      "@type": "Place",
      name: `${siteConfig.location.city}, ${siteConfig.location.region}, ${siteConfig.location.country}`,
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: siteConfig.location.city,
      addressRegion: siteConfig.location.region,
      addressCountry: "IN",
    },
    affiliation: {
      "@type": "CollegeOrUniversity",
      name: siteConfig.education.institution,
      url: "https://www.gehu.ac.in/",
    },
    knowsAbout: [
      "Software engineering",
      "React Native",
      "Spring Boot",
      "Java",
      "Android SDK",
      "Bluetooth audio",
      "TypeScript",
      "Next.js",
      "Swift",
      "Distributed systems",
      "Geospatial data",
      "IndexedDB",
      "Web Audio API",
      "Focus productivity tools",
    ],
    sameAs: [
      siteConfig.links.github,
      siteConfig.links.linkedin,
      siteConfig.links.youtube,
      siteConfig.links.instagram,
    ],
  };
}

export function websiteNode() {
  return {
    "@type": "WebSite",
    "@id": websiteId,
    url: `${siteConfig.url}/`,
    name: siteConfig.name,
    alternateName: [siteConfig.handle, "Khansali", "parthkhansali.tech"],
    description:
      "The work and build log of Parth Khansali, a computer science student and software developer in Dehradun, India.",
    inLanguage: "en",
    author: { "@id": personId },
    publisher: { "@id": personId },
    copyrightHolder: { "@id": personId },
  };
}

type PageNodeInput = {
  path: string;
  name: string;
  description: string;
  type?: "WebPage" | "ProfilePage" | "CollectionPage" | "AboutPage";
  dateCreated?: string;
  dateModified?: string;
  /** Extra entities that belong on this page only. */
  about?: Record<string, unknown>[];
};

export function pageNode({
  path,
  name,
  description,
  type = "WebPage",
  dateCreated,
  dateModified,
  about,
}: PageNodeInput) {
  const canonical = canonicalPath(path);
  const url = absoluteUrl(canonical);
  const modified = validIsoDateTime(dateModified ?? ROUTE_UPDATED[canonical] ?? CONTENT_UPDATED);
  const created = type === "ProfilePage" ? validIsoDateTime(dateCreated) : undefined;

  return {
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    isPartOf: { "@id": websiteId },
    about: about ?? { "@id": personId },
    inLanguage: "en",
    ...(modified ? { dateModified: modified } : {}),
    ...(type === "ProfilePage"
      ? {
          ...(created ? { dateCreated: created } : {}),
          mainEntity: { "@id": personId },
        }
      : {}),
  };
}

export function breadcrumbNode(trail: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${absoluteUrl(trail[trail.length - 1].path)}#breadcrumb`,
    itemListElement: trail.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** Schema for one project, typed honestly for what the artefact actually is. */
export function projectNode(project: Project) {
  const url = absoluteUrl(`/projects/${project.slug}`);
  const repoLink = project.links.find((l) => l.href.startsWith("https://github.com/"));

  const base = {
    "@type": project.schemaType,
    "@id": `${url}#project`,
    name: project.name,
    description: project.summary,
    url,
    author: { "@id": personId },
    creator: { "@id": personId },
    ...(project.schemaType === "SoftwareSourceCode" ? { programmingLanguage: project.stack } : {}),
    ...(repoLink && project.schemaType === "SoftwareSourceCode"
      ? { codeRepository: repoLink.href }
      : {}),
    ...(project.links.length
      ? { sameAs: project.links.map((link) => link.href) }
      : {}),
  };

  if (project.schemaType === "SoftwareApplication") {
    return {
      ...base,
      ...(project.slug === "duke-memory"
        ? {
            mainEntityOfPage: { "@id": `${url}#webpage` },
            softwareVersion: duke.version,
            workExample: {
              "@type": "SoftwareApplication",
              "@id": `${url}#mac`,
              name: "Duke Memory for Mac",
              url: `${url}#mac`,
              author: { "@id": personId },
              operatingSystem: "macOS 13 or later",
              processorRequirements: "Apple silicon",
              applicationCategory: project.applicationCategory,
              softwareVersion: duke.macVersion,
              installUrl: duke.macRelease,
              downloadUrl: duke.macDownload,
              screenshot: absoluteUrl(duke.macScreen),
              license: `${duke.repository}/blob/main/LICENSE`,
              isAccessibleForFree: true,
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            },
            image: absoluteUrl(duke.social),
            thumbnailUrl: absoluteUrl(duke.icon),
            screenshot: duke.screens.map(({ src }) => absoluteUrl(src)),
            license: `${duke.repository}/blob/main/LICENSE`,
            installUrl: duke.release,
            downloadUrl: `${duke.release}/download/Duke-Memory.apk`,
            isAccessibleForFree: true,
          }
        : {}),
      operatingSystem: project.operatingSystem,
      applicationCategory: project.applicationCategory,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    };
  }

  return base;
}

export function dukeVideoNode() {
  const projectPage = absoluteUrl("/projects/duke-memory/");
  return {
    "@type": "VideoObject",
    "@id": `${projectPage}#video`,
    name: "Fix Bluetooth Volume Jumping to Max on Android | Duke Memory",
    description:
      "58-second animated story and 60fps walkthrough showing how disconnecting multipoint headphones from a MacBook spikes Android volume to 88%, and how Duke Memory pulls sudden upward jumps back down offline without root or ads.",
    thumbnailUrl: absoluteUrl(duke.videoPoster),
    uploadDate: "2026-12-15T00:15:00+05:30",
    duration: "PT58S",
    contentUrl: duke.youtubeWatchUrl,
    embedUrl: `https://www.youtube-nocookie.com/embed/${duke.youtubeId}`,
    inLanguage: "en",
    isAccessibleForFree: true,
    author: { "@id": personId },
    publisher: { "@id": personId },
    about: { "@id": `${projectPage}#project` },
  };
}

export function articleNode({
  path,
  headline,
  description,
  datePublished,
  dateModified,
  about,
}: {
  path: string;
  headline: string;
  description: string;
  datePublished: string;
  dateModified: string;
  about?: Record<string, unknown>[];
}) {
  const url = absoluteUrl(path);
  const published = validIsoDateTime(datePublished);
  const modified = validIsoDateTime(dateModified);
  return {
    "@type": "TechArticle",
    "@id": `${url}#article`,
    headline,
    description,
    url,
    mainEntityOfPage: { "@id": `${url}#webpage` },
    author: { "@id": personId },
    publisher: { "@id": personId },
    ...(published ? { datePublished: published } : {}),
    ...(modified ? { dateModified: modified } : {}),
    inLanguage: "en",
    ...(about ? { about } : {}),
  };
}

export function faqPageNode(
  path: string,
  faqs: { q: string; a: string }[]
) {
  const url = absoluteUrl(canonicalPath(path));
  return {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    url,
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

export function pomodoroAppNode() {
  const url = absoluteUrl("/pomodoro/");
  return {
    "@type": "WebApplication",
    "@id": `${url}#app`,
    name: "Plomodoro",
    alternateName: [
      "Plomodoro Timer",
      "Plomodoro Pomodoro Timer App",
      "Study Studio",
      "Free Online Pomodoro, Flowtime & Hydration Study Timer",
    ],
    description:
      "Plomodoro (formerly Study Studio) is a free customizable online Pomodoro timer app and multi-widget focus canvas supporting 24-hour Marathon, Pomodoro cycles, Flowtime earned breaks, Stopwatch, break-timed hydration tracking with an interactive paper water bottle, local IndexedDB backgrounds/fonts/audio, Web Audio soundscapes, Active Recall prompts, and roaming pixel companions.",
    url,
    mainEntityOfPage: { "@id": `${url}#webpage` },
    image: absoluteUrl("/pomodoro/opengraph-image"),
    applicationCategory: "ProductivityApplication",
    operatingSystem: "Any (Web Browser)",
    browserRequirements: "Requires JavaScript and IndexedDB for local media storage.",
    inLanguage: "en",
    isAccessibleForFree: true,
    author: { "@id": personId },
    creator: { "@id": personId },
    isPartOf: { "@id": websiteId },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    featureList: [
      "24-hour Marathon, Pomodoro, Flowtime, and Stopwatch timer modes",
      "Break-aware hydration reminders paired with a draggable hand-drawn paper water bottle and customizable daily liter goals",
      "Hand-drawn Paper Craft widget surfaces alongside translucent glass presets and Canva-style smart alignment snapping",
      "Built-in photography and video study scenes plus local IndexedDB wallpaper, font, and audio uploads",
      "Synthesized Web Audio ambient mixer with rain, brown noise, cafe murmurs, fireplace, and gentle water drop cues",
      "Interactive roaming study companions, 16-week focus & hydration analytics, and Active Recall logging",
    ],
  };
}

/**
 * Identity nodes, rendered once by the root layout so every page carries the
 * same Person and WebSite entities with stable @ids.
 */
export function identityGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [personNode(), websiteNode()],
  };
}

/** Page-scoped graph. References the identity nodes by @id rather than
 * repeating them, so the entity is decoded as one person, not four. */
export function homeGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      pageNode({
        path: "/",
        name: "Parth Khansali: Computer Science Student & Software Developer",
        description: profileDescription,
        type: "ProfilePage",
        dateCreated: PROFILE_CREATED,
      }),
      ...projects.map((project) => projectNode(project)),
    ],
  };
}

export function pomodoroGraph(faqs?: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      pageNode({
        path: "/pomodoro/",
        name: "Plomodoro: Online Pomodoro Timer App, Flowtime & Hydration Desk",
        description:
          "Free online Pomodoro timer app with Flowtime, 24h marathon & stopwatch timers, break-aware hydration bottle, paper-craft widgets, ambient sound & local storage.",
        type: "WebPage",
      }),
      breadcrumbNode([
        { name: "Home", path: "/" },
        { name: "Plomodoro", path: "/pomodoro/" },
      ]),
      pomodoroAppNode(),
      ...(faqs && faqs.length ? [faqPageNode("/pomodoro/", faqs)] : []),
    ],
  };
}
