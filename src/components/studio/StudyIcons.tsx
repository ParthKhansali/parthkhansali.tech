import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function IconBase({ children, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <polygon points="7 4 20 12 7 20 7 4" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" />
      <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

export function ResetIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </IconBase>
  );
}

export function EyeOffIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M9.9 4.2A10.9 10.9 0 0 1 12 4c5 0 9.3 3.1 11 8a11.7 11.7 0 0 1-2.5 4.2" />
      <path d="M6.6 6.6A11.8 11.8 0 0 0 1 12c1.7 4.9 6 8 11 8 1.9 0 3.7-.5 5.3-1.3" />
      <path d="m2 2 20 20" />
    </IconBase>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" />
      <circle cx="12" cy="12" r="3" />
    </IconBase>
  );
}

export function FullscreenEnterIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M8 3H5a2 2 0 0 0-2 2v3" />
      <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
      <path d="M3 16v3a2 2 0 0 0 2 2h3" />
      <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
    </IconBase>
  );
}

export function FullscreenExitIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M8 3v3a2 2 0 0 1-2 2H3" />
      <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
      <path d="M3 16h3a2 2 0 0 1 2 2v3" />
      <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
    </IconBase>
  );
}

export function SlidersIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <line x1="4" y1="21" x2="4" y2="14" />
      <line x1="4" y1="10" x2="4" y2="3" />
      <line x1="12" y1="21" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12" y2="3" />
      <line x1="20" y1="21" x2="20" y2="16" />
      <line x1="20" y1="12" x2="20" y2="3" />
      <line x1="1" y1="14" x2="7" y2="14" />
      <line x1="9" y1="8" x2="15" y2="8" />
      <line x1="17" y1="16" x2="23" y2="16" />
    </IconBase>
  );
}

export function SparklesIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 3l1.9 4.7L18.5 9.5l-4.6 1.8L12 16l-1.9-4.7L5.5 9.5l4.6-1.8L12 3z" />
      <path d="M19 16l.8 2 .2.1 2 .8-2 .8-.9 2-.8-2-2-.8 2-.8.7-2z" />
    </IconBase>
  );
}

export function KeyboardIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="2" y="5" width="20" height="14" rx="2.5" />
      <line x1="6" y1="10" x2="6.01" y2="10" />
      <line x1="10" y1="10" x2="10.01" y2="10" />
      <line x1="14" y1="10" x2="14.01" y2="10" />
      <line x1="18" y1="10" x2="18.01" y2="10" />
      <line x1="7" y1="14.5" x2="17" y2="14.5" />
    </IconBase>
  );
}

export function PipIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="2" y="4" width="20" height="16" rx="2.5" />
      <rect x="11" y="11" width="8" height="6" rx="1.2" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

export function VolumeIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19 5.5a9.5 9.5 0 0 1 0 13" />
    </IconBase>
  );
}

export function VolumeLowIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
    </IconBase>
  );
}

export function MuteIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="22" y1="9" x2="16" y2="15" />
      <line x1="16" y1="9" x2="22" y2="15" />
    </IconBase>
  );
}

export function LayoutGridIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </IconBase>
  );
}

export function ArrangeIcon({
  active = false,
  ...rest
}: IconProps & { active?: boolean }) {
  if (active) {
    return (
      <IconBase {...rest}>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <polyline points="8.5 12.5 11 15 16 9.5" />
      </IconBase>
    );
  }
  return (
    <IconBase {...rest}>
      <polyline points="5 9 2 12 5 15" />
      <polyline points="9 5 12 2 15 5" />
      <polyline points="15 19 12 22 9 19" />
      <polyline points="19 9 22 12 19 15" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <line x1="12" y1="2" x2="12" y2="22" />
    </IconBase>
  );
}

export function CursorIcon({
  active = false,
  ...rest
}: IconProps & { active?: boolean }) {
  return (
    <IconBase {...rest}>
      <path
        d="M5 4l13 6.5-5.5 2-2 5.5L5 4z"
        fill={active ? "currentColor" : "none"}
      />
      {active && <circle cx="18" cy="18" r="2.2" fill="currentColor" stroke="none" />}
    </IconBase>
  );
}

export function PencilIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </IconBase>
  );
}

