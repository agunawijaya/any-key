import styles from "./Backdrop.module.css";

/*
 * A festival garden: sky, a far line of trees, leafy branches reaching in
 * from the corners, and lawn. By night the sky goes deep blue, the leaves turn
 * to silhouettes, and pools of lantern light dapple the grass (brighter the
 * more lanterns are lit).
 */
export function LanternBackdrop({ warmth }: { warmth: number }) {
  return (
    <div className={styles.garden} aria-hidden="true" style={{ "--warmth": warmth } as React.CSSProperties}>
      <svg className={styles.scene} preserveAspectRatio="xMidYMid slice" viewBox="0 0 1600 900">
        <defs>
          <linearGradient id="lantern-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className={styles.skyTop} />
            <stop offset="1" className={styles.skyLow} />
          </linearGradient>
          <radialGradient id="lantern-pool">
            <stop offset="0" className={styles.poolIn} />
            <stop offset="1" className={styles.poolOut} />
          </radialGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#lantern-sky)" />
        {/* Stars, only seen by night. */}
        <g className={styles.stars}>
          {Array.from({ length: 40 }, (_, k) => (
            <circle key={k} cx={(k * 397) % 1600} cy={(k * 131) % 420} r={k % 5 === 0 ? 1.8 : 1.1} />
          ))}
        </g>
        {/* The far trees: overlapping crowns. */}
        <g className={styles.farTrees}>
          {Array.from({ length: 18 }, (_, k) => (
            <ellipse key={k} cx={k * 95 - 20} cy={640 - ((k * 53) % 70)} rx={90 + ((k * 37) % 50)} ry={110 + ((k * 29) % 60)} />
          ))}
        </g>
        <rect y="700" width="1600" height="200" className={styles.lawn} />
        <g className={styles.pools}>
          {[220, 560, 900, 1240].map((x, k) => (
            <ellipse key={x} cx={x} cy={790 + (k % 2) * 30} rx={190} ry={36} fill="url(#lantern-pool)" />
          ))}
        </g>
        {/* Branches reaching in from both top corners. */}
        {[0, 1].map((side) => (
          <g key={side} className={styles.branch} transform={side ? "translate(1600 0) scale(-1 1)" : undefined}>
            <path d="M-20 60C120 70 260 40 420 90" className={styles.twig} />
            {Array.from({ length: 22 }, (_, k) => {
              const t = k / 21;
              const x = -10 + t * 420;
              const y = 60 + Math.sin(t * 3) * 14 + (k % 2 ? 18 : -14);
              return <ellipse key={k} cx={x} cy={y} rx={30} ry={13} transform={`rotate(${(k * 47) % 80 - 40} ${x} ${y})`} className={k % 3 ? styles.leaf : styles.leafLight} />;
            })}
          </g>
        ))}
      </svg>
    </div>
  );
}
