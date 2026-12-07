/*
 * The Great Remainder's small icons, drawn on a 24 × 24 grid in the stroke
 * of a poster's engraving. They take the current text colour.
 */

type IconProps = { size?: number; className?: string };

function Icon({ size = 22, className, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {children}
    </svg>
  );
}

export const CheckIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12.5l4.2 4.2L19 7" />
  </Icon>
);

export const StarIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" fill="currentColor" />
  </Icon>
);

export const LockIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="5" y="10.5" width="14" height="10" rx="2" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </Icon>
);

export const HatIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 4.5h10v11H7z" />
    <path d="M3 16.5c0-.6.4-1 1-1h16c.6 0 1 .4 1 1v.5c0 .6-.4 1-1 1H4c-.6 0-1-.4-1-1z" />
    <path d="M7 12.5h10" />
  </Icon>
);

export const BookIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 5.5c2.7-1 5.4-1 8 1 2.6-2 5.3-2 8-1V19c-2.7-1-5.4-1-8 1-2.6-2-5.3-2-8-1z" />
    <path d="M12 6.5V20" />
  </Icon>
);

export const DuelIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="8" cy="12" r="4.5" />
    <circle cx="16" cy="12" r="4.5" />
    <path d="M8 9.8v4.4M16 10v.1M16 12.2v2" />
  </Icon>
);

export const RiddleIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 9a3 3 0 1 1 4.2 2.7c-.8.4-1.2 1-1.2 1.8v.8" />
    <circle cx="12" cy="17.6" r="0.6" fill="currentColor" />
    <circle cx="12" cy="12" r="9" />
  </Icon>
);

export const TerminalIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M7 10l3 2.5L7 15M12.5 15H17" />
  </Icon>
);

export const ScrollIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7" />
    <path d="M7 4a2 2 0 0 0-2 2v1h4V6a2 2 0 0 0-2-2zM7 20a2 2 0 0 1-2-2v-1h4v1a2 2 0 0 1-2 2z" />
    <path d="M11 9h5M11 12.5h5M11 16h3" />
  </Icon>
);

export const GearIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M5.5 18.5l2.1-2.1M16.4 7.6l2.1-2.1" />
    <circle cx="12" cy="12" r="6.2" />
  </Icon>
);

export const CardIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="6" y="3.5" width="12" height="17" rx="2" />
    <path d="M12 8.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6L12 14.5l-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" />
  </Icon>
);

export const StopwatchIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="13.5" r="7.5" />
    <path d="M12 13.5V9.5M10 3.5h4M12 3.5V6M18.5 6.5l1.5-1.5" />
  </Icon>
);

export const SpotlightIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 3.5h6l-1 4h-4z" />
    <path d="M10 7.5L5 19.5h14l-5-12" />
    <path d="M3.5 20.5h17" />
  </Icon>
);
