import type { Prop } from "@/lib/wombats/types";
import { PROPS_A } from "./set-a";
import { PROPS_B } from "./set-b";
import { PROPS_C } from "./set-c";
import { PROPS_D } from "./set-d";

/*
 * Every prop's drawing, by kind, and the piece that places one in a story
 * picture. A prop without a drawing yet draws nothing, so a missing one shows
 * up in the lab rather than as a broken page.
 */

const ART = { ...PROPS_A, ...PROPS_B, ...PROPS_C, ...PROPS_D };

export const hasPropArt = (kind: Prop["kind"]) => kind in ART;

export const PROP_W = 300;
export const PROP_H = 200;

/** A prop drawn with its 300 × 200 box at (x, y), `width` wide. */
export function PropSprite({ prop, x, y, width }: { prop: Prop; x: number; y: number; width: number }) {
  const Art = ART[prop.kind];
  if (!Art) return null;
  return (
    <svg x={x} y={y} width={width} height={(width * PROP_H) / PROP_W} viewBox={`0 0 ${PROP_W} ${PROP_H}`} overflow="visible">
      <Art label={prop.label} />
    </svg>
  );
}
