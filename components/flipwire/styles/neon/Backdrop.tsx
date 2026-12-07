import styles from "./Backdrop.module.css";

/*
 * The wall the tubes hang on: running-bond brick drawn as an SVG pattern,
 * every course offset by half a brick, with a little grit over it; below,
 * the floor (a pavement by day, wet and shining by night).
 */
export function NeonBackdrop({ warmth }: { warmth: number }) {
  return (
    <div className={styles.room} aria-hidden="true" style={{ "--warmth": warmth } as React.CSSProperties}>
      <svg className={styles.wall} preserveAspectRatio="xMidYMid slice" viewBox="0 0 1600 900">
        <defs>
          <pattern id="neon-bricks" width="120" height="48" patternUnits="userSpaceOnUse">
            <rect width="120" height="48" className={styles.mortar} />
            <rect x="2" y="2" width="56" height="20" rx="2" className={styles.brickA} />
            <rect x="62" y="2" width="56" height="20" rx="2" className={styles.brickB} />
            <rect x="-28" y="26" width="56" height="20" rx="2" className={styles.brickB} />
            <rect x="32" y="26" width="56" height="20" rx="2" className={styles.brickC} />
            <rect x="92" y="26" width="56" height="20" rx="2" className={styles.brickA} />
          </pattern>
          <filter id="neon-grit" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.7 0.5" numOctaves="2" seed="5" />
            <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.35 -0.1" />
          </filter>
          <filter id="neon-patches" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="3" seed="9" />
            <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 -0.35" />
          </filter>
        </defs>
        <rect width="1600" height="900" fill="url(#neon-bricks)" />
        <rect width="1600" height="900" filter="url(#neon-patches)" className={styles.patches} />
        <rect width="1600" height="900" filter="url(#neon-grit)" />
      </svg>
      <div className={styles.light} />
      <div className={styles.floor} />
    </div>
  );
}
