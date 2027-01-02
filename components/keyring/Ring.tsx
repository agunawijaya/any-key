"use client";

import { useEffect, useMemo, useRef } from "react";
import { KeycapArt } from "@/components/kit/Keycap";
import keycapStyles from "@/components/kit/Keycap.module.css";
import { prefersReducedMotion } from "@/lib/kit/appearance";
import { mix, readableOn, shade } from "@/lib/kit/color";
import type { AchievementTier } from "@/lib/kit/manifest";
import { RingMotion } from "./ring-physics";
import { BAR_Y, bunchBox, clipSpan, crowdScale, FRONT, ringPlaces, type RingPlace } from "./ring-layout";
import styles from "./Ring.module.css";

export type RingCap = { key: string; accent: string; emblem: string; tier: AchievementTier; title: string };

type Props = {
  caps: RingCap[];
  /** Plays the level-up light wave across the caps, left to right. */
  wave?: number;
};

/** Caps are drawn at 100 units and scaled up to this on the front ring. */
const CAP_SCALE = 1.04;
/** The level-up wave crosses a small bunch a cap every 70 ms, and a big one in about two seconds. */
const WAVE_SPAN_MS = 2100;
/** Rings this many steps back are redrawn every other frame. */
const FAR_DEPTH = 2;

type Placed = RingPlace & { motion: RingMotion; capScale: number };

/**
 * Every collected keycap hangs on a split ring, thirty to a ring; a bigger
 * collection hangs more rings side by side on one clip (see ring-layout.ts).
 * The bunch can be dragged round (or nudged with the arrow keys) and every
 * ring turns with it; the caps swing back to hang at the bottom. Each ring
 * has its own physics, so caps on one ring never tangle with another's.
 *
 * Each depth of rings is its own SVG layer, stacked back to front. Only the
 * front ring sways in the breeze; the rings behind hang still once they
 * settle, so the browser can leave their layers unpainted and a full bunch
 * stays smooth.
 */
