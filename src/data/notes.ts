export interface EngineeringNote {
  slug: string;
  title: string;
  seoTitle: string;
  summary: string;
  published: string;
  updated: string;
  readingTime: string;
  projectSlug: string;
  projectName: string;
  tags: string[];
  sections: {
    heading: string;
    paragraphs: string[];
    codeNote?: string;
  }[];
  faqs?: { q: string; a: string }[];
  takeaway: string;
}

export const notes: EngineeringNote[] = [
  {
    slug: "netwich-socket-pitfalls",
    title: "Four bugs that broke Netwich before v0.1.0 shipped",
    seoTitle: "Netwich Socket & Proxy Bugs",
    summary:
      "What broke while building Netwich (macOS SOCKS5 proxy + IP_BOUND_IF): 15s idle cuts, silent fallback, bridge CORS, and proxy restoration.",
    published: "2026-11-10T22:01:50+05:30",
    updated: "2026-11-10T22:01:50+05:30",
    readingTime: "4 min read",
    projectSlug: "netwich",
    projectName: "Netwich",
    tags: ["Swift 6", "macOS", "POSIX Sockets", "SOCKS5"],
    sections: [
      {
        heading: "1. The 15-second idle timeout killed SSH and WebSockets",
        paragraphs: [
          "Early versions of LocalProxyServer used a 15-second poll() wait while relaying bidirectional streams. Whenever neither peer sent bytes for 15 seconds, the relay treated that timeout as a finished socket and closed the tunnel.",
          "Normal web page loads hid this bug completely. The moment you left an SSH session idle, connected a WebSocket, or paused a download, the connection dropped cleanly with no error log.",
          "Fixing it meant separating an idle poll wait from socket EOF and only tearing down a flow when an actual read/write closed, reset, or exceeded health bounds.",
        ],
      },
      {
        heading: "2. Silent IP_BOUND_IF failures and proxy cleanup",
        paragraphs: [
          "macOS defaults all traffic onto one primary interface unless each outbound socket is explicitly pinned via IP_BOUND_IF. In early builds, failures on that setsockopt call were swallowed silently, meaning Netwich could quietly funnel every stream onto a single adapter while showing multiple links as active.",
          "A related state bug lived in SystemProxyManager: enabling SOCKS5 proxying turned on localhost forwarding across services and 'restored' them on exit by turning proxies off unconditionally. Anyone using a corporate SOCKS proxy lost their configuration.",
          "The fix was two-part: fail loudly when interface pinning errors out so the weighted scheduler avoids broken paths, and snapshot each service's (server, port, enabled) tuple before changing anything, restoring that snapshot on exit or crash recovery.",
        ],
      },
      {
        heading: "3. Localhost browser bridge security and filename traversal",
        paragraphs: [
          "Netwich includes Chrome and Firefox companion extensions talking to a loopback HTTP bridge on 127.0.0.1:19288. Originally that bridge reflected any Origin header in Access-Control-Allow-Origin. Any malicious web page could query active transfers or cancel downloads.",
          "Restricting allowed origins strictly to extension URL schemes and sanitizing incoming filenames (stripping path traversal components and NUL bytes in DownloadItem) closed both local attack surfaces, verified in unit tests.",
        ],
      },
      {
        heading: "4. What Netwich explicitly does not claim",
        paragraphs: [
          "A single TCP connection never runs faster than a single link, and a remote server that throttles per-connection speed will not saturate combined interfaces through more connections alone.",
          "Netwich speeds up multi-flow workloads and chunked range downloads across independent connections, without routing traffic through any external relay server.",
        ],
      },
    ],
    takeaway:
      "Network utilities fail silently at the boundaries: timeouts, permission errors, and cleanup paths matter as much as the scheduler.",
  },
  {
    slug: "gehu-connect-r2-and-layered-cache",
    title: "Keeping GEHU Connect responsive on flaky campus networks",
    seoTitle: "GEHU Connect Caching & R2 Uploads",
    summary:
      "Notes from shipping GEHU Connect to ~1,000 campus users: presigned Cloudflare R2 uploads, L1 Caffeine + L2 Redis locks, and STOMP WebSocket auth.",
    published: "2026-11-10T22:01:50+05:30",
    updated: "2026-11-10T22:01:50+05:30",
    readingTime: "4 min read",
    projectSlug: "gehu-connect",
    projectName: "GEHU Connect",
    tags: ["React Native", "Spring Boot", "Cloudflare R2", "Redis"],
    sections: [
      {
        heading: "1. Taking media bytes off the application server",
        paragraphs: [
          "Students share images, study documents, and voice notes all day, often over patchy hostel Wi-Fi or congested cellular data. Streaming multi-megabyte uploads through Spring Boot workers ties up request threads and bloats server memory.",
          "In MediaServiceImpl, the backend validates attachment counts (maximum 10 files, 100 MB total payload) and per-type byte limits (25 MB images/docs, 50 MB video), then signs short-lived PUT URLs via AWS SDK S3Presigner pointing straight at Cloudflare R2.",
          "On the Expo React Native client, uploads are bounded to 3 concurrent transfers with retry backoff (1.5s per attempt) and explicit cancel guards so stale retries cannot overwrite UI state after a user cancels.",
        ],
      },
      {
        heading: "2. L1 Caffeine + L2 Redis with stampede locks",
        paragraphs: [
          "Repeated permission lookups across channels, community settings, and feeds can overwhelm PostgreSQL during peak campus hours between classes.",
          "AbstractLayeredCacheService checks an in-process Caffeine L1 cache (5-minute TTL, capped at 10,000 keys) first, falls back to shared Redis L2 (30-minute TTL), and uses a ConcurrentHashMap of ReentrantLocks when stampede protection is enabled so bursts against an uncached key hit the database once instead of dozens of times.",
        ],
      },
      {
        heading: "3. Persisting STOMP principals across WebSocket frames",
        paragraphs: [
          "During real-time channel messaging, validating JWTs purely on initial handshake left individual SEND frames without a populated security context.",
          "WebSocketAuthInterceptor extracts the Bearer token on StompCommand.CONNECT into WebSocket session attributes and rebuilds the authenticated Spring Security principal on subsequent SEND frames without forcing clients to repeat full HTTP handshakes.",
        ],
      },
      {
        heading: "4. Keeping claims honest",
        paragraphs: [
          "Around 1,000 students at Graphic Era Hill University use GEHU Connect, which is enough traffic to expose every rough timeout, retry edge case, and UI lag that local testing hides. Every architecture choice above came from fixing real friction rather than premature optimization.",
        ],
      },
    ],
    takeaway:
      "Campus software lives or dies on bad networks: bound concurrency, keep media out of API threads, and guard shared lookups.",
  },
  {
    slug: "study-studio-zero-server-architecture",
    title: "Building a zero-server Pomodoro & 24h Focus Studio on Firebase Spark",
    seoTitle: "Zero-Server Pomodoro Study Studio Architecture",
    summary:
      "How Study Studio at /pomodoro/ runs drift-free timers, stores gigabytes of user videos/audio/fonts in browser IndexedDB, and syncs ~1,500 daily users inside Firestore's free Spark tier.",
    published: "2026-12-07T18:25:00+05:30",
    updated: "2026-12-08T07:10:00+05:30",
    readingTime: "5 min read",
    projectSlug: "study-studio",
    projectName: "Study Studio",
    tags: ["Next.js", "IndexedDB", "Web Audio", "Firebase Spark", "AEO"],
    sections: [
      {
        heading: "1. Why setInterval alone ruins 24-hour study timers",
        paragraphs: [
          "Modern browsers throttle background tab intervals down to once per second or pause them during sleep. If a countdown timer simply decrements a React counter on each tick, switching tabs during a 50-minute block or 24-hour marathon causes real wall-clock drift.",
          "Study Studio computes elapsed focus time strictly from Unix epoch deltas (`startedAtMs` + `accumulatedElapsedMs`) compared against `Date.now()`, persisted cleanly in `localStorage`. Closing or reloading a browser tab never loses active block progress.",
        ],
      },
      {
        heading: "2. Keeping user media and fonts off any backend (IndexedDB Vault)",
        paragraphs: [
          "Video wallpapers, custom `.mp3` playlists, `.woff2` typography, and animated pixel sprites quickly burn cloud object-storage bandwidth if uploaded to a server. Storing those binary blobs on a paid backend would turn a free student focus tool into an unexpected monthly bill.",
          "Instead, `mediaDb.ts` persists every uploaded image, MP4 video, audio track, sprite, and custom `@font-face` buffer inside browser `IndexedDB` (`study-studio-vault-v1`), rendering them via local Object URLs with zero server uploads and zero network egress.",
        ],
      },
      {
        heading: "3. Procedural ambient soundscapes via Web Audio API",
        paragraphs: [
          "Looping long audio files on load wastes megabytes before a student even starts studying. Alongside optional uploaded audio, `soundEngine.ts` synthesizes filtered brown noise, rain texture, cafe ambience, warm fireplace crackle, wind, and bell chimes directly through Web Audio nodes (`AudioContext`, `BiquadFilterNode`, gain envelopes) cleanly in memory.",
        ],
      },
      {
        heading: "4. Conflict-safe multi-device sync, anti-cheat rules & free-tier resilience",
        paragraphs: [
          "Signed-in Google accounts sync preferences, notes, tasks, quotes, and study logs across devices without expensive realtime listeners. Cloud writes are gated until initial UID hydration succeeds, conflicts resolve through optimistic revision transactions merging unique session IDs and tasks cleanly, and detailed logs beyond 420 fold into compact dailyArchive summaries instead of truncating long-term heatmaps.",
          "Server-side firestore.rules and atomic write batches bind every counter and leaderboard change strictly to real events: studio_registrations/{uid} deduplicates unique learner counts once per account, studio_sessions/{uid}_{sessionId} enforces timestamp/duration bounds and replay protection, studio_leaderboard stays opt-in off by default with daily self-reported limits (<= 1440 minutes and <= 48 sessions/day) plus weekKey-first cohort queries, and guest community counters share a 15-minute localStorage cache paired with a 30-minute offline circuit breaker if Spark quotas pause.",
        ],
      },
    ],
    faqs: [
      {
        q: "How does Study Studio avoid server bills when users upload custom videos and music?",
        a: "Custom background videos, wallpapers, MP3 audio tracks, sprites, and fonts are saved directly inside the user's browser IndexedDB (study-studio-vault-v1) rather than uploaded to cloud storage.",
      },
      {
        q: "Does the Pomodoro timer drift if I switch tabs while studying?",
        a: "No. Study Studio stores startedAtMs and accumulatedElapsedMs timestamps and calculates remaining time against Date.now(), so background tab throttling never slows the clock.",
      },
      {
        q: "What gets synced when I sign in with Google?",
        a: "Only compact JSON settings, tasks, notes, quotes, and study logs (or dailyArchive summaries past 420 sessions, kept under 96 KB) sync per UID via optimistic revision transactions. Public leaderboard participation in studio_leaderboard is opt-in (off by default) and can be deleted anytime alongside full self-service account removal.",
      },
    ],
    takeaway:
      "By pushing heavy media into IndexedDB and replacing live Firestore listeners with dirty-hash single reads, a full multi-user study workspace runs comfortably inside Firebase Spark's free daily quotas.",
  },
  {
    slug: "pomodoro-vs-flowtime-vs-24h-marathon",
    title: "Pomodoro vs. Flowtime vs. 24-Hour Marathon: choosing a focus protocol",
    seoTitle: "Pomodoro vs Flowtime vs 24h Marathon Guide",
    summary:
      "A clear, practical comparison of classic 25/5 & 50/10 Pomodoro cycles, earned-break Flowtime, and 24-hour endurance marathons paired with Active Recall and Zeigarnik bookmarks.",
    published: "2026-12-07T18:25:00+05:30",
    updated: "2026-12-07T18:25:00+05:30",
    readingTime: "4 min read",
    projectSlug: "study-studio",
    projectName: "Study Studio",
    tags: ["Pomodoro", "Flowtime", "Active Recall", "Study Science", "Productivity"],
    sections: [
      {
        heading: "1. Direct answer: which focus timer mode fits what kind of work?",
        paragraphs: [
          "Use Pomodoro (25/5 or 50/10) when procrastination is high and you need an easy start line. Use Flowtime when deep coding or proof writing makes a hard 25-minute alarm disruptive, turning total continuous focus into an earned proportional break. Use a 24-Hour Marathon countdown when tracking multi-block exam prep or study-with-me accountability with gentle hourly hydration checkpoints.",
        ],
      },
      {
        heading: "2. Why earned-break Flowtime beats rigid bells during debugging",
        paragraphs: [
          "Breaking out of working memory right when you hold five stack frames in your head costs ten minutes of context rebuilding. In Study Studio's Flowtime mode, the clock counts up smoothly while computing a real-time earned break (`duration / breakRatio`). Whenever natural concentration dips, one click transitions straight into your earned rest.",
        ],
      },
      {
        heading: "3. Active Recall and Zeigarnik break bookmarks",
        paragraphs: [
          "Finishing a 50-minute block feels productive even when nothing stuck. Study Studio prompts a lightweight 60-second retrieval dump (`ActiveRecallModal`) asking for three takeaways from memory without looking at notes, plus an optional Zeigarnik bookmark ('where did I pause mid-thought?') so restarting after a break takes zero friction.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is the difference between Pomodoro and Flowtime?",
        a: "Pomodoro uses fixed work and break intervals (such as 25/5 or 50/10), while Flowtime counts up until your concentration naturally dips and rewards you with a proportional earned break.",
      },
      {
        q: "How does a Zeigarnik break bookmark help studying?",
        a: "Writing down the exact mid-step or problem line where you paused keeps open context lightweight in your notes rather than your working memory, making it much faster to resume after a break.",
      },
    ],
    takeaway:
      "Treat timing modes as friction tools: Pomodoro lowers activation energy, Flowtime protects deep flow, and a 60-second recall dump turns hours logged into retained concepts.",
  },
  {
    slug: "bond-wifi-ethernet-usb-tethering-macos-ip-bound-if",
    title:
      "How to Bond Wi-Fi, Ethernet, and iPhone USB Tethering on macOS Locally with IP_BOUND_IF and SOCKS5",
    seoTitle: "Combine Wi-Fi, Ethernet & USB Tethering on macOS (IP_BOUND_IF)",
    summary:
      "A practical systems guide to combining Wi-Fi, wired Ethernet, and phone tethering on macOS using local SOCKS5 proxying and Darwin IP_BOUND_IF socket binding without remote VPN servers.",
    published: "2026-12-09T18:45:00+05:30",
    updated: "2026-12-09T18:45:00+05:30",
    readingTime: "5 min read",
    projectSlug: "netwich",
    projectName: "Netwich",
    tags: ["macOS", "Networking", "Swift", "SOCKS5", "IP_BOUND_IF"],
    sections: [
      {
        heading: "1. Direct answer: why macOS leaves secondary links idle",
        paragraphs: [
          "Even when a MacBook shows both Wi-Fi (en0) and iPhone USB or Ethernet (en5) connected at once, the kernel routing table picks one primary Service Order interface for default outbound traffic. Every new browser tab, package install, or file download goes down that single path while your second link sits idle.",
          "Netwich fixes this purely on-device by running a local SOCKS5 server at 127.0.0.1:1080. When an application connects through that proxy, Netwich pins each outbound TCP socket explicitly to a chosen physical network interface via Darwin's IP_BOUND_IF socket option before connecting.",
        ],
      },
      {
        heading: "2. Weighted least-connections scheduling over measured EWMA health",
        paragraphs: [
          "Sending every packet round-robin breaks if one connection is a 12 ms fiber line and the other is a congested cellular hotspot. In MergeKit Core, Netwich probes active interfaces continuously and maintains an exponentially weighted moving average (EWMA) of round-trip time and measured throughput.",
          "When placing a new outbound stream, the weighted least-connections scheduler prefers adapters with strong effective capacity and fewer active streams, shifting new flows immediately if a link stalls or disconnects without disturbing unrelated connections on surviving links.",
        ],
      },
      {
        heading: "3. Multi-stream range downloads vs single-TCP limits",
        paragraphs: [
          "One socket bound via IP_BOUND_IF uses one physical adapter for its lifetime, meaning a single slow SSH stream or unchunked video stream will never magically combine two links into twice the single-stream speed.",
          "Multi-flow workloads (multiple assets, package fetches, browser tabs) and large downloadable files split into concurrent HTTP byte-range chunks do aggregate bandwidth across every active connection, paired cleanly with Chromium and Firefox extension bridges talking to Netwich's loopback 127.0.0.1:19288 controller.",
        ],
      },
      {
        heading: "4. Local verification with mergecli and clean proxy restoration",
        paragraphs: [
          "You can inspect interface scoring directly via the bundled mergecli tool and verify that enabling/disabling Netwich snapshots existing proxy tuples in SystemProxyManager, so quitting cleanly restores prior corporate or local proxy configurations rather than wiping them.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you combine Wi-Fi and iPhone USB tethering on a Mac without paying for a VPN?",
        a: "Yes. Using local SOCKS5 socket binding via Darwin IP_BOUND_IF, Netwich distributes outbound flows and ranged downloads across Wi-Fi, Ethernet, and USB tethering directly on your Mac without routing traffic through any external relay server.",
      },
      {
        q: "Does Netwich speed up a single TCP connection or video call?",
        a: "No. Standard TCP binds one socket to one interface. Netwich accelerates multi-connection traffic and parallel byte-range downloads across multiple links while providing instant failover if one adapter drops.",
      },
      {
        q: "What macOS versions does Netwich support?",
        a: "Netwich is built with Swift 6 toolchain compatibility and SwiftUI for macOS 14 or later, available as an open-source MIT-licensed release on GitHub (ParthKhansali/Netwich).",
      },
    ],
    takeaway:
      "For multi-link laptops, per-socket IP_BOUND_IF binding through a local SOCKS5 server eliminates cloud relay hops, subscriptions, and telemetry while putting every connected adapter to work.",
  },
];

export function getNote(slug: string): EngineeringNote | undefined {
  return notes.find((n) => n.slug === slug);
}
