/*
 * Flipwire's own small pictures, drawn as SVG: medals for Light Boards and
 * the shapes on the board-select cards.
 */

import type { Medal } from "@/lib/flipwire/progress";

const MEDAL_COLOURS: Record<Medal, [string, string, string]> = {
  gold: ["#fff1b0", "#e2b23c", "#8a6214"],
  silver: ["#ffffff", "#c4c9cf", "#6c737c"],
  bronze: ["#ffd2a8", "#c27a3e", "#6e3d14"],
};

/** A round medal on a short ribbon. */
export function MedalIcon({ medal, size = 28, dim = false }: { medal: Medal; size?: number; dim?: boolean }) {
  const [light, mid, dark] = MEDAL_COLOURS[medal];
  const id = `fw-medal-${medal}`;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-label={`${medal} medal`} role="img" style={{ opacity: dim ? 0.3 : 1 }}>
      <defs>
        <radialGradient id={id} cx="0.35" cy="0.35" r="0.75">
          <stop offset="0" stopColor={light} />
          <stop offset="0.55" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
      </defs>
      <path d="M9 1h5l3 9h-5zM23 1h-5l-3 9h5z" fill="#a8352a" />
      <path d="M14 1h4l-2 9z" fill="#d9584a" />
      <circle cx="16" cy="20" r="10" fill={`url(#${id})`} stroke={dark} strokeWidth="1" />
      <circle cx="16" cy="20" r="6.8" fill="none" stroke={light} strokeOpacity="0.7" strokeWidth="1" />
      <path d="M16 15.5l1.3 2.7 3 .4-2.2 2 .6 3-2.7-1.5-2.7 1.5.6-3-2.2-2 3-.4z" fill={dark} opacity="0.75" />
    </svg>
  );
}

/** A lit or dark bulb, for counts and legends. */
export function BulbIcon({ lit, size = 18 }: { lit: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {lit && <circle cx="12" cy="10" r="10" fill="#ffc24d" opacity="0.35" />}
      <path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" fill={lit ? "#ffd76a" : "none"} stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 19h6M10 22h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