export function Ring({ caps, wave = 0 }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<SVGSVGElement>(null);
  const capRefs = useRef<(SVGGElement | null)[]>([]);
  const linkRefs = useRef<(SVGPathElement | null)[]>([]);
  const jumpRefs = useRef<(SVGEllipseElement | null)[]>([]);
  const rings: Placed[] = useMemo(
    () => ringPlaces(caps.length).map((place) => ({ ...place, motion: new RingMotion(place.count, place.radius), capScale: CAP_SCALE * crowdScale(place.count) * place.size })),
    [caps.length],
  );
  const box = bunchBox(rings);
  const viewBox = `${box.x.toFixed(1)} ${box.y.toFixed(1)} ${box.width.toFixed(1)} ${box.height.toFixed(1)}`;
  const layers = useMemo(() => {
    const deepest = Math.max(...rings.map((ring) => ring.depth));
    return Array.from({ length: deepest + 1 }, (_, k) => rings.filter((ring) => ring.depth === deepest - k));
  }, [rings]);

  useEffect(() => {
    const holder = boxRef.current;
    if (!holder) return;
    let raf = 0;
    let last = performance.now();
    let visible = true;
    // What each element was last given: an unchanged attribute is not written, so a still layer is not repainted.
    const written = new Map<Element, string>();
    const write = (el: Element | null, name: string, value: string) => {
      if (!el || written.get(el) === value) return;
      written.set(el, value);
      el.setAttribute(name, value);
    };

    const drawRing = ({ motion, cx, cy, radius, capScale, first }: Placed) => {
      motion.hangers.forEach((h, j) => {
        const i = first + j;
        const p = motion.pivot(h, radius);
        const px = cx + p.x;
        const py = cy + p.y;
        const deg = (-h.swing * 180) / Math.PI;
        write(capRefs.current[i], "transform", `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${deg.toFixed(1)}) translate(${(-50 * capScale).toFixed(2)} ${h.link.toFixed(2)}) scale(${capScale.toFixed(4)})`);
        // The jump ring lies across the big ring, turned with it.
        const across = ((h.home + motion.spin) * 180) / Math.PI;
        write(jumpRefs.current[i], "transform", `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${across.toFixed(1)})`);
        // The link runs from the jump ring down to the cap's hole.
        const ex = px + Math.sin(h.swing) * (h.link + 4 * capScale);
        const ey = py + Math.cos(h.swing) * (h.link + 4 * capScale);
        write(linkRefs.current[i], "d", `M${px.toFixed(1)} ${py.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`);
      });
    };
    let frames = 0;
    // The far rings are small and half hidden: redrawing them every other frame halves their cost while they move.
    const draw = () => {
      frames++;
      for (const ring of rings) if (ring.depth < FAR_DEPTH || frames % 2 === 0) drawRing(ring);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const calm = prefersReducedMotion();
      // Small steps keep the swings stable even on a slow frame.
      for (const ring of rings) for (let k = 0; k < 4; k++) ring.motion.step(dt / 4, ring.radius, !calm && ring.index === 0);
      draw();
    };
    draw();
    raf = requestAnimationFrame(frame);

    const seen = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    seen.observe(holder);

    // Drag the bunch round the front ring's centre; every ring turns by the same angle.
    let grabbed: { angle: number; at: number } | null = null;
    const angleOf = (event: PointerEvent) => {
      const toDrawing = frontRef.current?.getScreenCTM()?.inverse();
      const point = toDrawing ? new DOMPoint(event.clientX, event.clientY).matrixTransform(toDrawing) : { x: FRONT.cx, y: FRONT.cy + 1 };
      return Math.atan2(-(point.x - FRONT.cx), point.y - FRONT.cy);
    };
    const down = (event: PointerEvent) => {
      holder.setPointerCapture(event.pointerId);
      grabbed = { angle: angleOf(event), at: performance.now() };
      for (const ring of rings) ring.motion.grab();
    };
    const move = (event: PointerEvent) => {
      if (!grabbed) return;
      const angle = angleOf(event);
      let delta = angle - grabbed.angle;
      if (delta > Math.PI) delta -= 2 * Math.PI;
      if (delta < -Math.PI) delta += 2 * Math.PI;
      const now = performance.now();
      for (const ring of rings) ring.motion.turn(delta, (now - grabbed.at) / 1000);
      grabbed = { angle, at: now };
    };
    const up = () => {
      grabbed = null;
      for (const ring of rings) ring.motion.release();
    };
    holder.addEventListener("pointerdown", down);
    holder.addEventListener("pointermove", move);
    holder.addEventListener("pointerup", up);
    holder.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      holder.removeEventListener("pointerdown", down);
      holder.removeEventListener("pointermove", move);
      holder.removeEventListener("pointerup", up);
      holder.removeEventListener("pointercancel", up);
    };
  }, [rings]);

  // Each new wave restarts the sheen: take the class off, let the browser notice, put it back.
  useEffect(() => {
    const holder = boxRef.current;
    if (!holder || !wave) return;
    holder.classList.remove("keyring-wave");
    void holder.getBoundingClientRect();
    holder.classList.add("keyring-wave");
  }, [wave]);

  function onKey(event: React.KeyboardEvent) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      for (const ring of rings) ring.motion.flick(event.key === "ArrowLeft" ? 2.2 : -2.2);
    }
  }

  // Left to right across the whole bunch, for the level-up wave.
  const waveDelay = useMemo(() => {
    const spots = rings.flatMap((ring) => ring.motion.hangers.map((h, j) => ({ i: ring.first + j, x: ring.cx + ring.motion.pivot(h, ring.radius).x })));
    const step = Math.min(70, WAVE_SPAN_MS / Math.max(1, spots.length));
    const delay: number[] = [];
    spots.sort((a, b) => a.x - b.x).forEach((spot, rank) => (delay[spot.i] = Math.round(rank * step)));
    return delay;
  }, [rings]);

  const several = rings.length > 1;

  return (
    <div
      ref={boxRef}
      className={styles.ring}
      style={{ "--ratio": box.width / box.height } as React.CSSProperties}
      role="group"
      tabIndex={0}
      aria-label={`Your keyring: ${caps.length} keycap${caps.length === 1 ? "" : "s"}${several ? ` on ${rings.length} rings` : ""}. Drag it, or press the left and right arrows, to spin it.`}
      onKeyDown={onKey}
    >
      {layers.map((layer, k) => {
        const back = k === 0;
        const front = k === layers.length - 1;
        return (
          <svg key={layer[0].depth} ref={front ? frontRef : undefined} className={styles.layer} viewBox={viewBox} aria-hidden>
            {back && (
              <>
                <defs>
                  <linearGradient id="ring-steel" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" className={styles.steelLight} />
                    <stop offset="0.45" className={styles.steelMid} />
                    <stop offset="0.7" className={styles.steelDark} />
                    <stop offset="1" className={styles.steelMid} />
                  </linearGradient>
                  <radialGradient id="ring-pool" cx="0.5" cy="0.5" r="0.5">
                    <stop offset="0" className={styles.poolCore} />
                    <stop offset="1" className={styles.poolEdge} />
                  </radialGradient>
                </defs>
                <ellipse className={styles.pool} cx={FRONT.cx} cy={500} rx={Math.max(420, box.width * 0.44)} ry={200} fill="url(#ring-pool)" />
                {several && <Clip {...clipSpan(rings)} />}
              </>
            )}
            {layer.map((ring) => (
              <g key={ring.index}>
                <SplitRing cx={ring.cx} cy={ring.cy} radius={ring.radius} size={ring.size} front={ring.index === 0} onClip={several} />
                <g>
                  {hangingOrder(ring.motion).map((j) => {
                    const i = ring.first + j;
                    const cap = caps[i];
                    return (
                      <g key={cap.key}>
                        <path ref={(el) => void (linkRefs.current[i] = el)} className={styles.link} strokeWidth={2.4 * ring.size} />
                        <ellipse ref={(el) => void (jumpRefs.current[i] = el)} rx={4.5 * ring.size} ry={10 * ring.size} className={styles.jump} strokeWidth={3.2 * ring.size} />
                        <g
                          ref={(el) => void (capRefs.current[i] = el)}
                          className={styles.cap}
                          style={{ "--wave-delay": `${waveDelay[i] ?? 0}ms`, "--wave-colour": cap.accent } as React.CSSProperties}
                        >
                          <title>{cap.title}</title>
                          {ring.index === 0 && <CapShadow />}
                          <circle cx={50} cy={4} r={5.5} className={styles.hole} />
                          {ring.plain ? <PlainCap accent={cap.accent} emblem={cap.emblem} tier={cap.tier} /> : <KeycapArt id={`ring-${cap.key}`} accent={cap.accent} emblem={cap.emblem} tier={cap.tier} />}
                        </g>
                      </g>
                    );
                  })}
                </g>
              </g>
            ))}
          </svg>
        );
      })}
    </div>
  );
}

