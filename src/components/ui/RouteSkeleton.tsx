type Variant = "default" | "projects" | "detail" | "notes" | "resume" | "lounge";

interface RouteSkeletonProps {
  variant?: Variant;
  label?: string;
}

/**
 * Shared route-segment skeleton matching the portfolio's cyber-terminal design
 * tokens, displayed by Next.js Suspense boundaries when chunks load slowly.
 */
export default function RouteSkeleton({
  variant = "default",
  label = "Loading view...",
}: RouteSkeletonProps) {
  return (
    <div className="pk-skeleton-page" role="status" aria-label={label}>
      <div className="page-head">
        <div className="shell">
          <div className="pk-skel pk-skel--crumb" aria-hidden="true" />
          <div className="pk-skel pk-skel--tag" style={{ marginTop: "1rem" }} aria-hidden="true" />
          <div className="pk-skel pk-skel--title" style={{ marginTop: "0.75rem" }} aria-hidden="true" />
          <div className="pk-skel pk-skel--line" style={{ marginTop: "1rem", maxWidth: "42ch" }} aria-hidden="true" />
          <div className="pk-skel pk-skel--line" style={{ marginTop: "0.45rem", maxWidth: "30ch" }} aria-hidden="true" />
        </div>
      </div>

      <section className="section">
        <div className="shell">
          <div className="pk-skeleton-status">
            <span className="pk-boot__dot" aria-hidden="true" />
            <span>{label}</span>
          </div>

          {variant === "projects" && (
            <div className="work" style={{ marginTop: "1.5rem" }}>
              {[0, 1, 2].map((i) => (
                <div key={i} className="card pk-skel-card">
                  <div className="pk-skel pk-skel--media" aria-hidden="true" />
                  <div className="pk-skel pk-skel--heading" style={{ marginTop: "1rem" }} aria-hidden="true" />
                  <div className="pk-skel pk-skel--line" style={{ marginTop: "0.65rem" }} aria-hidden="true" />
                  <div className="pk-skel pk-skel--line" style={{ marginTop: "0.45rem", width: "68%" }} aria-hidden="true" />
                </div>
              ))}
            </div>
          )}

          {variant === "detail" && (
            <div style={{ marginTop: "1.5rem" }}>
              <div className="pk-skel pk-skel--hero-media" aria-hidden="true" />
              <div className="pk-skel pk-skel--line" style={{ marginTop: "1.5rem", maxWidth: "60ch" }} aria-hidden="true" />
              <div className="pk-skel pk-skel--line" style={{ marginTop: "0.55rem", maxWidth: "54ch" }} aria-hidden="true" />
              <div className="pk-skel pk-skel--line" style={{ marginTop: "0.55rem", maxWidth: "40ch" }} aria-hidden="true" />
            </div>
          )}

          {variant === "notes" && (
            <div className="notes-grid" style={{ marginTop: "1.5rem" }}>
              {[0, 1].map((i) => (
                <div key={i} className="card pk-skel-card">
                  <div className="pk-skel pk-skel--tag" aria-hidden="true" />
                  <div className="pk-skel pk-skel--heading" style={{ marginTop: "0.9rem" }} aria-hidden="true" />
                  <div className="pk-skel pk-skel--line" style={{ marginTop: "0.65rem" }} aria-hidden="true" />
                  <div className="pk-skel pk-skel--line" style={{ marginTop: "0.45rem", width: "74%" }} aria-hidden="true" />
                </div>
              ))}
            </div>
          )}

          {variant === "resume" && (
            <div style={{ marginTop: "1.5rem", display: "grid", gap: "1.25rem" }}>
              {[0, 1, 2].map((i) => (
                <div key={i} className="card pk-skel-card">
                  <div className="pk-skel pk-skel--tag" aria-hidden="true" />
                  <div className="pk-skel pk-skel--line" style={{ marginTop: "0.8rem", maxWidth: "52ch" }} aria-hidden="true" />
                  <div className="pk-skel pk-skel--line" style={{ marginTop: "0.45rem", maxWidth: "36ch" }} aria-hidden="true" />
                </div>
              ))}
            </div>
          )}

          {variant === "lounge" && (
            <div style={{ marginTop: "1.5rem", display: "grid", gap: "2rem" }}>
              <div className="wall-masonry-gallery">
                {[0, 1, 2].map((col) => (
                  <div key={col} className="wall-masonry-col">
                    <div className="card pk-skel-card" style={{ minHeight: "180px" }} aria-hidden="true" />
                  </div>
                ))}
              </div>
              <div className="crt-cabinet crt-boot-screen" style={{ minHeight: "420px" }} aria-hidden="true">
                <div className="crt-boot-screen__inner">
                  <div className="crt-boot-screen__header">
                    <span className="pk-boot__dot" />
                    <span>CRT-94 // STANDBY</span>
                  </div>
                  <p className="crt-boot-screen__title">Waiting for workstation chunk...</p>
                </div>
              </div>
            </div>
          )}

          {variant === "default" && (
            <div style={{ marginTop: "1.5rem", display: "grid", gap: "1rem" }}>
              <div className="card pk-skel-card">
                <div className="pk-skel pk-skel--heading" aria-hidden="true" />
                <div className="pk-skel pk-skel--line" style={{ marginTop: "0.75rem" }} aria-hidden="true" />
                <div className="pk-skel pk-skel--line" style={{ marginTop: "0.45rem", width: "72%" }} aria-hidden="true" />
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
