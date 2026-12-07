import { cumulativeFromCentre, ORIGINAL_ODDS, RING_POINTS, type ThrowStyle } from "@/lib/dart-dare/odds";

/*
 * A throw's chances as a little target: each ring's band is as thick as its
 * chance, from the gold in the middle out to the 10, and the grey halo
 * outside is the chance of missing. So Fast is a fat gold eye in a wide grey
 * halo, Controlled a ring of tens with a pinprick of gold.
 */

// The festival board's own paint, so the chart and the target agree.
const RING_COLOURS = ["#f4b72f", "#e0533d", "#f3e3c3", "#1c7774"];

export function RingChart({ style, size = 64 }: { style: ThrowStyle; size?: number }) {
  const odds = ORIGINAL_ODDS[style];
  const radius = 46;
  // Each band's outer radius grows with the running share, by area, so the picture is honest.
  const reach = cumulativeFromCentre(odds);
  const bands = RING_POINTS.map((points, i) => ({ points, outer: radius * Math.sqrt(reach[i]), colour: RING_COLOURS[i] }));
  const description = `${RING_POINTS.map((p) => `${p} points ${odds[p]}%`).join(", ")}, miss ${odds[0]}%`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={description}>
      <circle cx="50" cy="50" r="48" fill="currentColor" opacity={0.12} />
      <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeOpacity={0.3} strokeDasharray="3 3" />
      {[...bands].reverse().map((b) => (b.outer > 0 ? <circle key={b.points} cx="50" cy="50" r={b.outer} fill={b.colour} stroke="rgb(0 0 0 / 0.35)" strokeWidth={0.8} /> : null))}
    </svg>
  );
}
