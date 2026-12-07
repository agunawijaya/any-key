import styles from "./Backdrop.module.css";

/*
 * Under the sea. By day, a bright shallow reef: sun shafts slanting down from
 * the surface, a sandy floor and coral. By night, the deep: near-black water,
 * the reef only a silhouette, and specks of plankton drifting upward (a CSS
 * animation, stilled when motion is reduced).
 */
export function SeaBackdrop({ warmth }: { warmth: number }) {
  return (
    <div className={styles.sea} aria-hidden="true" style={{ "--warmth": warmth } as React.CSSProperties}>
      <svg className={styles.scene} preserveAspectRatio="xMidYMid slice" viewBox="0 0 1600 900">
        <defs>
          <linearGradient id="sea-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className={styles.waterTop} />
            <stop offset="1" className={styles.waterDeep} />
          </linearGradient>
          <linearGradient id="sea-shaft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id="sea-caustics" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="turbulence" baseFrequency="0.012 0.02" numOctaves="2" seed="4" />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.4 1.25" />
          </filter>
        </defs>
        <rect width="1600" height="900" fill="url(#sea-water)" />
        <rect width="1600" height="900" filter="url(#sea-caustics)" className={styles.caustics} />
        <g className={styles.shafts}>
          {[160, 420, 760, 1080, 1380].map((x, k) => (
            <path key={x} d={`M${x} -20L${x + 90 + k * 10} -20L${x + 360} 900L${x + 160} 900Z`} fill="url(#sea-shaft)" />
          ))}
        </g>
        <path d="M0 790C200 760 380 800 600 780S1000 750 1200 785 1500 770 1600 780V900H0Z" className={styles.sand} />
        <g className={styles.coral}>
          {[90, 260, 1330, 1500].map((x, k) => (
            <g key={x} transform={`translate(${x} 800) scale(${0.9 + (k % 2) * 0.3})`}>
              <path d="M0 0C-8 -40 -30 -60 -26 -100C-20 -120 -4 -110 -6 -90C-2 -120 20 -130 22 -100C20 -80 8 -60 10 0Z" />
              <path d="M30 0C30 -30 50 -50 58 -80C64 -96 80 -90 74 -70C70 -50 54 -30 52 0Z" />
              <circle cx={-40} cy={-6} r={20} />
            </g>
          ))}
        </g>
      </svg>
      <div className={styles.plankton} />
    </div>
  );
}