export function ListCheckIcon({
  done = false,
  ...rest
}: IconProps & { done?: boolean }) {
  return (
    <IconBase {...rest}>
      <rect
        x="3.5"
        y="3.5"
        width="17"
        height="17"
        rx="4"
        fill={done ? "currentColor" : "none"}
        fillOpacity={done ? "0.18" : undefined}
      />
      <polyline points="8 12.5 10.8 15.2 16 9.5" />
    </IconBase>
  );
}

export function PinIcon({
  pinned = false,
  ...rest
}: IconProps & { pinned?: boolean }) {
  return (
    <IconBase {...rest}>
      <path
        d="M12 17v5"
      />
      <path
        d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"
        fill={pinned ? "currentColor" : "none"}
        fillOpacity={pinned ? "0.28" : undefined}
      />
    </IconBase>
  );
}

export function BrainIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M9.5 3a3.5 3.5 0 0 0-3.4 4.3A3.5 3.5 0 0 0 4 10.5c0 1.4.8 2.6 2 3.1a3.5 3.5 0 0 0 3.5 5.4V3z" />
      <path d="M14.5 3a3.5 3.5 0 0 1 3.4 4.3A3.5 3.5 0 0 1 20 10.5c0 1.4-.8 2.6-2 3.1a3.5 3.5 0 0 1-3.5 5.4V3z" />
    </IconBase>
  );
}

export function PawIcon({
  active = false,
  ...rest
}: IconProps & { active?: boolean }) {
  return (
    <IconBase {...rest}>
      <circle cx="7" cy="8.5" r="1.4" fill={active ? "currentColor" : "none"} />
      <circle cx="12" cy="6.5" r="1.4" fill={active ? "currentColor" : "none"} />
      <circle cx="17" cy="8.5" r="1.4" fill={active ? "currentColor" : "none"} />
      <path
        d="M8 15.5c0-2 1.8-3.5 4-3.5s4 1.5 4 3.5c0 1.4-1.1 2.5-2.5 2.5-.6 0-1-.2-1.5-.2s-.9.2-1.5.2C9.1 18 8 16.9 8 15.5z"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? "0.28" : undefined}
      />
    </IconBase>
  );
}

export function BallIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M5.6 7.5c2.2 2.4 2.2 6.6 0 9" />
      <path d="M18.4 7.5c-2.2 2.4-2.2 6.6 0 9" />
    </IconBase>
  );
}

export function DragHandleIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="9" cy="6" r="1" fill="currentColor" />
      <circle cx="15" cy="6" r="1" fill="currentColor" />
      <circle cx="9" cy="12" r="1" fill="currentColor" />
      <circle cx="15" cy="12" r="1" fill="currentColor" />
      <circle cx="9" cy="18" r="1" fill="currentColor" />
      <circle cx="15" cy="18" r="1" fill="currentColor" />
    </IconBase>
  );
}

export function ResizeGripIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <line x1="7" y1="19" x2="19" y2="7" />
      <line x1="13" y1="19" x2="19" y2="13" />
    </IconBase>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </IconBase>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </IconBase>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <polyline points="20 6 9 17 4 12" />
    </IconBase>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="4" y="11" width="16" height="10" rx="2" fill="currentColor" fillOpacity="0.22" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </IconBase>
  );
}

export function UnlockIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 7.6-1.7" />
    </IconBase>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </IconBase>
  );
}

export function UndoIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M3 7v6h6" />
      <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
    </IconBase>
  );
}

export function RedoIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M21 7v6h-6" />
      <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
    </IconBase>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <polyline points="3 6 5 6 21 6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </IconBase>
  );
}

export function UploadIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </IconBase>
  );
}

export function ImageIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9" r="1.5" />
      <path d="m21 16-5-5-4 4-2-2-7 7" />
    </IconBase>
  );
}

export function PaletteIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-5-4.5-8.6-10-8.6z" />
    </IconBase>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 14" />
    </IconBase>
  );
}

export function BoltIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <polygon
        points="13 2 4.5 13.5 11.5 13.5 10.5 22 19.5 10.5 12.5 10.5 13 2"
        fill="currentColor"
        stroke="none"
      />
    </IconBase>
  );
}

