import type { CreatureId } from "@/lib/mugwump-co/creature";
import { HURKLE, MUGWUMP, hurkleColours, mugwumpColours, type CreatureColours, type Drawing } from "./creatures";
import { soilInks } from "./footsteps";
import { lanternInks } from "./lantern";
import { MUFFLE, ROOTLE, SNARK, SNARK_SQUINTING, muffleColours, rootleColours, snarkColours } from "./newcomers";
import type { FieldPalette } from "./palette";

/*
 * How the Field Guide draws each creature: its ink drawing, its colours on
 * the morning and the night page, how it shows itself when found, and the
 * ink its clues are written in on a safari's shared map (dark enough on
 * the morning paper to read). A new creature needs an entry here before
 * this world can show it.
 */

export type CreatureArt = {
  drawing: Drawing;
  /** How it looks when found: the snark squints in the light. */
  found?: Drawing;
  colours: (palette: FieldPalette) => CreatureColours;
  /** Pops up out of water or a burrow (clipped at the waterline), rather than standing on the page. */
  peeks: boolean;
  /** Dig a hole for it where it is found (the rootle brings its own molehill, the muffle its nest). */
  burrow: boolean;
  /** Its size in the margin and on the map, relative to the mugwump's. */
  marginScale: number;
  mapScale: number;
  caption: string;
  /** Its colour on a safari: rings, readings and its line in the notes. */
  ink: (palette: FieldPalette) => string;
};

const ART: Record<CreatureId, CreatureArt> = {
  mugwump: { drawing: MUGWUMP, colours: mugwumpColours, peeks: true, burrow: false, marginScale: 0.95, mapScale: 1, caption: "the mugwump: all ears, keeps in fours", ink: (p) => p.rings[0] },
  hurkle: { drawing: HURKLE, colours: hurkleColours, peeks: false, burrow: true, marginScale: 1.05, mapScale: 0.9, caption: "the hurkle: striped tail, never still", ink: (p) => p.accent },
  snark: { drawing: SNARK, found: SNARK_SQUINTING, colours: snarkColours, peeks: false, burrow: false, marginScale: 0.82, mapScale: 0.72, caption: "the snark: slinky, and squints at lanterns", ink: (p) => (p.night ? lanternInks(p).ring : "#8a5c12") },
  muffle: { drawing: MUFFLE, colours: muffleColours, peeks: false, burrow: false, marginScale: 1.05, mapScale: 0.95, caption: "the muffle: asleep, and warm as toast", ink: (p) => (p.night ? "#ffa45c" : "#a84b14") },
  rootle: { drawing: ROOTLE, colours: rootleColours, peeks: false, burrow: false, marginScale: 1, mapScale: 0.9, caption: "the rootle: velvet, spade-handed, star-nosed", ink: (p) => soilInks(p).line },
};

export const artFor = (creature: CreatureId): CreatureArt | undefined => ART[creature];
