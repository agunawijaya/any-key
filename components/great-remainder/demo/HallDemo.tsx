"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { createRng } from "@/lib/kit/rng";
import { GearMachine } from "../art/GearMachine";
import { inksFor } from "../art/inks";
import { Magician } from "../art/magician/Magician";
import { POSES } from "../art/magician/rig";
import { VARIANTS } from "../art/magician/variants";
import { Stage } from "../art/Stage";
import { breathe } from "../theatre/motion";

/*
 * The Hall's attract loop, `demo(seed)`: the gear machine turning slowly on
 * an open stage, the magician a black silhouette in front of it. Silent;
 * it rests while off screen and stands still for reduced motion. The seed
 * picks the magician and where the crank starts, so a seed always plays the
 * same loop.
 */

const WINDOW = "330 296 1260 551";
const MACHINE = { x: 820, y: 560, scale: 0.6 };

export function HallDemo({ seed = "great-remainder/hall", dark }: { seed?: string; dark: boolean }) {
  const reduced = useReducedMotion();
  const holder = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(0);
  const [{ variant, start }] = useState(() => {
    const rng = createRng(seed);
    return { variant: rng.pick(VARIANTS), start: rng.int(0, 104) };
  });

  useEffect(() => {
    const el = holder.current;
    if (!el || reduced) return;
    let raf = 0;
    let visible = false;
    const begin = performance.now();
    const tick = (now: number) => {
      if (visible) setTime((now - begin) / 1000);
      raf = requestAnimationFrame(tick);
    };
    const seen = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    seen.observe(el);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
    };
  }, [reduced]);

  const inks = inksFor(dark);
  // One numeral every 1.2 seconds, with a little settle at each: the crank is turned by hand.
  const steps = time / 1.2;
  const turns = start + Math.floor(steps) + Math.min(1, (steps % 1) * 2.2);
  return (
    <div ref={holder} style={{ position: "absolute", inset: 0 }}>
      <Stage
        inks={inks}
        dark={dark}
        viewBox={WINDOW}
        label="The gear machine turning on an open stage, the magician's silhouette in front of it."
        burst={{ x: 900, y: 520 }}
        burstTurn={time * 2}
        curtain={1}
        lighting={dark ? { kind: "spot", at: { x: 900, y: 560 }, radius: 520 } : { kind: "daylight" }}
        ribbon=""
        billing=""
        upstage={<GearMachine inks={inks} {...MACHINE} turns={turns} cutaway={1} />}
        performer={
          <g>
            <defs>
              <filter id="gr-silhouette">
                <feFlood floodColor={inks.ink} />
                <feComposite in2="SourceAlpha" operator="in" />
              </filter>
            </defs>
            <g filter="url(#gr-silhouette)">
              <Magician variant={variant} pose={breathe(POSES.present, time)} x={1330} y={700} scale={0.74} ink={inks.ink} />
            </g>
          </g>
        }
      />
    </div>
  );
}
