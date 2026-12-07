import type { CreatureId } from "@/lib/mugwump-co/creature";
import { HURKLE, MUGWUMP, hurkleColours, mugwumpColours, type CreatureColours, type Drawing } from "./creatures";
import type { FieldPalette } from "./palette";

/*
 * How the Field Guide draws each creature: its ink drawing, its colours on
 * the morning and the night page, and how it shows itself when found. A new
 * creature needs an entry here before this world can show it.
 */

export type CreatureArt = {
  drawing: Drawing;
  colours: (palette: FieldPalette) => CreatureColours;
  /** Pops up out of water or a burrow (clipped at the waterline), rather than standing on the page. */
  peeks: boolean;
  /** Its size in the margin and on the map, relative to the mugwump's. */
  marginScale: number;
  mapScale: number;
  caption: string;
};

const ART: Record<CreatureId, CreatureArt> = {
  mugwump: { drawing: MUGWUMP, colours: mugwumpColours, peeks: true, marginScale: 0.95, mapScale: 1, caption: "the mugwump: all ears, keeps in fours" },
  hurkle: { drawing: HURKLE, colours: hurkleColours, peeks: false, marginScale: 1.05, mapScale: 0.9, caption: "the hurkle: striped tail, never still" },
};

export const artFor = (creature: CreatureId): CreatureArt | undefined => ART[creature];
