import { duke } from "@/data/duke";
import { absoluteUrl, withBasePath } from "@/data/site";

/**
 * Project facts. Every detail comes strictly from Parth's brief or inspected
 * source repositories on disk and public GitHub repos. Nothing is invented,
 * and no analytics or unverified claims appear anywhere.
 *
 * `tier` drives presentation order and schema: GEHU Connect is the sole flagship.
 */
export type ProjectTier = "flagship" | "completed" | "ongoing";

export interface ProjectLink {
  label: string;
  href: string;
}

export interface ProjectCaseStudy {
  problem: string;
  role: string;
  architecture: string[];
  decisions: string[];
  whatBroke: string[];
  results: string;
  whatNext: string[];
  honestLimits?: string;
}

export interface Project {
  slug: string;
  name: string;
  tier: ProjectTier;
  /** Short, factual label used in cards and headers. */
  kind: string;
  /** Concise SEO page title suffix when distinct from `kind`. */
  seoTitle?: string;
  status: string;
  /** One sentence used for meta descriptions and index rows. */
  summary: string;
  /** Overview prose for the project page. */
  body: string[];
  /** What actually happens inside it. Real implementation detail only. */
  details: { label: string; text: string }[];
  stack: string[];
  links: ProjectLink[];
  /** Schema.org type that honestly describes the artefact. */
  schemaType: "SoftwareApplication" | "SoftwareSourceCode" | "CreativeWork";
  operatingSystem?: string;
  applicationCategory?: string;
  /** Highlighted reading shown beside the project on its page. */
  reading?: { value: string; unit: string; note: string };
  /** Structured case-study sections verified against code. */
  caseStudy?: ProjectCaseStudy;
  /** Optional app icon shown beside the project title on its page. */
  icon?: string;
  /** Optional version/meta line shown under the title when `icon` is set. */
  metaLine?: string;
  /** A real screenshot of the running project, where one exists. */
  media?: {
    src: string;
    srcSet?: string;
    width: number;
    height: number;
    alt: string;
    caption: string;
  };
  /** Additional verified screenshots shown below the hero capture. */
  gallery?: {
    src: string;
    width: number;
    height: number;
    alt: string;
    caption: string;
  }[];
}

