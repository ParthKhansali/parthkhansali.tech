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
  images?: {
    src: string;
    width: number;
    height: number;
    alt: string;
    caption: string;
  }[];
  takeaway: string;
}

const entries: EngineeringNote[] = [
  {
    slug: "macos-chromium-extensions-cli-automation-mv3-heartbeat",
    title: "Why brave://extensions opened a blank tab from CLI (and how I fixed extension setup)",
    seoTitle: "Open brave://extensions on macOS & Fix MV3 Heartbeat",
    summary:
      "Passing brave://extensions to Brave on macOS opened a blank new tab, and MV3 service worker GET requests missed localhost heartbeat detection. Here is what actually worked in Netwich 0.2.1.",
    published: "2026-12-27T13:30:00+05:30",
    updated: "2026-12-27T13:30:00+05:30",
    readingTime: "3 min read",
    projectSlug: "netwich",
    projectName: "Netwich",
    tags: ["macOS", "SwiftUI", "Brave", "Chromium", "Manifest V3", "AppleScript"],
    sections: [
      {
        heading: "Opening brave://extensions from macOS isn't as simple as open -a",
        paragraphs: [
          "Passing brave://extensions to Brave's own binary on macOS printed \"Opening in existing browser session.\" Then it opened a blank New Tab. Not extensions. Just chrome://newtab/.",
          "I ran into that while building Netwich's browser extension installer. On macOS, open -a \"Brave Browser\" brave://extensions fails quietly because Brave's Info.plist only registers http, https, and file in CFBundleURLSchemes. And a plain link inside an http://127.0.0.1 setup page gets blocked by Chromium before it starts. There's no magic flag that drops a local unpacked extension into an active profile either, because Google removed --load-extension in Chrome 137+ and Brave only keeps it alive until you quit the browser.",
          "So I tested Brave 159 against a throwaway --user-data-dir profile with remote debugging on port 19999. Reading /json/list confirmed the ugly truth: forwarding brave://extensions or chrome://extensions into an already running session always turned into chrome://newtab/.",
        ],
      },
      {
        heading: "One-time AppleEvents beats Cmd+T, Cmd+V",
        paragraphs: [
          "My first workaround skipped Automation permissions altogether and copied brave://extensions to the clipboard. Terrible move. Nobody wants to press Cmd+T, Cmd+V, Return just to hit a button labeled Add to Brave.",
          "Brave's scripting.sdef dictionary actually exposes make new tab with properties {URL:\"...\"}. Calling NSAppleScript directly from Netwich (with NSAppleEventsUsageDescription in Info.plist) triggers one standard macOS Allow prompt, then opens brave://extensions straight in a new tab every single time. And before launching the tab, Netwich copies the unpacked extension folder path so Load unpacked is one paste away.",
          "But some users click Don't Allow, and Firefox doesn't expose an AppleScript tab API at all. For those cases Netwich falls back to a local setup guide on 127.0.0.1:19288/install. Its Open button calls POST /open-extensions only after checking Sec-Fetch-Site, the loopback Origin header, and a per-launch random token compared in constant time. Random websites still hit HTTP 403.",
        ],
      },
      {
        heading: "Why the green Connected badge stayed off",
        paragraphs: [
          "The second surprise hit right after I loaded the extension in Brave. It was running. Netwich's bridge was listening on 127.0.0.1:19288. Still, the Connected badge wouldn't turn green.",
          "In Manifest V3, a privileged GET fetch from a service worker with <all_urls> host permissions can omit the Origin header. My bridge only logged a heartbeat when Origin started with chrome-extension:// or moz-extension://. That meant the extension could ping Netwich every 30 seconds and Netwich would shrug it off.",
          "Adding X-Netwich-Extension and X-Netwich-Client headers (allowing both in Access-Control-Allow-Headers on OPTIONS preflight) fixed identification across Brave, Chrome, Edge, Opera, Vivaldi, and Firefox. I also treated loopback GET /status requests with a Mozilla user-agent as a legacy heartbeat so extensions loaded before the update flipped green right away. Clicking Test used to dump raw JSON into a browser tab, which confused everyone, so it's now an in-app Check button with plain-English status.",
        ],
      },
      {
        heading: "Where the extension belongs, and what I cut",
        paragraphs: [
          "The extension only exists for automatic browser downloads. Putting it in its own top-level sidebar tab gave it more weight than it earned, so I moved it into Downloads as a Queue | Browser Extension sub-tab. Until it connects, Queue shows one calm prompt banner. Once connected, that banner disappears.",
          "I also stripped the separate Extensions ZIP folder out of the macOS DMG because Netwich.app already bundles both extension folders, leaving the standalone ZIPs on GitHub strictly for Firefox signing and Windows or Linux netwich-core. For the 7-day stacked data usage chart in Connections and Data Caps, I tracked bytes per interface like en0 and feth0 instead of Wi-Fi SSID, because reading SSID on macOS 14+ requires Location Services permission and the interface name doesn't.",
          "Signed Chrome Web Store and Firefox Add-ons builds are still on the to-do list, so local unpacked installs still need that single Developer mode click.",
        ],
      },
    ],
    faqs: [
      {
        q: "Why does open -a \"Brave Browser\" brave://extensions open my last tab on macOS?",
        a: "Brave's Info.plist only lists http, https, and file under CFBundleURLSchemes, so macOS drops internal brave:// schemes. Even launching the binary directly opens chrome://newtab/ in an existing session; NSAppleScript using Brave's scripting.sdef dictionary opens brave://extensions cleanly once Automation is allowed.",
      },
      {
        q: "Can a macOS app silently install an unpacked Chrome or Brave extension?",
        a: "No. Chromium blocks silent third-party extension injection, Chrome 137+ removed --load-extension, and Brave only keeps --load-extension for a single browser session. Only store-signed builds (Chrome Web Store or Firefox Add-ons) skip Developer mode.",
      },
      {
        q: "Why does Netwich track data usage by en0 and feth0 instead of Wi-Fi network name?",
        a: "Reading the Wi-Fi SSID on macOS 14 and later requires Location Services permission via CoreWLAN. Counting bytes per network interface needs zero extra permissions and zero background polling.",
      },
    ],
    images: [
      {
        src: "/shots/netwich-browser.jpg",
        width: 1440,
        height: 976,
        alt: "Netwich Downloads > Browser Extension panel showing Extension Connected, Brave Browser connected badge, in-app Check button, and Safari system proxy note.",
        caption: "Browser Extension embedded in Downloads with live Brave detection and in-app Check.",
      },
      {
        src: "/shots/netwich-connections.jpg",
        width: 1440,
        height: 976,
        alt: "Netwich Connections view showing Wi-Fi en0 and 7-day stacked per-adapter data usage chart.",
        caption: "7-day stacked data usage chart tracked per interface with zero Location Services prompt.",
      },
    ],
    takeaway:
      "One optional macOS permission that actually opens the tab beats a zero-permission workaround that hands the user three extra shortcuts.",
  },
  {
    slug: "duke-memory-volume-jumps",
    title: "When a Bluetooth headset jumps from 19% to 88%",
    seoTitle: "Bluetooth Volume Jumps on Android and Mac | Duke Memory",
    summary:
      "Disconnecting my phone sent my Mac's volume up. That led to Duke Memory for Android and later a native Mac utility. How can an app tell a jump from a deliberate change?",
    published: "2026-12-14T11:11:56+05:30",
    updated: "2026-12-15T00:22:00+05:30",
    readingTime: "2 min read",
    projectSlug: "duke-memory",
    projectName: "Duke Memory",
    tags: ["Android", "Bluetooth A2DP", "Java", "AudioManager", "macOS", "SwiftUI", "Core Audio"],
    sections: [
      {
        heading: "One headset, two connections",
        paragraphs: [
          "I had my ZEB-DUKE headphones paired with my laptop and phone. My Mac was at 19%. When I disconnected the phone, the Mac stayed connected and went up to 88%. A rule that only ran when the headphones connected would have missed it.",
          "The first fix lived on my laptop. Once I walked away with just my phone, the laptop couldn't do anything about the phone's volume. I built Duke Memory to follow the media level on Android itself.",
        ],
      },
      {
        heading: "Why the number looked wrong",
        paragraphs: [
          "An early screen kept showing the headphone target even when the speaker was playing. The app knew what I wanted on my headphones. I was looking for the level of the output I could hear.",
          "Now the big number follows the Android media stream. Step 4 out of 15 reads as 27%. The headset's saved level sits beside its name. These numbers can differ, and a Samsung volume panel with finer steps can show more detail than the app can read.",
        ],
      },
      {
        heading: "The slider had to agree with the monitor",
        paragraphs: [
          "A quick drag from step 4 to 11 looks just like the sort of jump Duke tries to undo. I didn't want to turn monitoring off for a couple of seconds each time someone touched the slider.",
          "While a finger moves, the record turns and the waveform previews the selected step. When the finger lifts, Duke checks the output and current volume again. It only accepts the new level for this session if Android reports the requested step on the same output. A pinned level still applies on reconnect.",
        ],
      },
      {
        heading: "What I could reproduce",
        paragraphs: [
          "I tested with audio disabled, using a temporary emulator build that treated the speaker as a headset. A deliberate drag from 4 to 11 stuck. In a separate test, a jump on the system slider from 4 to 13 while Duke was in the background came back down to 4.",
          "That test covers the app's response to a reported change. A headset can change its own gain or play a startup tone without changing the Android step. Even when Android reports the jump, there can be a short burst before the correction.",
        ],
      },
      {
        heading: "Duke Memory for Mac 1.0",
        paragraphs: [
          "My first Mac build put a volume number in the menu bar all day. Now a small headphones icon appears when Duke is watching a saved output. I can hide it entirely and open the controls from Spotlight.",
          "The tricky part was a drag that starts on headphones and ends after macOS switches to speakers. The SwiftUI panel holds the original output and volume. On release, Duke asks Core Audio for both again and drops the change if either has moved.",
        ],
      },
    ],
    faqs: [
      {
        q: "How can Android remember a different Bluetooth volume for each device?",
        a: "In Duke Memory, open My devices and save a profile for each headset. The app remembers gradual adjustments and can lower a higher level when that output reconnects.",
      },
      {
        q: "Why does disconnecting a laptop spike Bluetooth headphone volume?",
        a: "With multipoint, one connection can end while the other keeps playing. On my headset the volume changed even though the Mac stayed connected. Duke watches for a reported jump during playback as well as on reconnect.",
      },
      {
        q: "Does Duke Memory poll in the background or use internet permissions?",
        a: "The Android app listens for Bluetooth and media volume changes. The Mac app uses Core Audio notifications. Both can recheck a change briefly, and neither runs a repeating poll. The Android app requests no internet permission.",
      },
      {
        q: "Can I use the same headphones on Android and Mac?",
        a: "Yes. Save the headphones in each app. Each device remembers its own level, so the phone can still respond when you walk away from the Mac. The Mac download requires macOS 13 or later on Apple silicon.",
      },
    ],
    takeaway: "The volume I hear now, the level I want next time and the change I'm previewing are three different values. Keeping them separate made the slider usable.",
  },
  {
    slug: "netwich-socket-pitfalls",
    title: "Four bugs I found while building Netwich",
    seoTitle: "Netwich socket and proxy bugs",
    summary:
      "Why an idle SSH session dropped after 15 seconds, and what I changed in the macOS proxy before shipping Netwich v0.1.0.",
    published: "2026-11-10T22:01:50+05:30",
    updated: "2026-12-14T11:10:05+05:30",
    readingTime: "2 min read",
    projectSlug: "netwich",
    projectName: "Netwich",
    tags: ["Swift 6", "macOS", "POSIX Sockets", "SOCKS5"],
    sections: [
      {
        heading: "A quiet socket looked closed",
        paragraphs: [
          "Loading a web page made the relay look healthy. Leaving an SSH session open while I read the terminal output told a different story. After 15 seconds of silence, the connection disappeared.",
          "The relay waited up to 15 seconds for data in either direction. When that wait expired, it closed the tunnel. I changed the loop so a timeout lets it check the connection again. A read that reaches the end of the stream still closes it.",
        ],
      },
      {
        heading: "The dashboard showed two links while one did all the work",
        paragraphs: [
          "Netwich asks macOS to bind each outgoing socket to a chosen interface with IP_BOUND_IF. An early version ignored a failed request, so the system could route traffic over the default interface while the dashboard showed both adapters in use.",
          "The relay now reports a failed binding to the scheduler. The scheduler can then avoid assigning more work to that path.",
        ],
      },
      {
        heading: "Turning the proxy off lost the previous settings",
        paragraphs: [
          "Some people already have a proxy set up on their Mac. Disabling every proxy on quit left those people with a broken configuration.",
          "Netwich now saves the address, port and enabled state for each network service before it changes anything. It uses that snapshot on quit and during crash recovery.",
        ],
      },
      {
        heading: "The browser bridge trusted too much",
        paragraphs: [
          "The browser extensions talk to a small local service that manages downloads. I restricted which origins it accepts and added tests for how Netwich handles filenames supplied by a remote server.",
        ],
      },
    ],
    images: [
      {
        src: "/shots/netwich-1440.jpg",
        width: 1440,
        height: 976,
        alt: "Netwich 0.2.1 overview window showing live throughput telemetry, Wi-Fi adapter controls, and routing modes.",
        caption: "Netwich 0.2.1 overview with live 60s throughput telemetry and routing modes.",
      },
    ],
    takeaway:
      "My most useful proxy test was leaving a terminal alone for longer than the relay timeout. An active download would have kept that bug hidden.",
  },
  {
    slug: "gehu-connect-r2-and-layered-cache",
    title: "Keeping GEHU Connect responsive on campus Wi-Fi",
    seoTitle: "GEHU Connect uploads and caching",
    summary:
      "How GEHU Connect handles large attachments, repeated permission checks and chat messages for roughly 1,000 students.",
    published: "2026-11-10T22:01:50+05:30",
    updated: "2026-12-14T11:10:05+05:30",
    readingTime: "2 min read",
    projectSlug: "gehu-connect",
    projectName: "GEHU Connect",
    tags: ["React Native", "Spring Boot", "Cloudflare R2", "Redis"],
    sections: [
      {
        heading: "Send the attachment straight to storage",
        paragraphs: [
          "A student sharing lecture notes over slow hostel Wi-Fi can tie up a server thread for the whole transfer. That matters when several classes finish at once and people are also opening feeds and chat.",
          "I moved the file transfer out of Spring Boot. The API checks the file type and size, then signs a short-lived upload URL. The phone sends the bytes straight to Cloudflare R2.",
          "A batch can contain up to ten attachments and 100 MB in total. The client uploads at most three at a time, spaces out retries and checks for cancellation before applying a late result.",
        ],
      },
      {
        heading: "Stop repeated requests from all missing the cache together",
        paragraphs: [
          "Opening a channel can trigger several checks for the same community role. The first place the API looks is its in-process Caffeine cache. A miss goes to shared Redis and finally to PostgreSQL.",
          "The caches keep entries for five and thirty minutes respectively. When several requests on one server miss the same protected key, a lock lets one request fetch the value while the others wait and check again.",
        ],
      },
      {
        heading: "Keep the sender attached to the chat session",
        paragraphs: [
          "A successful WebSocket connection once left later messages without a signed-in sender. The STOMP interceptor now saves the authentication details during connection and uses them to restore the sender on later messages.",
        ],
      },
    ],
    takeaway:
      "The upload still takes as long as the student's connection allows. Moving the transfer to R2 keeps that wait from holding up unrelated requests.",
  },
  {
    slug: "study-studio-zero-server-architecture",
    title: "What Study Studio keeps in your browser",
    seoTitle: "Study Studio timers, local files and sync",
    summary:
      "How a browser timer handles sleeping tabs, where custom wallpapers go and which parts of Study Studio sync when you sign in.",
    published: "2026-12-07T18:25:00+05:30",
    updated: "2026-12-14T11:10:05+05:30",
    readingTime: "2 min read",
    projectSlug: "study-studio",
    projectName: "Study Studio",
    tags: ["Next.js", "IndexedDB", "Web Audio", "Firebase Spark"],
    sections: [
      {
        heading: "A timer needs a clock, even when the tab is hidden",
        paragraphs: [
          "Imagine starting a 50-minute Pomodoro and switching to a PDF. If the browser slows the timer callback, subtracting a second per callback leaves time on the clock that you already spent studying.",
          "Study Studio saves a start time and the time accumulated before the most recent pause. When the screen refreshes, it calculates elapsed time from those values. If the browser closes or the device sleeps for a long stretch, the recovery code can pause the timer at the last recorded activity.",
        ],
      },
      {
        heading: "A wallpaper stays on the device that imported it",
        paragraphs: [
          "A video background can be much larger than an entire semester of session logs. I use IndexedDB for imported videos, images, audio, fonts and companion artwork. The browser reads these files locally.",
          "That choice has a visible tradeoff. If you sign in on a second device, you need to import the wallpaper there too. Clearing the site's storage can also remove the browser's copy.",
        ],
      },
      {
        heading: "Mix ambient sounds on demand",
        paragraphs: [
          "The mixer uses Web Audio to generate brown noise and blend recordings such as rain and a fireplace. The audio engine caches decoded clips so the next adjustment can reuse them.",
        ],
      },
      {
        heading: "Merge a session from a second device",
        paragraphs: [
          "Suppose the laptop has ten logged sessions while the phone has just one new one. Keeping the longer history would lose the session on the phone. Study Studio checks the saved revision and merges sessions by ID when copies diverge.",
          "The app waits for the signed-in profile to load before writing. As the history grows, it folds older entries into daily totals to keep the calendar useful without sending every past session on each update.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do I need a Google account to run a timer?",
        a: "No. Guests can run timers and save their workspace in the browser.",
      },
      {
        q: "Does signing in put me on the leaderboard?",
        a: "No. Sharing is off by default. You can sync settings, tasks, notes and study logs privately without joining the rankings.",
      },
      {
        q: "Can I start a countdown on one device and watch it run on another?",
        a: "The synced copy of a timer is paused. A running countdown belongs to the device where you started it.",
      },
    ],
    takeaway:
      "The three things on the same screen have different lifetimes. The clock runs on this device, the wallpaper stays in this browser and a signed-in account can carry the study history between devices.",
  },
  {
    slug: "pomodoro-vs-flowtime-vs-24h-marathon",
    title: "Choosing a timer for the work in front of you",
    seoTitle: "Pomodoro, Flowtime or Marathon?",
    summary:
      "Try a fixed block for revision, a break based on time spent debugging, or one countdown across several study sessions.",
    published: "2026-12-07T18:25:00+05:30",
    updated: "2026-12-14T11:10:05+05:30",
    readingTime: "2 min read",
    projectSlug: "study-studio",
    projectName: "Study Studio",
    tags: ["Pomodoro", "Flowtime", "Active Recall", "Productivity"],
    sections: [
      {
        heading: "Pomodoro for a task with a clear end",
        paragraphs: [
          "For a set of practice questions, try 25 minutes of work and a five-minute break. Before you start, pick the questions you plan to finish. At the bell, mark the ones you still need to revisit.",
          "Study Studio also offers longer blocks. The default Pomodoro gives you 50 minutes of focus and ten minutes off, with a 25-minute break after every fourth round.",
        ],
      },
      {
        heading: "Flowtime when an alarm would interrupt the work",
        paragraphs: [
          "When you're tracing a bug, the right stopping point might be the first failing test you can reproduce. Start Flowtime and let the clock count up until you get there.",
          "At the default ratio, 35 minutes of work earns a seven-minute break. The app keeps breaks between one and 45 minutes. You can adjust the ratio.",
        ],
      },
      {
        heading: "Marathon for a shared deadline",
        paragraphs: [
          "A long countdown helps when several revision blocks need to fit into one window. Set the duration, plan breaks and pause the clock when you step away. The hourly reminder leaves the countdown running.",
          "If you only want to measure how long one problem takes, use the stopwatch.",
        ],
      },
    ],
    faqs: [
      {
        q: "What should I put in the recall prompt?",
        a: "Close your notes and write down three points you can explain from memory. Check the one you felt least sure about.",
      },
      {
        q: "What makes a useful break bookmark?",
        a: "Leave yourself one action you can take as soon as you return. For example, rerun the failing test with an empty input.",
      },
    ],
    takeaway:
      "Choose where you want to stop first. A timer can mark the end of a block, wait for a natural pause or keep a deadline in view.",
  },
  {
    slug: "bond-wifi-ethernet-usb-tethering-macos-ip-bound-if",
    title: "Using Wi-Fi, Ethernet and USB tethering together on a Mac",
    seoTitle: "How Netwich uses multiple links on macOS",
    summary:
      "Netwich assigns connections to different network adapters. See why a large download can use two links while a single SSH session stays on one.",
    published: "2026-12-09T18:45:00+05:30",
    updated: "2026-12-27T12:40:00+05:30",
    readingTime: "2 min read",
    projectSlug: "netwich",
    projectName: "Netwich",
    tags: ["macOS", "Networking", "Swift", "SOCKS5", "IP_BOUND_IF"],
    sections: [
      {
        heading: "Two connected adapters can still leave one idle",
        paragraphs: [
          "A Mac can show a working Wi-Fi connection and an iPhone USB tether at the same time. Ordinary outbound connections often follow the same default route. To put both links to work, Netwich makes a choice each time an app opens a connection through its local SOCKS5 proxy.",
          "The proxy opens a socket and asks macOS to use the selected adapter through IP_BOUND_IF. That choice stays with the socket.",
        ],
      },
      {
        heading: "Choose a path for the next connection",
        paragraphs: [
          "Splitting requests evenly can overload a weak hotspot. The scheduler considers recent latency, throughput and the number of connections already assigned to each adapter.",
          "When one link degrades, the scheduler can direct new work elsewhere. A connection already using the failed link may still need to reconnect.",
        ],
      },
      {
        heading: "When one file can use two links",
        paragraphs: [
          "A server that accepts byte ranges can send the beginning and end of a file in separate requests. Netwich can assign those requests to different adapters and write the results into the right places on disk.",
          "If the server only supports a single transfer, that download stays on one adapter. Separate downloads can still share the available links.",
        ],
      },
      {
        heading: "Leave the previous settings intact",
        paragraphs: [
          "Netwich saves each network service's original proxy settings before applying its own. Quitting restores the saved configuration, including any proxy that was already enabled.",
        ],
      },
    ],
    faqs: [
      {
        q: "Does Netwich need a cloud relay?",
        a: "No. The scheduler and SOCKS5 proxy run on your Mac. Each connection reaches its destination through the selected adapter.",
      },
      {
        q: "Will it double the speed of a video call?",
        a: "A single TCP connection uses one link. The benefit depends on whether an app uses the proxy and can split its work into several connections.",
      },
      {
        q: "Which systems can run Netwich?",
        a: "The native SwiftUI and Metal app supports macOS 14 or later. The companion netwich-core Rust engine runs on Windows, macOS, and Linux under the MIT license.",
      },
    ],
    images: [
      {
        src: "/shots/netwich-1440.jpg",
        width: 1440,
        height: 976,
        alt: "Netwich 0.2.1 overview window showing live throughput sparkline, Wi-Fi adapter controls, USB Auto-Tether status, and routing modes.",
        caption: "Netwich 0.2.1 overview combining local links over 127.0.0.1:1080.",
      },
      {
        src: "/shots/netwich-connections.jpg",
        width: 1440,
        height: 976,
        alt: "Netwich Connections view showing Wi-Fi adapter controls and 7-day stacked per-adapter data usage chart.",
        caption: "Per-adapter controls and 7-day stacked data usage across Wi-Fi and USB tether.",
      },
    ],
    takeaway:
      "Before comparing speeds, check whether the server supports byte ranges and whether the app uses the proxy. Those details determine which transfers can use more than one link.",
  },
  {
    slug: "netwich-zero-polling-usb-tether-cpu-fix",
    title: "Why my Android USB tether burned 97.5% CPU at idle on macOS",
    seoTitle: "Fixing 97.5% idle CPU in Android USB tethering on macOS",
    summary:
      "I stopped using Netwich because tethering my phone took a shell script every time. Automating it with IOKit exposed a hidden busy-spin burning an entire CPU core at idle.",
    published: "2026-12-27T12:40:00+05:30",
    updated: "2026-12-27T12:40:00+05:30",
    readingTime: "3 min read",
    projectSlug: "netwich",
    projectName: "Netwich",
    tags: ["macOS", "IOKit", "Swift", "TetherKit", "Performance", "Rust"],
    sections: [
      {
        heading: "I built Netwich and barely opened it",
        paragraphs: [
          "The app worked fine, yet I hardly ran it. Every time my cable slipped or I unlocked my phone, macOS dropped the tether and I had to open Terminal to rerun a script. So I just stayed on slow Wi-Fi.",
          "My first attempt at automating it polled USB in a loop. That lagged and chewed battery. Instead of writing another background daemon, I put zero-polling Android USB auto-tethering straight inside Netwich 0.2.0.",
        ],
      },
      {
        heading: "IOKit wakes up only when hardware changes",
        paragraphs: [
          "macOS already knows the moment a USB device attaches or detaches. AutoTetherManager registers IOServiceAddMatchingNotification callbacks for IOUSBHostDevice on a background dispatch queue, with zero timers and zero subprocesses while the phone is unplugged.",
          "When an Android phone attaches or flips into USB tethering mode, Netwich runs one debounced tetherkit-cli --list check. If an RNDIS device is there, it starts the driver through passwordless sudo, polls C if_nametoindex for feth0, requests DHCP via ipconfig, and adds a Darwin -ifscope feth0 default route so IP_BOUND_IF works alongside Wi-Fi. When the cable comes out, it tears the driver down cleanly.",
        ],
      },
      {
        heading: "The real CPU hog wasn't my script",
        paragraphs: [
          "On the very first live plug-in with my Samsung phone (04e8:6864), both links lit up right away. Then I opened top and saw tetherkit-cli pinned at 82% to 97.5% CPU with zero packets moving.",
          "Reading XiaoMiku01/TetherKit's src/core/bridge.cc explained why. When the receive queue is empty, RunReceiveInjector spins briefly and then calls std::this_thread::yield(). On Darwin, yield returns immediately when no other runnable thread is waiting, so the thread spins at 100% of a core forever. Swapping that loop to progressive backoff (short yield for bursts, then 100us, 500us, and 2ms sleeps when idle) dropped idle CPU from 97.5% to 0.4% to 0.5%.",
          "Profiling Netwich itself found two more easy wins. Dropping the Metal ambient backdrop from 30 fps to 10 fps (and pausing it while idle), skipping redundant @Observable chart updates when speed is flat zero, and shipping a Release build instead of Debug cut memory from 121 MB down to 54 MB and window-open idle CPU from 6.8% to 11% down to 0.6% to 1.4%.",
        ],
      },
      {
        heading: "Measured speed and honest caveats",
        paragraphs: [
          "With Wi-Fi (en0) and the tethered Samsung phone (feth0) both live, direct downloads hit 1.32 MB/s on en0 and 3.82 MB/s on feth0. Four parallel 2 MB streams through Netwich's local SOCKS5 proxy at 127.0.0.1:1080 finished 8 MB in 0.85s, or 9.41 MB/s combined.",
          "A couple caveats are worth stating plainly. First, stock tetherkit-cli 0.1.5 still ships the busy-spin upstream, so you need the backoff patch if battery matters. Second, repeatedly killing the driver mid-session can briefly leave a Samsung phone ignoring DHCP until you toggle USB tethering once. On Windows, RNDIS works natively and netwich-core now refreshes adapters automatically instead of checking only at launch.",
        ],
      },
    ],
    faqs: [
      {
        q: "Does Netwich automatically tether an Android phone on macOS?",
        a: "Yes. With TetherKit installed and a one-time passwordless sudoers rule configured from Connections > USB Tethering, Netwich watches IOKit USB attach events with zero idle polling and connects feth0 automatically.",
      },
      {
        q: "Why did TetherKit use almost 100% CPU at idle on my Mac?",
        a: "TetherKit 0.1.5 calls std::this_thread::yield() inside RunReceiveInjector when the RX queue is empty. On macOS, yield returns right away when no other thread competes for the core, turning it into a busy-spin. Adaptive sleep backoff drops idle CPU to roughly 0.4% to 0.5%.",
      },
      {
        q: "Do I still need the Netwich browser extension?",
        a: "System-wide routing and pasted download links work without it. Install the extension if you want Chromium or Firefox downloads captured automatically; Netwich detects installed browsers and guides you through the one manual Load unpacked confirmation browsers require.",
      },
    ],
    images: [
      {
        src: "/shots/netwich-tethering.jpg",
        width: 1440,
        height: 976,
        alt: "Netwich USB Tethering view showing Android USB Auto-Tether watching via kernel IOKit events.",
        caption: "IOKit USB Auto-Tether watcher with zero timers and zero polling while unplugged.",
      },
      {
        src: "/shots/netwich-1440.jpg",
        width: 1440,
        height: 976,
        alt: "Netwich 0.2.2 overview window showing live throughput telemetry and Wi-Fi adapter status.",
        caption: "Netwich 0.2.2 Release window running at ~56 MB RAM and ~0.2% idle CPU (TetherKit at ~0.6%).",
      },
    ],
    takeaway:
      "I thought my shell script was the reason tethering felt sluggish. Running top for six seconds showed the real culprit was a single yield() call burning an entire core while nothing moved.",
  },
  {
    slug: "orvess-pat-degraded-visibility-tracking",
    title: "Why two optical trackers made the same mistake in simulated fog",
    seoTitle: "A shared-state bug in ORVESS-PAT",
    summary:
      "Two trackers looked equally good in the same simulation. Tracing which observations each one received revealed a flaw in the comparison.",
    published: "2026-12-11T16:15:00+05:30",
    updated: "2026-12-14T11:10:05+05:30",
    readingTime: "2 min read",
    projectSlug: "orvess-pat",
    projectName: "ORVESS-PAT",
    tags: ["Python", "PySide6", "Kalman Filter", "Simulation", "Optics"],
    sections: [
      {
        heading: "The comparison looked too close",
        paragraphs: [
          "ORVESS-PAT is a Python workbench for testing optical communication ideas in simulation. Two trackers see the same synthetic scene, and the dashboard plots how well each follows a faint beacon as the image gets noisier.",
          "One tracker assumed a fixed level of measurement noise. The other adjusted its estimate as visibility changed. Even when the simulated fog grew thick, their results stayed surprisingly close.",
        ],
      },
      {
        heading: "A shared object was influencing both results",
        paragraphs: [
          "Both trackers read from the same Perceptor object. That object remembered where to look in the next frame. When one tracker kept the beacon in view, its search window could also help the other tracker.",
          "I gave each tracker its own observation history. They still see the same scene, but each now has to decide where to look using only its own previous observations. The comparison finally showed where their behavior differed.",
        ],
      },
      {
        heading: "A second bug appeared when the beacon disappeared",
        paragraphs: [
          "During a long dropout, the simulated camera could drift beyond the edge of the scene. I added travel limits and slowed its motion while the beacon was out of view. That kept the comparison inside the simulated environment.",
        ],
      },
    ],
    faqs: [
      {
        q: "Why compare both trackers on the same scene?",
        a: "A different noise pattern in each run could explain a difference in the results. A shared scene lets each tracker face the same sequence of frames.",
      },
      {
        q: "Has this been tested on physical equipment?",
        a: "No. The workbench uses simulated images, motion and fog. Hardware testing remains open.",
      },
    ],
    takeaway:
      "Two algorithms can share a test scene and still need separate memory. In this case, one shared search window was enough to distort the comparison.",
  },
];

export const notes = entries.sort((a, b) => Date.parse(b.published) - Date.parse(a.published));

export function getNote(slug: string): EngineeringNote | undefined {
  return notes.find((n) => n.slug === slug);
}
