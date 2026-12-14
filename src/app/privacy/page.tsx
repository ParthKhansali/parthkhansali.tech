import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata, pageNode } from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
import { siteConfig } from "@/data/site";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description:
    "Privacy Policy for parthkhansali.tech: Study Studio cloud sync, local media storage, leaderboard visibility, analytics, The Wall, and self-service data deletion.",
  path: "/privacy",
});

export default function PrivacyPage() {
  const jsonLd = pageNode({
    path: "/privacy",
    name: "Privacy Policy",
    description: "Privacy Policy for parthkhansali.tech",
    type: "WebPage",
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <div
        className="shell shell--narrow"
        style={{ paddingTop: "clamp(3rem, 6vw, 5rem)", paddingBottom: "5rem" }}
      >
        <div className="crumbs">
          <Link href="/">Home</Link>
          <span className="crumbs__sep">/</span>
          <span>Legal</span>
          <span className="crumbs__sep">/</span>
          <span>Privacy Policy</span>
        </div>

        <header style={{ marginBottom: "2.5rem", marginTop: "1.25rem" }}>
          <p className="eyebrow">Legal</p>
          <h1
            className="display display--hero"
            style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}
          >
            Privacy Policy
          </h1>
          <p className="lead" style={{ marginTop: "0.5rem", color: "var(--ink-2)" }}>
            Last updated: December 2026
          </p>
        </header>

        <article
          className="prose-block"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "2rem",
            lineHeight: "1.7",
            color: "var(--ink-2)",
          }}
        >
          <section>
            <p style={{ fontSize: "1.1rem", color: "var(--ink)" }}>
              Your privacy matters. This policy explains what data parthkhansali.tech collects across the main portfolio, The Wall, and Study Studio, where it lives, and how you can remove it.
            </p>
          </section>

          <section>
            <h2
              style={{
                fontSize: "1.4rem",
                fontWeight: 700,
                marginBottom: "0.75rem",
                color: "var(--ink)",
              }}
            >
              What We Collect &amp; Store
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
              <p>
                Interface sounds are off by default. If you use the speaker button, this browser stores your choice locally.
                The browser generates short clicks without recording audio. Copy email writes my public email address to
                your clipboard only when you press Copy.
              </p>
              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--accent)" }}>
                  1. Google Authentication (Firebase Auth)
                </h3>
                <p>
                  When you sign in to Study Studio or The Wall, Firebase Auth provides your Google UID, display name, email address, and Google profile photo URL. Your email is used strictly by Auth and server-side security checks and is never written to public collections like the leaderboard or visitor wall. We never access your Google Drive, contacts, or other account data.
                </p>
              </div>

              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--accent)" }}>
                  2. Study Studio Cloud Synchronization (Notes, Tasks &amp; Study History)
                </h3>
                <p>
                  Using Study Studio without signing in keeps all preferences, notes, task checklists, quotes, timer settings, and session history strictly inside your browser&apos;s local storage. When you sign in with Google, your private workspace snapshot (including your Notes widget text, task items and subtasks, active recall notes, Zeigarnik hooks, and completed session logs or daily archive summaries) syncs to your owner-only Firestore document (<code>{"studio_profiles/{uid}"}</code>) so you can resume across devices. Other visitors cannot read or list your profile, tasks, or private notes.
                </p>
              </div>

              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--accent)" }}>
                  3. Leaderboard, Session Ledger &amp; Community Metrics
                </h3>
                <p>
                  Public leaderboard sharing (<code>{"studio_leaderboard/{uid}"}</code>) is <strong>opt-in and off by default</strong>. If you turn it on (or manually click to post a finished session), completed focus blocks write an idempotent verification record (<code>{"studio_sessions/{uid}_{sessionId}"}</code>), update sharded community counters (<code>studio_metrics</code>), and publish only your Google display name, Google-hosted avatar URL (if any), self-reported minutes, subject label, timer mode, streak count, and session count. Leaderboard rankings are visible only to signed-in users and represent self-reported timer activity, not proctored proof of study. Turning sharing off deletes your public leaderboard entry from Firestore immediately. Account creation also writes a single UID registration marker (<code>{"studio_registrations/{uid}"}</code>) so unique learner counts are never inflated on repeat logins.
                </p>
              </div>

              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--accent)" }}>
                  4. Local Media &amp; Font Storage (IndexedDB)
                </h3>
                <p>
                  Custom wallpapers, video loops, companion GIFs, ambient audio tracks, and custom font files (<code>.woff2</code>, <code>.ttf</code>, <code>.otf</code>) uploaded inside Study Studio are stored locally inside your browser&apos;s IndexedDB vault (<code>study-studio-vault-v1</code>) and object URLs. These binary files are never uploaded to Firebase or any remote server.
                </p>
              </div>

              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--accent)" }}>
                  5. The Wall (`/lounge/`)
                </h3>
                <p>
                  If you sign in and pin a note or whiteboard sketch on The Wall, your message text (up to 280 chars), optional PNG/WebP canvas sketch (up to 65 KB), Google display name, sanitized Google avatar URL, browser client ID, and timestamp are stored publicly in <code>lounge_messages</code>. A separate UID-scoped rate-limit document (<code>{"lounge_rate_limits/{uid}"}</code>) enforces a 20-second cooldown between posts.
                </p>
              </div>

              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--accent)" }}>
                  6. Analytics &amp; Hosting Telemetry
                </h3>
                <p>
                  When Firebase Analytics (`G-FSBSB33V30`) is active in your browser, coarse product usage events (such as `studio_visit`, `studio_signin`, and `studio_session_complete` with timer mode and duration in minutes) may be logged by Google Analytics alongside Vercel static hosting access logs. Content blockers cleanly prevent Analytics initialization without affecting Study Studio.
                </p>
              </div>

              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--accent)" }}>
                  7. Contact &amp; Direct Donations
                </h3>
                <p>
                  Emails sent directly to {siteConfig.email} are used solely to reply to your inquiry. Optional UPI donations scan or open your local UPI app directly with zero payment data processed by this site.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2
              style={{
                fontSize: "1.4rem",
                fontWeight: 700,
                marginBottom: "0.75rem",
                color: "var(--ink)",
              }}
            >
              Third-Party Services
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--accent)" }}>
                  Firebase (Google Cloud)
                </h3>
                <p>
                  Provides Google OAuth authentication, Cloud Firestore storage, optional Firebase App Check bot verification, and coarse usage analytics.
                </p>
              </div>
              <div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--accent)" }}>
                  Vercel &amp; Embedded YouTube
                </h3>
                <p>
                  Vercel serves the static export and enforces security headers. Optional YouTube study ambiance scenes and click-to-load walkthrough videos use privacy-enhanced `youtube-nocookie.com` embeds only when selected or clicked.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2
              style={{
                fontSize: "1.4rem",
                fontWeight: 700,
                marginBottom: "0.75rem",
                color: "var(--ink)",
              }}
            >
              Self-Service Data Deletion &amp; Your Rights
            </h2>
            <p style={{ marginBottom: "0.75rem" }}>
              You control your data at every step:
            </p>
            <ul
              style={{
                paddingLeft: "1.25rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.5rem",
              }}
            >
              <li>
                <strong>Self-service Studio deletion:</strong> Open <em>Account Sync &amp; Focus Leaderboard</em> inside Study Studio and click <strong>Delete Account &amp; Cloud Data</strong> to delete your private profile (`studio_profiles`), session ledger (`studio_sessions`), public ranking (`studio_leaderboard`), browser per-UID local cache, and (when freshly authenticated) your Firebase Auth account.
              </li>
              <li>
                <strong>Local browser data:</strong> Use your browser&apos;s site data settings or clear Study Studio IndexedDB storage anytime to delete local media and guest workspaces.
              </li>
              <li>
                <strong>Public Wall posts or manual requests:</strong> Public Wall notes (`lounge_messages`) are immutable from the client to preserve wall integrity; email{" "}
                <a
                  href={`mailto:${siteConfig.email}`}
                  style={{ color: "var(--accent)", textDecoration: "underline" }}
                >
                  {siteConfig.email}
                </a>{" "}
                to remove any Wall contribution, export stored records, or delete legacy account data.
              </li>
            </ul>
          </section>

          <footer
            style={{
              marginTop: "2rem",
              paddingTop: "1.5rem",
              borderTop: "1px solid var(--line)",
              display: "flex",
              gap: "1.5rem",
              fontSize: "0.95rem",
            }}
          >
            <Link href="/" style={{ color: "var(--accent)" }}>
              &lt;- Back to Home
            </Link>
            <Link href="/pomodoro/" style={{ color: "var(--fg-dim)" }}>
              Open Study Studio
            </Link>
            <Link href="/terms/" style={{ color: "var(--fg-dim)" }}>
              Terms of Use -&gt;
            </Link>
          </footer>
        </article>
      </div>
    </>
  );
}
