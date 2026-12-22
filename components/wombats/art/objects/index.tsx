import { objectById, type IdleMotion } from "@/lib/wombats/objects";
import { CORE_OBJECTS } from "./core";
import { SET_A } from "./set-a";
import { SET_B } from "./set-b";
import type { ObjectArt } from "./types";
import styles from "./objects.module.css";

/*
 * Every object's drawing, by library id, and the sprite that places one on a
 * page with its idle motion. A thing the library doesn't know is drawn as the
 * gift box, its word on the tag.
 */

const ART: Record<string, ObjectArt> = { ...SET_A, ...SET_B, ...CORE_OBJECTS };

export const hasArt = (id: string) => id in ART;

export const drawnObjectIds = () => Object.keys(ART);

const IDLE_CLASS: Record<IdleMotion, string> = {
  bob: styles.bob,
  sway: styles.sway,
  wiggle: styles.wiggle,
  spin: styles.spin,
  blink: "",
  pulse: styles.pulse,
  hop: styles.hop,
  none: "",
};

type SpriteProps = {
  id: string;
  label?: string;
  x: number;
  y: number;
  /** Width of the drawn box in the page's units. */
  size: number;
  /** Staggers the idle motion so a row of wombats doesn't bob in step. */
  phase?: number;
  gone?: boolean;
  still?: boolean;
};

/** An object drawn at (x, y), its box `size` wide, standing on its ground line. */
export function ObjectSprite({ id, label, x, y, size, phase = 0, gone = false, still = false }: SpriteProps) {
  const Art = ART[id] ?? ART.gift;
  const idle = objectById(id)?.idle ?? "sway";
  const motion = still || gone ? "" : IDLE_CLASS[idle];
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 100 100" overflow="visible" className={`${styles.sprite} ${gone ? styles.gone : ""}`}>
      <g className={motion} style={{ animationDelay: `${-phase * 0.37}s` }}>
        <Art label={ART[id] ? label : (label ?? id)} />
      </g>
      {gone && <path d="M22 30l56 56M78 30L22 86" stroke="var(--wb-red)" strokeWidth={4} strokeLinecap="round" opacity={0.7} />}
    </svg>
  );
}
