import { BrassBackdrop } from "./brass/Backdrop";
import { BrassBoard, brassAnimating } from "./brass/BrassBoard";
import { LanternBackdrop } from "./lanterns/Backdrop";
import { LanternBoard, lanternsAnimating } from "./lanterns/LanternBoard";
import { NeonBackdrop } from "./neon/Backdrop";
import { SeaBackdrop } from "./sea/Backdrop";
import { SeaBoard, seaAnimating } from "./sea/SeaBoard";
import { neonAnimating, NeonBoard } from "./neon/NeonBoard";
import type { StyleEntry, StyleId } from "./style";

/*
 * Every style the player can choose in Settings. A style without a Board
 * shows in the list greyed out, as coming.
 */

export const STYLES: StyleEntry[] = [
  { id: "brass", name: "Brass Switchboard", blurb: "Walnut, brass levers and filament lamps, with the wiring behind frosted glass.", Board: BrassBoard, Backdrop: BrassBackdrop, animating: brassAnimating },
  { id: "neon", name: "Neon Tubes", blurb: "Hand-bent tubes on a brick wall that buzz on as they light; by night a wet floor holds their glow.", Board: NeonBoard, Backdrop: NeonBackdrop, animating: neonAnimating },
  { id: "lanterns", name: "Paper Lanterns", blurb: "A festival garden: paper lanterns on strings, tied together with red thread as you find the wiring.", Board: LanternBoard, Backdrop: LanternBackdrop, animating: lanternsAnimating },
  { id: "glow-sea", name: "Glow Sea", blurb: "Jellyfish that glow and pulse in the sea, joined by trails of light; something deeper hides in the dark.", Board: SeaBoard, Backdrop: SeaBackdrop, animating: seaAnimating },
];

/** The chosen style if it is ready, otherwise the Brass Switchboard. */
export type ReadyStyle = StyleEntry & { Board: NonNullable<StyleEntry["Board"]>; Backdrop: NonNullable<StyleEntry["Backdrop"]> };

export function styleEntry(id: StyleId): ReadyStyle {
  return (STYLES.find((s) => s.id === id && s.Board) ?? STYLES[0]) as ReadyStyle;
}