export const projects: Project[] = [
  {
    slug: "gehu-connect",
    name: "GEHU Connect",
    tier: "flagship",
    kind: "Campus networking app",
    seoTitle: "GEHU Connect: React Native & Spring Boot",
    status: "Deployed",
    summary:
      "Roughly 1,000 students at Graphic Era Hill University use GEHU Connect to share notes, find housing and keep up with campus groups.",
    body: [
      "A housing lead might be in one WhatsApp group, a class handout in another and a notice buried in a PDF. I built GEHU Connect to give students one place to find them.",
      "The app brings together community channels, a marketplace, housing listings and academic materials. I built the mobile client in React Native and Expo and the API in Java and Spring Boot.",
      "A student on patchy hostel Wi-Fi might cancel a slow upload and start again. Making sure the old transfer couldn't overwrite the new one mattered as much as getting the first upload to work.",
    ],
    details: [
      {
        label: "Mobile client",
        text: "Expo Router handles navigation, FlashList renders feeds and Redux Toolkit Query keeps recently loaded data available.",
      },
      {
        label: "API and chat",
        text: "Java 21 and Spring Boot 3.5.9 serve the API. Chat uses STOMP over WebSockets.",
      },
      {
        label: "Attachments",
        text: "The API approves up to ten attachments and 100 MB per batch. The phone uploads each file directly to Cloudflare R2.",
      },
      {
        label: "Caching",
        text: "Caffeine keeps frequently requested data in memory for five minutes. Redis provides a shared cache for 30 minutes.",
      },
    ],
    caseStudy: {
      problem:
        "When several people upload notes between classes, long transfers can keep other students waiting for the feed to load.",
      role:
        "I built the mobile app and backend, including chat, permissions, caching and the upload process.",
      architecture: [
        "The client requests short-lived upload URLs from Spring Boot and sends the files to R2.",
        "The API uses PostgreSQL for persistent data and checks Caffeine and Redis before repeating common lookups.",
      ],
      decisions: [
        "Limit the phone to three uploads at a time and space out retries when connectivity drops.",
        "Coordinate requests for the same missing cache key so a burst of students opening one channel doesn't trigger a burst of identical database queries.",
      ],
      whatBroke: [
        "A late upload could update the screen after cancellation. The client now checks that the transfer is still current.",
        "Chat messages could lose the identity established when the socket connected. The interceptor restores the sender from the session for later messages.",
      ],
      results:
        "Students can share course material without sending large files through the API servers that handle feeds and chat.",
      whatNext: [
        "Improve access to previously loaded pages in low-signal areas and trace which requests slow down between classes.",
      ],
      honestLimits:
        "The estimate of roughly 1,000 students describes overall use at GEHU. Daily activity hasn't been measured here.",
    },
    stack: [
      "React Native",
      "Expo",
      "Java",
      "Spring Boot",
      "Redis",
      "Cloudflare R2",
      "AWS SDK",
      "STOMP WebSockets",
    ],
    // No external app URL is linked while the legacy domain is inactive.
    links: [],
    schemaType: "SoftwareApplication",
    operatingSystem: "Android, iOS",
    applicationCategory: "SocialNetworkingApplication",
    reading: {
      value: "~1,000",
      unit: "students",
      note: "using the deployed app at GEHU",
    },
  },
  {
    slug: "netwich",
    name: "Netwich",
    tier: "completed",
    kind: "macOS & Windows networking utility",
    seoTitle: "Netwich 0.2.1: Multi-Link Aggregator & USB Auto-Tether",
    status: "Completed and released (v0.2.1)",
    summary:
      "A lightweight macOS utility (plus a Rust core for Windows and Linux) that combines Wi-Fi, Ethernet, and USB-tethered phones with zero-polling Android auto-tether and work-stealing downloads.",
    body: [
      "A Mac can have Wi-Fi and a USB-tethered phone plugged in at the same time while ordinary apps still push everything down one route. I built Netwich to assign each new connection across healthy adapters locally, with no cloud relay and no monthly bonding VPN.",
      "Version 0.2.1 moves browser extension setup straight into Downloads > Browser Extension (hiding the setup prompt once connected), opens brave://extensions and chrome://extensions directly via optional one-time Automation, adds a lightweight 7-day per-adapter data usage chart, and removes redundant extension ZIPs from the macOS DMG.",
      "On a live dual-link test combining home Wi-Fi (1.32 MB/s) and a USB-tethered Samsung phone (3.82 MB/s), four parallel streams through Netwich's local proxy moved 8 MB in 0.85s (9.41 MB/s aggregate). The Release Mac app sits around 54 MB RAM and 0.6% to 1.4% idle CPU with the window open.",
    ],
    details: [
      {
        label: "Compatibility",
        text: "Native SwiftUI and Metal app (~15 MB) for macOS 14 or later, plus netwich-core (zero-dependency Rust) for Windows, macOS, and Linux.",
      },
      {
        label: "USB Auto-Tether",
        text: "Uses kernel IOKit IOUSBHostDevice events (0 timers, 0 polling while unplugged) to launch TetherKit, request DHCP, and install a scoped feth0 route automatically on plug-in. iPhone USB works natively.",
      },
      {
        label: "Routing Modes",
        text: "Unified SOCKS5 + HTTP proxy on 127.0.0.1:1080 with Smart Stack, Failover, Sticky (10-min eTLD+1 affinity for banking/UPI), and Data Saver modes plus optional DoH DNS.",
      },
      {
        label: "Browser & Downloads",
        text: "Dynamic byte-range work stealing, SHA-256/MD5 checks, expired-link refresh, and auto-detected browser extension setup (Chrome, Brave, Edge, Arc, Firefox, Zen).",
      },
    ],
    caseStudy: {
      problem:
        "I stopped using Netwich daily because tethering my Android phone on macOS meant running a manual shell script after every cable bump, and a polling wrapper ate too much CPU and battery.",
      role:
        "I built the MergeKit Swift engine, the SwiftUI and Metal macOS app, the cross-platform Rust core, and the browser extension bridge.",
      architecture: [
        "AutoTetherManager registers IOKit USB attach/detach callbacks on a background queue, runs a single debounced tetherkit-cli --list check on plug-in, requests DHCP via ipconfig, and ensures a Darwin -ifscope feth0 route so IP_BOUND_IF works alongside Wi-Fi.",
        "The unified local proxy schedules outgoing connections across healthy adapters using Smart Stack, Failover, Sticky, or Data Saver rules, while netwich-core refreshes adapters automatically on Windows and Linux.",
      ],
      decisions: [
        "Strip every decorative dashboard element and show live throughput, per-link controls, routing modes, diagnostics, and browser detection right away.",
        "Install a single Release bundle into /Applications/Netwich.app under .metadata_never_index build paths so Spotlight never shows duplicate dev builds.",
        "Pause the Metal ambient backdrop when idle (10 fps when active) and skip redundant @Observable chart mutations when speed is flat zero.",
      ],
      whatBroke: [
        "Profiling caught stock tetherkit-cli 0.1.5 pinning a full CPU core at 97.5% while idle because std::this_thread::yield() returns immediately on macOS when no other runnable thread waits. Patching progressive backoff dropped idle CPU to 0.4% to 0.5%.",
        "An early unplug callback killed the driver during DHCP setup before the lease finished; restricting teardown to established sessions fixed the race.",
        "Multiple abrupt driver restarts can briefly stall a Samsung phone's DHCP reply until USB tethering is toggled once.",
      ],
      results:
        "Shipped Netwich 0.2.1 with 52 Swift tests (46 passed, 6 integration skipped without live flags), 5 Rust core tests, 54 MB Release RAM, 0.6% to 1.4% window-open idle CPU, and 9.41 MB/s aggregate throughput across Wi-Fi + USB tether.",
      whatNext: [
        "Publish Chrome Web Store and Firefox AMO signed extension builds so users skip Developer mode completely.",
        "Run full multi-hour battery and Windows physical-adapter benchmarks on netwich-core.",
      ],
      honestLimits:
        "A single TCP stream stays bound to one adapter, and browsers still require one manual confirmation click for unsigned local unpacked extensions. On macOS, Android RNDIS auto-tether needs TetherKit plus a one-time sudoers rule.",
    },
    icon: withBasePath("/shots/netwich-icon.png"),
    metaLine: "macOS 14+ · Version 0.2.1 · Windows/Linux core · MIT",
    media: {
      src: withBasePath("/shots/netwich-1440.jpg"),
      srcSet: `${withBasePath("/shots/netwich-720.jpg")} 720w, ${withBasePath("/shots/netwich-1440.jpg")} 1440w`,
      width: 1440,
      height: 976,
      alt: "Netwich 0.2.1 overview window showing live throughput sparkline, Wi-Fi adapter controls, USB Auto-Tether status, routing modes, and quick tools.",
      caption:
        "Netwich 0.2.1 overview with OLED dark chrome, live 60s throughput telemetry, USB Auto-Tether status, and all four routing modes.",
    },
    gallery: [
      {
        src: withBasePath("/shots/netwich-browser.jpg"),
        width: 1440,
        height: 976,
        alt: "Downloads > Browser Extension view showing Extension Connected, Brave Browser connected status, in-app Check button, and Safari system proxy note.",
        caption: "Browser Extension inside Downloads with live Brave detection and in-app Check.",
      },
      {
        src: withBasePath("/shots/netwich-connections.jpg"),
        width: 1440,
        height: 976,
        alt: "Connections page showing Wi-Fi adapter controls and 7-day stacked per-adapter data usage chart across Wi-Fi en0 and USB Tether feth0.",
        caption: "7-day stacked per-adapter data usage chart with zero Location Services permission.",
      },
      {
        src: withBasePath("/shots/netwich-tethering.jpg"),
        width: 1440,
        height: 976,
        alt: "USB Tethering view showing Android USB Auto-Tether watching via kernel IOKit events and 4-step setup guide.",
        caption: "Zero-polling IOKit Android USB Auto-Tether watcher and setup guide.",
      },
    ],
    stack: ["Swift 6", "SwiftUI", "Metal", "IOKit", "Rust", "SOCKS5", "IP_BOUND_IF"],
    links: [
      { label: "Source on GitHub", href: "https://github.com/ParthKhansali/Netwich" },
      {
        label: "Download for macOS",
        href: "https://github.com/ParthKhansali/Netwich/releases/latest",
      },
    ],
    schemaType: "SoftwareApplication",
    operatingSystem: "macOS 14 or later",
    applicationCategory: "UtilitiesApplication",
  },
  {
    slug: "duke-memory",
    name: "Duke Memory",
    tier: "completed",
    kind: "Bluetooth volume control for Android and Mac",
    seoTitle: "Duke Memory | Bluetooth volume for Android and Mac",
    status: "Open source",
    summary:
      "Duke Memory remembers how loud you like each pair of Bluetooth headphones on Android and Mac. It can turn a sudden volume jump back down.",
    body: [
      "My Mac was at 19% volume. I disconnected my phone from the same pair of ZEB-DUKE headphones and the Mac jumped to 88%. I could fix that on the laptop, but what happens when I walk out of range with just the phone?",
      "I built Duke Memory for Android. I can save my headphones, a speaker and the car separately, even when they aren't connected. Each has its own level and optional maximum. If I'm already listening at a lower volume, Duke leaves it there.",
      "Drag the waveform to preview a volume step and lift your finger to set it. The vinyl turns with your finger and a ripple follows the handle. The volume keys move both, too. I gave the same cat a spot on the launcher icon, headphones and all. On supported phones, swiping back from Settings reveals the previous screen as you drag.",
    ],
    stack: ["Java", "Android SDK", "AudioManager", "Bluetooth A2DP", "SwiftUI", "Core Audio"],
    links: [
      { label: "Android APK", href: duke.release },
      { label: "Mac download", href: duke.macRelease },
      { label: "Watch walkthrough (58s)", href: duke.youtubeUrl },
      { label: "GitHub source", href: duke.repository },
    ],
    details: [
      { label: "Setup", text: "Pause playback and take off your headphones. On Android, allow Nearby devices so Duke can recognize your headphones. Use My devices to add another pair. Notifications are optional in Settings." },
      { label: "Controls", text: "Quiet now lowers the volume in a tap. Both apps offer per-device limits. Android can also pause unwanted autoplay." },
      { label: "Battery", text: "The Android prototype checked five times a second. The Android app now reacts to audio events and stops monitoring when the last saved device disconnects." },
      { label: "Privacy", text: "Saved levels and the last correction stay on each device. Neither app records audio or uploads your profiles." },
    ],
    caseStudy: {
      problem: "Multipoint headphones can stay connected to a phone when a laptop drops out. Waiting for the phone to reconnect misses the volume jump.",
      role: "I reproduced the jump on my Mac, built the two native apps and tested the Android rules on a muted emulator.",
      architecture: [
        "A Bluetooth receiver starts the monitor. Android's AudioManager reports the current volume step and maximum.",
        "Before lowering volume, Duke checks the output a second time. On Android it skips calls, fixed-volume devices and ambiguous routes.",
        "On Mac, Core Audio reports output changes. Duke checks the device ID and reads its volume again just before making a correction.",
      ],
      decisions: [
        "A pinned target applies on reconnect. If I turn the volume down from step 4 to 1, the next sudden jump should land back at 1.",
        "The slider sends one change when you let go. The artwork rests between inputs. Reduce motion is a manual switch in Settings.",
      ],
      whatBroke: [
        "My first screen showed only the saved headphone volume. Switching to the speaker made it look wrong. I separated the current Android reading from the saved target.",
        "A pin could make small adjustments add up to a false alarm. Duke now compares each change with the last accepted step in that session.",
      ],
      results: "With Duke in the background, I moved the Android emulator slider from step 4 to 13 out of 15. Duke brought it back to 4. The Android rule tests cover 559,344 combinations. The Mac tests check 20,402 simulated cases for changes that could raise the volume.",
      honestLimits: "Duke needs one identifiable Bluetooth media output. Some LE Audio devices hide or change identity. A burst can get through before the system reports a jump. Duke can't control headset startup tones or internal gain. The first Mac release still needs a real headset reconnect test.",
      whatNext: ["Compare Samsung's finer volume steps with Android's public reading, then measure idle and playback battery use on real devices."],
    },
    schemaType: "SoftwareApplication",
    operatingSystem: "Android 13 or later",
    applicationCategory: "UtilitiesApplication",
  },
  {
    slug: "study-studio",
    name: "Plomodoro",
    tier: "completed",
    kind: "Pomodoro timer & hydration workspace",
    seoTitle: "Plomodoro: Online Pomodoro Timer, Flowtime & Hydration Workspace",
    status: "Live on site",
    summary:
      "A free browser Pomodoro timer app (formerly Study Studio) with Flowtime, break-aware hydration tracking, a draggable paper water bottle, custom backgrounds and sync.",
    body: [
      "Sometimes the next break is 25 minutes away. Sometimes it's whenever a test finally passes. I built Plomodoro (formerly Study Studio) so people can switch between those rhythms without rebuilding their desks or forgetting to drink water during long stretches.",
      "You can put a clock next to a task list, drag the liquid level inside a hand-drawn paper bottle during breaks, move a timer across the screen and mix rain with brown noise. Film Mode hides the controls, and a recall prompt lets you jot down what you remember on ruled paper after a block.",
      "You can start as a guest. Sign in with Google to carry your settings, tasks, hydration goals and study history to another device. Your own background videos, music and fonts stay in the browser where you imported them.",
    ],
    details: [
      {
        label: "Four timer modes",
        text: "Choose Pomodoro, Flowtime, a 24-hour Marathon countdown or a stopwatch. The display calculates elapsed time from timestamps.",
      },
      {
        label: "Hydration & Paper Craft",
        text: "Break-timed water reminders trigger after 20+ focus minutes or a 45-minute active cap. Drag the hand-drawn water bottle or switch widgets between Paper Craft and glass surfaces.",
      },
      {
        label: "Local files",
        text: "IndexedDB stores imported images, videos, audio, companion artwork and fonts on this device.",
      },
      {
        label: "Sound and motion",
        text: "Web Audio mixes ambient recordings with generated noise and quiet droplet cues. Pixel companions can roam the desk or perch on a timer.",
      },
      {
        label: "Study history",
        text: "A 16-week heatmap correlates daily focus blocks with hydration consistency. Leaderboard sharing is off by default.",
      },
    ],
    caseStudy: {
      problem:
        "A timer has to keep time while a student reads in another tab, track sessions across devices, and nudge hydration at real breaks rather than jarring alarms mid-sprint.",
      role:
        "I built the timer, widget layout, draggable paper water bottle, audio mixer, local file store and optional Firestore sync system.",
      architecture: [
        "The browser tracks each timer's start time and active focus time since the last sip. After long interruptions it recovers timers cleanly paused.",
        "Local files stay in IndexedDB. Signed-in accounts can sync workspace settings, hydration totals and study logs with Firestore.",
      ],
      decisions: [
        "Wait for the signed-in profile to load before writing changes. Merge logs and hydration records safely across devices so newer sips or blocks survive.",
        "Anchor hydration prompts to Pomodoro break boundaries and a configurable active-focus cap instead of background clock nagging.",
      ],
      whatBroke: [
        "Choosing the longer of two histories lost new sessions from a second device. Matching each session by ID lets both contributions survive.",
        "Last week's scores could appear in the current rankings. Firestore now selects the week before sorting entries by minutes.",
      ],
      results:
        "Plomodoro is live on this site. Guests can run timers and track hydration locally, and signed-in users can sync privately without joining the leaderboard.",
      whatNext: [
        "Add break-aligned 20-20-20 eye rest cues beside the hydration flow and publish a dedicated showcase writeup.",
      ],
      honestLimits:
        "The leaderboard counts self-reported timer sessions. Imported media files stay on the device where they were added.",
    },
    media: {
      src: withBasePath("/shots/study-studio-1440.jpg"),
      srcSet: `${withBasePath("/shots/study-studio-720.jpg")} 720w, ${withBasePath("/shots/study-studio-1440.jpg")} 1440w`,
      width: 1440,
      height: 900,
      alt: "Plomodoro workspace showing the transparent 24-hour companion ring timer, floating clock and quote widgets, roaming pixel companions, campfire prop, and control docks over Sunset Selfie Cat.",
      caption:
        "The Plomodoro (Study Studio) timer and floating widgets with a campfire and animated companions.",
    },
    stack: [
      "Next.js",
      "React",
      "TypeScript",
      "IndexedDB",
      "Web Audio API",
      "Firebase Spark",
    ],
    links: [{ label: "Launch Plomodoro", href: "/pomodoro/" }],
    schemaType: "SoftwareApplication",
    operatingSystem: "Any (Web Browser)",
    applicationCategory: "ProductivityApplication",
    reading: {
      value: "4",
      unit: "modes",
      note: "24h Marathon, Pomodoro, Flowtime & Stopwatch",
    },
  },
  {
    slug: "aranya",
    name: "ARANYA",
    tier: "ongoing",
    kind: "Geospatial wildlife intelligence",
    seoTitle: "ARANYA: Geospatial Conservation Prototype",
    status: "In progress",
    summary:
      "A 3D map prototype that explores where wildlife corridors meet settlements around Rajaji and Corbett in Uttarakhand.",
    body: [
      "It's hard to see why a stretch of forest might deserve a closer look when sightings, roads and settlements sit on different maps. ARANYA puts those layers on one CesiumJS globe.",
      "The demo opens in Uttarakhand. Pick a corridor and inspect the sightings, landscape features and nearby settlements that contribute to its score.",
      "The camera-trap records and scenarios are simulated. They let people explore the interface before field data is available.",
    ],
    details: [
      {
        label: "Map",
        text: "CesiumJS and vector tiles show terrain and corridor boundaries. Saved views include Rajaji, Corbett and Raiwala.",
      },
      {
        label: "Layers",
        text: "Camera-trap locations, roads, railway lines and villages sit alongside satellite vegetation imagery from NASA GIBS.",
      },
      {
        label: "Scoring",
        text: "Each zone shows how factors such as recent sightings, livestock density and distance from the forest edge affect its score.",
      },
    ],
    caseStudy: {
      problem:
        "A single number on a map tells the reader very little about why a particular corridor stands out.",
      role:
        "I built the map layers, camera presets and four scenarios for the Uttarakhand demo.",
      architecture: [
        "A Vite app manages the CesiumJS globe, with separate JavaScript modules for the camera and each set of spatial layers.",
        "The demo combines vegetation imagery with curated boundaries and simulated sightings.",
      ],
      decisions: [
        "Start at the sites covered by the demo so a visitor can inspect a corridor straight away.",
        "Show the inputs behind every score so someone can question a result.",
      ],
      whatBroke: [
        "Loading too many map features at once slowed the first view. I trimmed the initial layers and separated scenario changes from terrain rendering.",
      ],
      results:
        "The live prototype lets visitors explore four scenarios, including the Chilla-Motichur corridor.",
      whatNext: [
        "Compare the scenarios with verified historical incident records if a regional research partner can provide them.",
      ],
      honestLimits:
        "The demo uses synthetic sightings. No field validation has established predictive accuracy.",
    },
    media: {
      src: withBasePath("/shots/aranya-1440.jpg"),
      srcSet: `${withBasePath("/shots/aranya-720.jpg")} 720w, ${withBasePath("/shots/aranya-1440.jpg")} 1440w`,
      width: 1440,
      height: 900,
      alt: "Simulated camera-trap stations beside a terrain map of the Rajaji and Corbett region.",
      caption:
        "The Uttarakhand demo shows simulated camera-trap stations and corridor boundaries.",
    },
    stack: ["JavaScript", "CesiumJS", "Vite", "Vector Tiles", "Geospatial Data"],
    links: [
      { label: "Live prototype", href: "https://project-aranya.vercel.app" },
      { label: "Source on GitHub", href: "https://github.com/ParthKhansali/Project-Aranya" },
    ],
    schemaType: "SoftwareSourceCode",
  },
  {
    slug: "orvess-pat",
    name: "ORVESS-PAT",
    tier: "ongoing",
    kind: "Optical tracking simulation",
    seoTitle: "ORVESS-PAT: Optical Tracking Simulation",
    status: "In progress",
    summary:
      "A Python desktop simulator that compares how two optical communication trackers follow a faint beacon in noisy images.",
    body: [
      "For Smart India Hackathon problem SIH26169, we wanted to see when an optical communication tracker would lose sight of a beacon in fog. ORVESS-PAT lets us repeat that experiment in software.",
      "The workbench shows two trackers side by side. Each sees the same simulated scene and keeps its own history of observations. That separation turned out to be crucial to the comparison.",
    ],
    details: [
      {
        label: "Image model",
        text: "A simulated 640 × 480 camera produces monochrome frames with adjustable noise and fog.",
      },
      {
        label: "Comparison",
        text: "The baseline assumes a fixed level of measurement noise. The adaptive filter responds to changes in image quality.",
      },
      {
        label: "Desktop UI",
        text: "A PySide6 workbench displays both runs and their measurements side by side.",
      },
    ],
    caseStudy: {
      problem:
        "Two trackers appeared to perform almost identically in simulated fog. We needed to know whether the result came from the algorithms or the experiment.",
      role:
        "I built the simulation pipeline, the common interface for comparing trackers and the desktop views.",
      architecture: [
        "Python modules generate a scene and simulate the camera. Each tracker processes the same frames with its own observation history.",
        "The interface accepts several tracking methods and returns measurements the desktop app can compare.",
      ],
      decisions: [
        "Run both trackers on the same scene to keep changes in visibility consistent across the comparison.",
        "Keep the simulator separate from the UI so scripts can run repeated trials.",
      ],
      whatBroke: [
        "An early version gave both trackers the same search window. One could benefit from the other's last observation. Separating their state revealed where they lost track at different times.",
        "The simulated camera could move outside the scene after a signal dropout. Its travel now stays within the model's boundaries.",
      ],
      results:
        "The workbench can replay a comparison on screen or run repeated trials from Python scripts.",
      whatNext: [
        "Record a shared set of random seeds so a notebook and the desktop app can reproduce the same experiment.",
      ],
      honestLimits:
        "All the images are synthetic. The project has yet to be tested with physical optical communication equipment.",
    },
    stack: ["Python", "PySide6", "NumPy", "SciPy", "OpenCV", "Adaptive EKF"],
    links: [],
    schemaType: "SoftwareSourceCode",
  },
  {
    slug: "meghavyuha",
    name: "Meghavyuha",
    tier: "ongoing",
    kind: "Monsoon rainfall prototype",
    seoTitle: "Meghavyuha: Monsoon Forecast Prototype",
    status: "In progress",
    summary:
      "A monsoon research prototype that shows how historical rainfall errors can guide a forecast adjustment and where the evidence runs thin.",
    body: [
      "A forecast that runs too wet in the Western Ghats can behave differently during a monsoon break. Meghavyuha asks which past errors are relevant to the forecast on screen.",
      "I worked with team Against The Odds on this Smart India Hackathon 2026 prototype for problem SIH26080. Our Error Atlas groups past forecast errors by terrain and weather pattern.",
      "The dashboard shows the historical examples behind a proposed correction so readers can see when the evidence is sparse.",
    ],
    details: [
      {
        label: "Map scale",
        text: "The rainfall grid uses 0.25-degree cells, roughly 27 km across. District views summarize those cells.",
      },
      {
        label: "Dashboard",
        text: "Next.js, deck.gl and MapLibre GL display the map. Recharts plots candidate adjustments and verification scores.",
      },
      {
        label: "Evidence",
        text: "The dashboard shows the number of supporting examples and explains when a fallback is used.",
      },
    ],
    caseStudy: {
      problem:
        "A correction that helps with ordinary rain can hide unusually heavy rainfall or perform poorly over different terrain.",
      role:
        "I helped build the map and verification workspace and worked on how the Error Atlas explains each adjustment.",
      architecture: [
        "The web app combines rainfall layers with district summaries, comparison charts and a panel for inspecting past errors.",
        "The proposed method compares the original forecast with candidate corrections for similar historical conditions.",
      ],
      decisions: [
        "Show the grid size and number of matching historical cases alongside the suggested adjustment.",
        "Display probabilities for several heavy-rain thresholds so readers can examine how the methods handle extremes.",
      ],
      whatBroke: [
        "Early charts made a seasonal proxy look like a measured weather classification. We clarified which inputs were proxies in the documentation.",
      ],
      results:
        "The hosted prototype lets visitors inspect an example forecast, its proposed adjustments and the supporting evidence.",
      whatNext: [
        "Hold out complete monsoon seasons when comparing methods so the evaluation uses years the model hasn't seen.",
      ],
      honestLimits:
        "This is a research demo. Use official weather services for forecasts and warnings.",
    },
    media: {
      src: withBasePath("/shots/meghavyuha-1600.jpg"),
      srcSet: `${withBasePath("/shots/meghavyuha-800.jpg")} 800w, ${withBasePath("/shots/meghavyuha-1600.jpg")} 1600w`,
      width: 1600,
      height: 1034,
      alt: "Meghavyuha forecast dashboard for Dehradun showing rainfall probability bands, correction weights, and validation scores.",
      caption:
        "The Dehradun example shows regional rainfall layers, model weights and verification results.",
    },
    stack: ["Next.js 15", "TypeScript", "deck.gl", "MapLibre GL", "Python"],
    links: [
      { label: "Live deployment", href: "https://meghavyuha.vercel.app" },
      { label: "Source on GitHub", href: "https://github.com/ParthKhansali/MeghaVyuha" },
    ],
    schemaType: "SoftwareSourceCode",
  },
];

export const flagship = projects.find((project) => project.tier === "flagship")!;

export const otherProjects = projects
  .filter((project) => project.tier !== "flagship")
  .sort((a, b) => {
    const order: Record<ProjectTier, number> = {
      flagship: 0,
      completed: 1,
      ongoing: 2,
    };
    return order[a.tier] - order[b.tier] || a.name.localeCompare(b.name);
  });

export function getProject(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

export const projectUrl = (slug: string) => absoluteUrl(`/projects/${slug}`);


export const releasedNames = projects.filter((project) => project.tier !== "ongoing").map((project) => project.name);
export const profileDescription = `Parth Khansali, computer science student at Graphic Era Hill University in Dehradun. Developer of ${new Intl.ListFormat("en-IN").format(releasedNames)}.`;