/** Long links hang in front of short ones; the centre of the bunch is on top. */
const hangingOrder = (motion: RingMotion) =>
  motion.hangers
    .map((h, j) => ({ j, h }))
    .sort((a, b) => a.h.link - b.h.link || Math.abs(b.h.home) - Math.abs(a.h.home))
    .map(({ j }) => j);

type SplitRingProps = { cx: number; cy: number; radius: number; size: number; front: boolean; onClip: boolean };

/** Two turns of steel, slightly apart, with the split near the top. On a clip, its bar passes through the ring's top. */
function SplitRing({ cx, cy, radius, size, front, onClip }: SplitRingProps) {
  const outer = radius + 5 * size;
  // Where the clip's bar crosses the ring: it runs behind the left crossing and in front of the right one.
  const crossing = cx + Math.sqrt(radius ** 2 - (radius - (BAR_Y - (cy - radius))) ** 2);
  return (
    <g>
      {front && <circle className={styles.ringShadow} cx={cx + 6} cy={cy + 10} r={radius} />}
      <circle cx={cx} cy={cy} r={radius} className={styles.edge} strokeWidth={12 * size} />
      <circle cx={cx} cy={cy} r={radius} className={styles.steel} stroke="url(#ring-steel)" strokeWidth={10 * size} />
      <path
        className={styles.steelOuter}
        stroke="url(#ring-steel)"
        strokeWidth={6 * size}
        d={`M${cx + Math.sin(0.5) * outer} ${cy - Math.cos(0.5) * outer}A${outer} ${outer} 0 1 1 ${cx - Math.sin(0.15) * outer} ${cy - Math.cos(0.15) * outer}`}
      />
      <circle cx={cx} cy={cy} r={radius - 3 * size} className={styles.shine} />
      {onClip && <path className={styles.clipBar} d={`M${crossing - 10} ${BAR_Y}H${crossing + 10}`} />}
    </g>
  );
}

