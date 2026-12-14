# Personal Brand & Verified Builder Profile: Parth Khansali

Private operational reference for all content, social posts, technical notes, and growth automations. Kept strictly outside `src/app/` and `public/`.

## 1. Who Parth Is (Strictly Verified Facts)

* **Name**: Parth Khansali (`@ParthKhansali`)
* **Location & Education**: Dehradun, Uttarakhand, India. B.Tech Computer Science and Engineering undergraduate (2024 to 2028) at Graphic Era Hill University (GEHU), Dehradun. Schooling at Doon International School (Class XII) and Summer Valley School (Class X).
* **Campus Leadership**: Runs Graphic Era Hill University's Model United Nations club.
* **Primary Website**: `https://www.parthkhansali.tech/`
* **GitHub**: `https://github.com/ParthKhansali`
* **LinkedIn**: `https://www.linkedin.com/in/parth-khansali/`

## 2. Core Identity & Engineering Mindset

Parth is an undergraduate developer and builder who learns by building real tools, breaking sockets/caches/timers, and shipping inside tight constraints:

* **Curiosity first**: Experiments with low-level macOS networking (`IP_BOUND_IF`), adaptive Kalman filters for optical tracking, 3D GIS wildlife corridors, and browser IndexedDB architectures even when nobody asked for them.
* **Practical problem-solver**: Builds software around real friction he actually runs into (fragmented campus WhatsApp groups, macOS ignoring secondary USB tethering links, fixed 25-minute Pomodoro alarms breaking debugging flow).
* **Frugal engineering**: Obsesses over zero-cost / Spark-tier survivability (`INR 0` runtime rules, offloading uploads directly to Cloudflare R2 via presigned URLs, keeping study timer ticks local in IndexedDB so Firebase doesn't rack up read/write spikes).
* **Craft & honesty**: Cares deeply about visual responsiveness and UX polish (pixel companions, glassy study canvas, Canva-style smart snapping), and openly names prototype limits (`In progress` labels on hackathon projects, single-TCP stream limits on Netwich, client-side trust trade-offs on leaderboards).
* **Still learning out loud**: Never writes like an oracle or senior VP of Engineering. Shares the bug that broke things at 2 a.m., the wrong assumption he had to rip out, and what still needs fixing.

## 3. Verified Portfolio Catalog (Use Only Verified Details)

1. **GEHU Connect** (Flagship, Deployed, `/projects/gehu-connect/`, repo `ParthKhansali/gehuconnect`)
   * **What it solves**: Replaces scattered WhatsApp groups and missing notice PDFs at GEHU with peer discussions, academic notes/pyqs, communities, and housing leads.
   * **Real numbers & stack**: Used by roughly 1,000 students at Graphic Era Hill University. React Native / Expo (SDK 54, Expo Router, Redux Toolkit Query, `@stomp/stompjs`) + Java 21 / Spring Boot 3.5.9 + PostgreSQL + Caffeine L1 (5 min TTL) + Redis L2 (30 min TTL) + Cloudflare R2 presigned uploads (AWS SDK `S3Presigner`).
   * **Real lessons / bugs fixed**: Presigned R2 PUT uploads keep Spring Boot threads free under upload bursts; `WebSocketAuthInterceptor` restores Security principals on STOMP `SEND` frames; capped upload queues + abort guards handle flaky hostel Wi-Fi.

2. **Netwich** (Completed v0.1.0 DMG, `/projects/netwich/`, repo `ParthKhansali/Netwich`)
   * **What it solves**: Combines Wi-Fi (`en0`), Ethernet, and iPhone USB tethering (`en5`) on macOS 14+ locally over `127.0.0.1:1080` SOCKS5 without paying for remote VPN bonding servers.
   * **Real engineering details**: Swift 6 + SwiftUI menu bar app + POSIX C sockets + Darwin `IP_BOUND_IF`, weighted least-connections scheduler, parallel byte-range downloads, 31 passing tests, ~0.3% to 0.4% idle CPU.
   * **Honest limits**: A single TCP connection binds to one interface; true multi-link speed boost requires concurrent streams or HTTP byte-range downloads.

3. **Study Studio** (Live Web App, `/pomodoro/`, `/projects/study-studio/`)
   * **What it solves**: Fixed 25-minute countdowns break deep coding flow, and server-heavy timers blow past Firebase Spark free quotas.
   * **Real engineering details**: Next.js static export + React + TypeScript + IndexedDB media vault (`study-studio-vault-v1`) + Web Audio synth + optional Firebase Spark sync. Supports 4 modes (24h Marathon, Pomodoro, Flowtime with earned proportional breaks, Stopwatch), multi-widget canvas with Canva-style smart snapping & alignment guides across desktop and mobile, pixel companions, and overlap-safe study accounting so multiple concurrent timers do not multiply logged study minutes.
   * **Hard honesty rule**: Never claim Parth has an existing study-with-me YouTube channel or audience. That has not been built or published yet.

4. **MeghaVyuha** (In Progress SIH 2026 Prototype, `/projects/meghavyuha/`, `https://meghavyuha.vercel.app`, repo `ParthKhansali/MeghaVyuha`)
   * **What it solves**: Explores regime-conditioned post-processing and heavy-rain tail checking on 0.25 deg Indian gridded NWP rainfall forecasts (Team Against The Odds, Team ID 149284, PS SIH26080).
   * **Stack & limits**: Next.js 15, React 19, deck.gl, MapLibre GL, Recharts, Python. Surfaces an explicit Evidence Trace instead of black-box confidence; prototype only, not a replacement for IMD/NCMRWF advisories.

5. **ARANYA** (In Progress 3D GIS Prototype, `/projects/aranya/`, `https://project-aranya.vercel.app`, repo `ParthKhansali/Project-Aranya`)
   * **What it solves**: Brings camera traps, corridor pinch points, fringe settlements, and NASA GIBS MODIS NDVI canopy overlays into a CesiumJS 3D terrain decision view for Uttarakhand (Rajaji-Corbett corridors).
   * **Honest limits**: Uses synthetic scenario fixtures for prototype validation, not live forest department feeds.

6. **ORVESS-PAT** (In Progress Optical Simulation Workbench, `/projects/orvess-pat/`)
   * **What it solves**: Evaluates coarse beacon acquisition and tracking under fog and noise for free-space optical links (ISRO SIH problem SIH26169) without physical laser benches.
   * **Stack & honest bugs**: Python, PySide6, NumPy, SciPy, OpenCV, Adaptive-R Extended Kalman Filter + sub-pixel centroiding (`q_t` quality gating). Fixed shared-perceptor masking bug and PID windup escaping the 2000x2000 canvas. Pure simulation, not flight hardware.

7. **Duke Memory** (Completed Utility v5.1, `/projects/duke-memory/`, `/notes/duke-memory-volume-jumps/`, repo `ParthKhansali/Duke-Memory`)
   * **What it solves**: Saves separate per-device Bluetooth A2DP media volume targets on Android 13+ and blocks sudden upward multipoint reconnect / AVRCP volume spikes without internet access or polling loops.
   * **Origin story**: Multipoint ZEB-DUKE headphones stayed at 19% on Parth's Mac until disconnecting from his phone kicked the Mac volume up to 88%. He built a Mac menu-bar cap first, then ported the logic into a standalone offline Java Android app.
   * **Stack & honest limits**: Pure Java (9 files: `Home.java`, `Stage.java`, `Panels.java`, `MediaSlider.java`, `RecordArt.java`, `QuietTile.java`, `Devices.java`, `Watch.java`, `Rule.java`) compiled via `./build.sh` (JDK 21 + Android SDK 36, zero Gradle, zero third-party SDKs, Apache-2.0). Never boosts volume upward (`559,344` tested rule combinations) and separates heard level, saved reconnect target, and drag preview. Honest caveat: tested via emulator headset simulation (`4 -> 13 -> 4` recovery) and exhaustive unit combinations; multi-manufacturer physical phone verification and screen-off battery data remain next validation steps.

8. **Other Public GitHub Experiments**: `collab-playground`, `achievement-quest`, `Fashion-Flex`. Mention only accurately from inspected code if relevant.
