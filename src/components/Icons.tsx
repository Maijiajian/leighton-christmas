import type { SVGProps } from 'react';

type IconProps = { size?: number } & Omit<SVGProps<SVGSVGElement>, 'children'>;

function svgProps(size: number, props: Omit<SVGProps<SVGSVGElement>, 'children'>) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    ...props,
  };
}

export function CloseIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function MenuIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M4 7h16M4 12h16M4 17h10" />
    </svg>
  );
}

export function MusicNoteIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M9 18V5l11-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="17" cy="16" r="3" />
    </svg>
  );
}

export function PlayIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)} fill="currentColor" stroke="none">
      <path d="M8 5.5v13a1 1 0 0 0 1.52.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5Z" />
    </svg>
  );
}

export function PauseIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)} fill="currentColor" stroke="none">
      <rect x="6.5" y="5" width="4" height="14" rx="1.2" />
      <rect x="13.5" y="5" width="4" height="14" rx="1.2" />
    </svg>
  );
}

export function VolumeIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M4 9.5v5h3.5l4.5 4V5.5l-4.5 4H4Z" />
      <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
    </svg>
  );
}

export function OrnamentIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M12 3v3" />
      <rect x="9.8" y="5.5" width="4.4" height="2.6" rx="0.8" />
      <circle cx="12" cy="14.5" r="6.5" />
      <path d="M9 12.5c.4-1.2 1.5-2 2.8-2.2" />
    </svg>
  );
}

export function PenIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M4 20l4.6-1 10.2-10.2a2.1 2.1 0 0 0-3-3L5.6 16 4 20Z" />
      <path d="M14.5 7l2.5 2.5" />
    </svg>
  );
}

export function LetterIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.2" />
      <path d="M4.5 7.5l7.5 5.5 7.5-5.5" />
    </svg>
  );
}

export function MailboxIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M5 20h14M12 20v-7" />
      <path d="M5 11V8a4 4 0 0 1 4-4h5a5 5 0 0 1 5 5v2H5Z" />
      <path d="M8 9h7M19 6.5V3" />
    </svg>
  );
}

export function SparkleIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9L12 3.5Z" />
      <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" />
    </svg>
  );
}

export function HeartIcon({ size = 20, filled = false, ...rest }: IconProps & { filled?: boolean }) {
  return (
    <svg {...svgProps(size, rest)} fill={filled ? 'currentColor' : 'none'}>
      <path d="M12 20s-7.5-4.4-7.5-9.5A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9C19.5 15.6 12 20 12 20Z" />
    </svg>
  );
}

export function ChevronLeftIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

export function ChevronRightIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

export function ChevronDownIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M5 9l7 7 7-7" />
    </svg>
  );
}

export function CheckIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M4.5 12.5l5 5 10-11" />
    </svg>
  );
}

export function LockIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2.2" />
    </svg>
  );
}

export function EyeIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}

export function EyeOffIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M4 4l16 16M9.9 6.2A9.8 9.8 0 0 1 12 5.8c6 0 9.5 6.2 9.5 6.2a15 15 0 0 1-2.7 3.4M6.3 7.7A15 15 0 0 0 2.5 12S6 18.2 12 18.2c1 0 1.9-.2 2.8-.5" />
    </svg>
  );
}

export function TrashIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M4 7h16M9.5 7V4.8h5V7M6.5 7l.9 12.2a1.5 1.5 0 0 0 1.5 1.3h6.2a1.5 1.5 0 0 0 1.5-1.3L17.5 7M10 11v5.5M14 11v5.5" />
    </svg>
  );
}

export function ReplyIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M9 8L4 12l5 4" />
      <path d="M4 12h9a7 7 0 0 1 7 7v1" />
    </svg>
  );
}

export function MoveIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5" />
    </svg>
  );
}

export function ImageIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.4" />
      <circle cx="9" cy="9.5" r="1.6" />
      <path d="M4.5 17l5-4.5 3.5 3 2.5-2 4 3.5" />
    </svg>
  );
}

export function GiftIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <rect x="4" y="9" width="16" height="11" rx="1.8" />
      <path d="M3 6h18v3H3zM12 6v14" />
      <path d="M12 6C10.5 3.5 7 3 7 5s2.5 2 5 1ZM12 6c1.5-2.5 5-3 5-1s-2.5 2-5 1Z" />
    </svg>
  );
}

export function ArrowLeftIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function LogoutIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M9 12h11M16 8l4 4-4 4" />
    </svg>
  );
}

export function UndoIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M8 5L4 9l4 4" />
      <path d="M4 9h9a6 6 0 0 1 0 12h-3" />
    </svg>
  );
}

export function RedoIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M16 5l4 4-4 4" />
      <path d="M20 9h-9a6 6 0 0 0 0 12h3" />
    </svg>
  );
}

export function BrushIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M18.5 4.5a2.1 2.1 0 0 0-3 0L8 12l4 4 7.5-7.5a2.1 2.1 0 0 0 0-3Z" />
      <path d="M8 12c-2.2.6-3 2.2-3 4.2 0 1.8-1 2.6-2 2.8 1 1 2.4 1.3 4 1 2.2-.4 3.7-1.8 4-4L8 12Z" />
    </svg>
  );
}

export function EraserIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M8.5 19H20M4.8 15.2l7.4-8.4a1.6 1.6 0 0 1 2.3-.1l3.8 3.4a1.6 1.6 0 0 1 .1 2.3l-7 7.6H8l-3.2-2.8a1.4 1.4 0 0 1 0-2Z" />
      <path d="M9.5 10l5.6 4.8" />
    </svg>
  );
}

export function UploadIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M12 16V4M7.5 8.5L12 4l4.5 4.5M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16" />
    </svg>
  );
}

export function CameraIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M4 8.5h3l1.4-2h7.2L17 8.5h3a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18v-8A1.5 1.5 0 0 1 4 8.5Z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </svg>
  );
}

export function RefreshIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M20 11a8 8 0 1 0-2.3 6.1M20 5v6h-6" />
    </svg>
  );
}

export function ShieldIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M12 3l7.5 3v5.5c0 4.6-3 8.1-7.5 9.5-4.5-1.4-7.5-4.9-7.5-9.5V6L12 3Z" />
      <path d="M9 12l2.2 2.2L15.3 10" />
    </svg>
  );
}

export function ChartIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6" />
    </svg>
  );
}

export function MessageIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 20 17H9l-5 3.5V7A1.5 1.5 0 0 1 5.5 5.5Z" />
      <path d="M8 10h8M8 13h5" />
    </svg>
  );
}

export function MailOpenIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M3 10.5L12 4l9 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19v-8.5Z" />
      <path d="M3.5 10l8.5 6 8.5-6" />
    </svg>
  );
}

export function SettingsIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 14.2a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V20a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H4a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V4a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1h.2a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.5 1Z" />
    </svg>
  );
}

export function PlusIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function ClockIcon({ size = 20, ...rest }: IconProps) {
  return (
    <svg {...svgProps(size, rest)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}
