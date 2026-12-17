"use client";

/**
 * Shared SVG filter primitives for hand-drawn ink wobble and organic paper contours.
 * Rendered once inside the studio root so stroke filters stay lightweight and reusable.
 */
export function PaperCraftDefs() {
  return (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none absolute h-0 w-0 overflow-hidden"
    >
      <defs>
        <filter id="pk-paper-ink" x="-6%" y="-6%" width="112%" height="112%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.032"
            numOctaves="2"
            seed="7"
            result="paperNoise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="paperNoise"
            scale="1.45"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <filter id="wc-sketch-ink" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.045"
            numOctaves="3"
            seed="11"
            result="sketchGrain"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="sketchGrain"
            scale="1.35"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
