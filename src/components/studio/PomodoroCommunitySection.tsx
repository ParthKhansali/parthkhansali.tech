"use client";

import { useEffect, useState } from "react";
import { GPaySupportCard } from "@/components/ui/GPaySupportModal";
import {
  formatGoogleAuthError,
  loadUserSession,
  loginWithGoogle,
  logoutUser,
  type LoungeUser,
} from "@/lib/lounge";
import {
  fetchLeaderboardEntries,
  fetchStudioCommunityStats,
  getFocusLeagueBadge,
  getWeekResetCountdown,
  type LeaderboardEntry,
  type LeaderboardTimeframe,
  type StudioCommunityStats,
} from "@/lib/studio/cloudSync";

/**
 * Below-the-fold community stats, account-gated Leaderboard preview,
 * and GPay donation card rendered inside /pomodoro/ cleanly matching
 * the portfolio theme.
 */
export function PomodoroCommunitySection() {
  const [user, setUser] = useState<LoungeUser | null>(null);
  const [stats, setStats] = useState<StudioCommunityStats>({
    uniqueUsers: 0,
    totalSessions: 0,
    totalMinutes: 0,
  });
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [timeframe, setTimeframe] = useState<LeaderboardTimeframe>("weekly");
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      const saved = loadUserSession();
      if (saved && active) setUser(saved);
    });

    const onUserChanged = (e: Event) => {
      const detail = (e as CustomEvent<LoungeUser | null>).detail ?? null;
      setUser(detail);
    };
    window.addEventListener("pk_lounge_user_changed", onUserChanged);
    void fetchStudioCommunityStats(false).then((next) => {
      if (active) setStats(next);
    });
    return () => {
      active = false;
      window.removeEventListener("pk_lounge_user_changed", onUserChanged);
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void fetchLeaderboardEntries(false, 10, timeframe).then((rows) => {
      if (active) setLeaders(rows);
    });
    return () => {
      active = false;
    };
  }, [timeframe, user]);

  const handleLogin = async () => {
    setBusy(true);
    setAuthError(null);
    try {
      const u = await loginWithGoogle();
      if (u) setUser(u);
    } catch (err) {
      setAuthError(formatGoogleAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const visibleLeaders = user ? leaders : [];

  return (
    <div style={{ marginTop: "2.5rem", display: "grid", gap: "1.5rem" }}>
      <div className="card" style={{ padding: "clamp(1.2rem, 3vw, 1.75rem)" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
          }}
        >
          <div>
            <span className="eyebrow">02 / COMMUNITY BOARD</span>
            <h2 style={{ marginTop: "0.35rem", fontSize: "1.25rem" }}>
              Focus Leaderboard &amp; Live Usage
            </h2>
            <p className="body-copy" style={{ marginTop: "0.4rem", fontSize: "0.9rem" }}>
              {stats.uniqueUsers} registered learners · {stats.totalSessions} sessions logged ·{" "}
              {(stats.totalMinutes / 60).toFixed(1)}h self-reported focus.
            </p>
            <p className="card-meta" style={{ marginTop: "0.25rem", fontSize: "0.78rem" }}>
              Rankings are opt-in by default and reflect self-reported timer sessions (capped at 24h/day), not proctored proof of study.
            </p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", alignItems: "center" }}>
            {user ? (
              <>
                <span className="pill">Signed in as {user.displayName}</span>
                <button
                  type="button"
                  className="btn btn--small"
                  onClick={() => void logoutUser().then(() => setUser(null))}
                >
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleLogin()}
                className="btn btn--primary btn--small"
              >
                {busy ? "Signing in..." : "Sign in with Google to Unlock"}
              </button>
            )}
          </div>
        </div>

        {authError && (
          <p className="card-meta" style={{ marginTop: "0.75rem", color: "#fb7185" }}>
            {authError}
          </p>
        )}

        {user ? (
          <>
            <div
              style={{
                marginTop: "1rem",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.6rem",
              }}
            >
              <div style={{ display: "flex", gap: "0.4rem" }} role="tablist" aria-label="Board timeframe">
                <button
                  type="button"
                  role="tab"
                  aria-selected={timeframe === "weekly"}
                  onClick={() => setTimeframe("weekly")}
                  className={`support-food-preset ${timeframe === "weekly" ? "is-active" : ""}`}
                >
                  This Week
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={timeframe === "all-time"}
                  onClick={() => setTimeframe("all-time")}
                  className={`support-food-preset ${timeframe === "all-time" ? "is-active" : ""}`}
                >
                  All Time
                </button>
              </div>
              <span className="card-meta">
                {timeframe === "weekly" ? getWeekResetCountdown() : "All-time totals"}
              </span>
            </div>

            {visibleLeaders.length > 0 ? (
              <div style={{ marginTop: "0.9rem", display: "grid", gap: "0.55rem" }}>
                {visibleLeaders.map((row, index) => {
                  const mins = timeframe === "weekly" ? row.weeklyMinutes : row.totalMinutes;
                  const league = getFocusLeagueBadge(row.weeklyMinutes);
                  return (
                    <div
                      key={row.uid}
                      className="trail-row"
                      style={{ cursor: "default", padding: "0.75rem 1rem" }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", minWidth: 0 }}>
                        <span className="measured" style={{ minWidth: "2ch", color: "var(--accent)", fontWeight: 700 }}>
                          #{index + 1}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <h3 style={{ fontSize: "0.95rem" }}>
                            {row.displayName}
                            {row.uid === user.uid ? " (You)" : ""} ·{" "}
                            <span style={{ fontSize: "0.76rem", color: "var(--accent)" }}>
                              {league.label}
                            </span>
                          </h3>
                          <p style={{ fontSize: "0.82rem" }}>
                            {row.lastSubject} · {row.lastMode} ({row.lastSessionMinutes}m)
                            {row.streakDays > 0 ? ` · ${row.streakDays}d streak` : ""}
                          </p>
                        </div>
                      </div>
                      <span className="measured" style={{ fontWeight: 700 }}>
                        {Math.floor(mins / 60)}h {mins % 60}m
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="body-copy" style={{ marginTop: "1rem", fontSize: "0.9rem" }}>
                No sessions posted for {timeframe === "weekly" ? "this week" : "the board"} yet. Finish a block inside the studio above to claim #1.
              </p>
            )}
          </>
        ) : (
          <p className="card-meta" style={{ marginTop: "0.9rem" }}>
            Sign in with Google to unlock rankings, sync your studio workspace across devices, and post completed focus sessions.
          </p>
        )}
      </div>

      <GPaySupportCard variant="portfolio" />
    </div>
  );
}