/** The clip the rings hang on: a long loop of steel with a spring gate set into its top, hung from a small eye. */
function Clip({ left, right }: { left: number; right: number }) {
  const bend = 26;
  const top = BAR_Y - bend * 2;
  const middle = (left + right) / 2;
  const loop = `M${left + bend} ${BAR_Y}H${right - bend}A${bend} ${bend} 0 0 0 ${right - bend} ${top}H${left + bend}A${bend} ${bend} 0 0 0 ${left + bend} ${BAR_Y}Z`;
  return (
    <g className={styles.clip}>
      <ellipse className={styles.clipEye} cx={middle} cy={top - 13} rx={11} ry={15} />
      <ellipse className={styles.clipEyeSteel} stroke="url(#ring-steel)" cx={middle} cy={top - 13} rx={11} ry={15} />
      <path className={styles.clipEdge} d={loop} />
      <path className={styles.clipSteel} stroke="url(#ring-steel)" d={loop} />
      {/* The spring gate: a thinner bar that meets the loop at a hinge on the left and a notch on the right. */}
      <path className={styles.clipGate} d={`M${left + bend + 30} ${top + 2}L${right - bend - 6} ${top}`} />
      <circle className={styles.clipHinge} cx={left + bend + 30} cy={top + 1} r={5} />
    </g>
  );
}

/**
 * The soft shadow a front cap casts on the deck: two stacked, offset shapes
 * instead of a blur filter, which would have to be redrawn every frame.
 */
function CapShadow() {
  return (
    <g className={styles.capShadow} aria-hidden>
      <rect x={8} y={22} width={104} height={100} rx={28} />
      <rect x={14} y={27} width={92} height={88} rx={22} />
    </g>
  );
}

/** A far ring's cap: the same colours and legend, without the gradients and glow, so a full bunch stays smooth. */
function PlainCap({ accent, emblem, tier }: Pick<RingCap, "accent" | "emblem" | "tier">) {
  const metal = mix("#c3c8d0", accent, 0.24);
  const face = tier === "legendary" ? metal : tier === "rare" ? shade(accent, 0.16) : accent;
  const ink = tier === "legendary" ? shade(metal, -0.62) : readableOn(face);
  return (
    <g>
      <rect x={6} y={6} width={88} height={88} rx={17} fill={shade(face, -0.3)} />
      <rect x={15} y={9} width={70} height={68} rx={12} fill={face} />
      <path d={`M27 9.8H73`} stroke="#ffffff" strokeOpacity={0.45} strokeWidth={1.4} strokeLinecap="round" />
      <path d={emblem} transform="translate(32 25) scale(1.5)" fill={ink} opacity={0.94} />
      <rect className={keycapStyles.wave} x={15} y={9} width={70} height={68} rx={12} />
    </g>
  );
}
