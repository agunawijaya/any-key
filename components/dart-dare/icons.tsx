/*
 * Dart Dare's own icons, drawn on a 24-unit grid in the current colour.
 */

type IconProps = { size?: number };

const Svg = ({ size = 24, children }: IconProps & { children: React.ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

/** Three friends round one board. */
export const PartyIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="7" cy="8" r="2.6" />
    <circle cx="17" cy="8" r="2.6" />
    <circle cx="12" cy="6" r="2.6" />
    <path d="M2.5 19c.4-3.2 2.3-5 4.5-5s3 1 3.6 2M21.5 19c-.4-3.2-2.3-5-4.5-5s-3 1-3.6 2M7.5 20c.5-3.4 2.3-5.4 4.5-5.4s4 2 4.5 5.4" />
  </Svg>
);

/** A rival's face with a raised eyebrow. */
export const RivalIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12.5" r="8.5" />
    <path d="M8 9.2l2.4.6M16.2 8.6l-2.4 1" />
    <circle cx="9.3" cy="11.6" r=".9" fill="currentColor" />
    <circle cx="14.7" cy="11.6" r=".9" fill="currentColor" />
    <path d="M9 16c1.8 1.2 4.2 1.2 6-.4" />
  </Svg>
);

/** A stopwatch. */
export const SprintIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="13.5" r="7.5" />
    <path d="M12 13.5V9.5M10 2.8h4M12 2.8V6M18.4 6.6l1.3-1.3" />
  </Svg>
);

/** A calendar page with a ring on it. */
export const DailyIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    <circle cx="12" cy="15" r="2.6" />
  </Svg>
);

/** A 1978 terminal. */
export const TerminalIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="3.5" width="18" height="13" rx="2" />
    <path d="M7 8l2.5 2L7 12M11.5 12.5H15M8 20.5h8M12 16.5v4" />
  </Svg>
);

/** A ledger. */
export const RecordsIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 3.5h11.5A2.5 2.5 0 0 1 19 6v14.5H7.5A2.5 2.5 0 0 1 5 18z" />
    <path d="M5 18a2.5 2.5 0 0 1 2.5-2.5H19M9 7.5h6M9 11h4" />
  </Svg>
);

/** A dart in flight. */
export const DartIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 20L14 10M14 10l3.5-1 2.5-4.5-4.5 2.5-1 3.5zM6.5 14.5l3 3M4.5 16.5l3 3" />
  </Svg>
);

/** A medal on a ribbon. */
export const MedalIcon = ({ size = 24, colour }: IconProps & { colour: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M7 2h4l2 6H9zM13 2h4l-2 6h-4z" fill="currentColor" opacity={0.55} />
    <circle cx="12" cy="15" r="6.5" fill={colour} stroke="rgb(0 0 0 / 0.25)" />
    <circle cx="12" cy="15" r="4" fill="none" stroke="rgb(255 255 255 / 0.55)" strokeWidth={1.2} />
  </svg>
);
