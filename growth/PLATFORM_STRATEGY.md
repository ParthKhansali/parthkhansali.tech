# Platform Strategy & Visual Identity Rules

Do not copy-paste identical text across platforms. Adapt framing, depth, visuals, and tone to how real people read each surface.

## 1. Visual Identity Standard (Mandatory)

* Always attach **real project screenshots, diagrams, or code blocks** instead of stock art or text-only promos.
* Verified local assets:
  * **Study Studio**: fresh high-res workspace shots (`verify_canvas_multi_timer_1920.png`, `verify_canvas_arrange_guides.png`, `verify_canvas_mobile_390.png`, `public/shots/study-studio-1440.jpg`)
  * **Netwich**: `public/shots/netwich-1440.jpg` (menu bar & live connection breakdown)
  * **Duke Memory**: `public/shots/duke-memory.png` (`1200x630` wide lilac vinyl card with pixel cat & angled dark phone showing `27% / 4 of 15 / Last correction 13 -> 4 of 15`), plus portrait screen captures (`public/shots/duke-connected.png`, `duke-disconnected.png`, `duke-devices.png`, `duke-settings.png` for inline article layouts ONLY; never lead landscape social/directory cards with portrait shots)
  * **MeghaVyuha**: `public/shots/meghavyuha-1600.jpg` (Dehradun forecast layers & evidence trace)
  * **ARANYA**: `public/shots/aranya-1440.jpg` (Rajaji-Corbett CesiumJS terrain view)
* Never attach leftover website link-preview cards as duplicate article images when a real product screenshot can be uploaded instead.
* Always visually inspect uploaded media previews (`read_file` on capture) before publishing or saving. Never put a tall portrait mobile screenshot first in a landscape gallery or preview slot (`Product Hunt`, `LinkedIn`, `Medium` cover) where it distorts or crops awkwardly; keep lead frames wide landscape (`16:9` / `16:10`).

## 2. Platform Playbooks

### Portfolio Website (`parthkhansali.tech`)
* **Role**: Source of truth, permanent canonical URLs, AEO/GEO clarity, clean JSON-LD schema.
* **Voice**: Clear, structured, builder-first technical prose with exact case study details (`Problem`, `Architecture`, `What broke`, `Honest limits`).

### DEV.to (`dev.to/parth_khansali`)
* **Role**: Developer-to-developer implementation notes, macOS/network/cache/frontend debugging stories.
* **Structure**: Start with the weird problem or curiosity hook, include real code/config/commands, cover cover + inline screenshot cleanly, end with honest limits + canonical link (`https://www.parthkhansali.tech/...`).

### Hashnode (`parthkhansali.hashnode.dev`)
* **Role**: Full-stack and architecture engineering essays tailored for CS students and builders.
* **Structure**: Upload real cover image, switch to clean Markdown, include inline screenshot/table, tag 4 to 5 exact technical topics, set original Canonical URL under Discovery/Attribution settings before publishing.

### Medium (`medium.com/@parthkhansali`)
* **Role**: Narrative-first storytelling ("why this broke", "what actually worked in practice", practical takeaways for non-specialist technical readers).
* **Structure**: Use `Import a story` from `parthkhansali.tech` to lock `rel=canonical`, then **rewrite the dry `1. Direct answer` opening into a relatable story**, clean out duplicate link cards, insert crisp product screenshot at top, add 5 relevant Medium topics.

### LinkedIn (`linkedin.com/in/parth-khansali/`)
* **Role**: Builder logbook for peers, founders, and recruiters. Zero corporate fluff.
* **Structure**: Crisp hook -> 3 to 4 concrete technical observations / lessons -> 1 or 2 real product screenshots (`Photo` native carousel) -> clean links (`parthkhansali.tech/...`).

### Reddit (Human-compliant participation only)
* **Role**: Honest feedback & technical troubleshooting inside relevant subreddits (`r/macos`, `r/swift`, `r/opensource`, `r/droidappshowcase`, `r/fossdroid`, `r/androiddev`, `r/GetStudying`, `r/SideProject`).
* **Rules**: Always check subreddit rules live first (`r/macos` Promo Rule 7 = Saturdays UTC only; `r/swift` < 5% promo; `r/AndroidApps` & `r/headphones` ban self-promo; `r/androiddev` allows pure technical architecture discussions with zero app promo; `r/opensource` allows `Promotional` flair for OSI-licensed projects like Apache-2.0). Disclose ownership upfront ("I built this..."). Never auto-submit where banned.

### Open-Source Directories & Hacker News
* **Hacker News (`Show HN`)**: Lead with concrete engineering curiosity (e.g., building a zero-Gradle, zero-permission Android app in 9 pure Java files with a 559,344-case rule table) during US/EU overlap (`Tue/Wed 18:30-20:30 IST`) once signed in.
* **IzzyOnDroid / F-Droid & AlternativeTo**: Prioritize zero-tracking Apache-2.0 Android utilities like Duke Memory in open-source APK indexes and privacy alternative lists.

### X / Twitter (`x.com/KhansaliParth`)
* **Role**: Fast build-in-public observations, subtle bugs, before/after clips, short demo screenshots. Stay under `280` chars on standard accounts (`t.co` URL = 23 chars), attach crisp landscape product shots, zero hashtag spam.

### Product Hunt (`producthunt.com/@parth_khansali`)
* **Role**: Milestone product launches (`Study Studio`, `Netwich`). Schedule for `00:01 PT` (`13:31 IST`) when account eligibility allows, lead ONLY with wide landscape `16:9`/`16:10` screenshots, keep taglines <= 60 chars with zero hype, and write a candid Maker first comment.
