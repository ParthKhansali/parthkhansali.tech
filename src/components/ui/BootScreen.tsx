export default function BootScreen() {
  return (
    <>
      {/* Sleek top-edge route progress rail (fades in after 120ms only on slow transitions) */}
      <div
        id="pk-nav-progress"
        className="pk-nav-progress"
        aria-hidden="true"
      >
        <span className="pk-nav-progress__bar" />
      </div>

      {/* Adaptive system boot & slow-navigation overlay (hidden by default; zero crawler/fast-load impact) */}
      <div
        id="pk-boot"
        className="pk-boot"
        role="region"
        aria-label="Workspace loading status"
        aria-hidden="true"
        aria-live="polite"
      >
        <div className="pk-boot__backdrop" aria-hidden="true" />

        <div className="pk-boot__panel">
          <div className="pk-boot__header">
            <div className="pk-boot__brand">
              <span className="pk-boot__dot" aria-hidden="true" />
              <span>PK // NODE.DEHRADUN</span>
            </div>
            <span id="pk-boot-mode" className="pk-boot__coords">
              30.3165°N 78.0322°E
            </span>
          </div>

          <div className="pk-boot__core">
            <div className="pk-boot__emblem" aria-hidden="true">
              <svg
                className="pk-boot__scope"
                viewBox="0 0 88 88"
                width="68"
                height="68"
                fill="none"
              >
                <circle
                  cx="44"
                  cy="44"
                  r="38"
                  stroke="currentColor"
                  strokeOpacity="0.18"
                  strokeWidth="1.25"
                  strokeDasharray="4 4"
                />
                <circle
                  className="pk-boot__ring"
                  cx="44"
                  cy="44"
                  r="29"
                  stroke="var(--accent)"
                  strokeWidth="1.75"
                  strokeDasharray="58 126"
                  strokeLinecap="round"
                />
                <path
                  d="M23 44h10l4.5-9 6 18 5-12 3.5 3h13"
                  stroke="var(--secondary)"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="pk-boot__monogram">PK</span>
            </div>

            <div className="pk-boot__titles">
              <p id="pk-boot-title" className="pk-boot__title">
                Synchronizing workspace
              </p>
              <p id="pk-boot-target" className="pk-boot__target">
                parthkhansali.tech
              </p>
            </div>
          </div>

          <ul className="pk-boot__log" aria-label="Initialization sequence">
            <li id="pk-step-1" className="pk-boot__row is-done">
              <span className="pk-boot__idx">_01</span>
              <span className="pk-boot__key">STATIC SHELL</span>
              <span className="pk-boot__val" data-step-state>
                READY
              </span>
            </li>
            <li id="pk-step-2" className="pk-boot__row is-active">
              <span className="pk-boot__idx">_02</span>
              <span className="pk-boot__key">ASSETS &amp; STYLES</span>
              <span className="pk-boot__val" data-step-state>
                SYNCING
              </span>
            </li>
            <li id="pk-step-3" className="pk-boot__row">
              <span className="pk-boot__idx">_03</span>
              <span className="pk-boot__key">CLIENT RUNTIME</span>
              <span className="pk-boot__val" data-step-state>
                QUEUED
              </span>
            </li>
          </ul>

          <div className="pk-boot__meter-wrap">
            <div className="pk-boot__meter-stats" aria-live="off">
              <span id="pk-boot-pct" className="pk-boot__pct">
                18% loaded
              </span>
              <span id="pk-boot-left" className="pk-boot__left">
                82% left
              </span>
            </div>
            <progress
              id="pk-boot-progress"
              className="pk-boot__progress"
              max={100}
              value={18}
              aria-label="Page loading progress"
            />
          </div>

          <div className="pk-boot__footer">
            <span id="pk-boot-status" className="pk-boot__status" role="status">
              Preparing interface...
            </span>
            <button
              id="pk-boot-skip"
              type="button"
              className="pk-boot__skip"
            >
              Skip →
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