export function BatteryStateIcon({
  levelPct = 80,
  charging = false,
  unavailable = false,
  ...rest
}: IconProps & {
  levelPct?: number;
  charging?: boolean;
  unavailable?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, levelPct));
  const fillWidth = unavailable ? 0 : Math.max(1.5, Number(((12.5 * clamped) / 100).toFixed(2)));
  return (
    <IconBase {...rest}>
      <rect x="2" y="6.5" width="17.5" height="11" rx="2.5" />
      <line x1="21.5" y1="10" x2="21.5" y2="14" strokeWidth="2.1" />
      {unavailable ? (
        <line x1="4" y1="20" x2="18" y2="4" />
      ) : (
        <rect
          x="4.5"
          y="9"
          width={fillWidth}
          height="6"
          rx="1"
          fill="currentColor"
          fillOpacity={charging ? "0.38" : "0.92"}
          stroke="none"
        />
      )}
      {charging && !unavailable && (
        <polygon
          points="11.8 4 7.8 12.2 11 12.2 9.8 20 15.6 11.2 12.2 11.2 11.8 4"
          fill="currentColor"
          stroke="var(--st-ground, #111)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}
    </IconBase>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="11" cy="11" r="7" />
      <line x1="16.5" y1="16.5" x2="21" y2="21" />
    </IconBase>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <polyline points="6 9 12 15 18 9" />
    </IconBase>
  );
}

export function TrophyIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </IconBase>
  );
}

export function CoffeeBowlIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
      <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
      <line x1="6" y1="2" x2="6" y2="4" />
      <line x1="10" y1="2" x2="10" y2="4" />
      <line x1="14" y1="2" x2="14" y2="4" />
    </IconBase>
  );
}

export function CloudSyncIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
    </IconBase>
  );
}

export function DropletIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 2.6C12 2.6 5.5 10 5.5 14.4a6.5 6.5 0 0 0 13 0C18.5 10 12 2.6 12 2.6Z" />
      <path d="M9.5 15.2a2.6 2.6 0 0 0 2.1 2.2" />
    </IconBase>
  );
}

export function WaterVesselIcon({
  fillPct = 55,
  alert = false,
  fillColor = "#38bdf8",
  ...rest
}: IconProps & { fillPct?: number; alert?: boolean; fillColor?: string }) {
  const clamped = Math.max(0, Math.min(100, fillPct));
  const neckY = 7.4;
  const bottomY = 20.8;
  const totalH = bottomY - neckY;
  const waterY = Number((bottomY - (clamped / 100) * totalH).toFixed(2));
  const shoulderInset = Math.max(0, Math.min(1.5, (9.4 - waterY) * 0.68));
  const leftX = Number((7.5 + shoulderInset).toFixed(2));
  const rightX = Number((16.5 - shoulderInset).toFixed(2));

  return (
    <IconBase {...rest}>
      <path d="M9.5 2.5h5v2.6h-5z" />
      <path d="M8.5 6.8h7l1.5 2.4v10a2.2 2.2 0 0 1-2.2 2.2H9.2A2.2 2.2 0 0 1 7 19.2v-10l1.5-2.4Z" />
      {clamped > 2 && (
        <>
          <path
            d={
              waterY < 9.4
                ? `M${leftX} ${waterY} H${rightX} L16.5 9.4 V19.1 A1.7 1.7 0 0 1 14.8 20.8 H9.2 A1.7 1.7 0 0 1 7.5 19.1 V9.4 Z`
                : `M7.5 ${waterY} H16.5 V19.1 A1.7 1.7 0 0 1 14.8 20.8 H9.2 A1.7 1.7 0 0 1 7.5 19.1 Z`
            }
            fill={fillColor}
            fillOpacity="0.88"
            stroke="none"
          />
          <line
            x1={leftX}
            y1={waterY}
            x2={rightX}
            y2={waterY}
            stroke="#ffffff"
            strokeOpacity="0.72"
            strokeWidth="1.1"
          />
        </>
      )}
      {alert && (
        <circle
          cx="19"
          cy="5.5"
          r="2.6"
          fill={fillColor}
          stroke="var(--st-ground, #111)"
          strokeWidth="1.2"
        />
      )}
    </IconBase>
  );
}
