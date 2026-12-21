import type { MatadorColours } from "../../render/matadorFigure";

import type { Role } from "@/lib/sol-y-sombra/rig/torero";

/*
 * Costumes for everyone who isn't the matador (he wears the palette's own
 * suit of lights): the two men of his crew in suits embroidered in silver,
 * and admirers from the stands in shirtsleeves; the raseteur and the
 * tourneur of the Course Camarguaise in white from head to foot; the
 * recortador in a white shirt and dark trousers. Everyone in shirtsleeves
 * goes bareheaded.
 */

export const CREW_DRESS: Partial<MatadorColours>[] = [
  { suit: "#20463c", jacket: "#20463c", gold: "#d5d7dc", stocking: "#f0b3c0" },
  { suit: "#4a2340", jacket: "#4a2340", gold: "#d5d7dc", stocking: "#f0b3c0" },
  { suit: "#2d2a33", jacket: "#f3ece0", gold: "#a8302a", stocking: "#2d2a33", slipper: "#3a2a20", shirt: "#f3ece0", tie: "#f3ece0" },
  { suit: "#5a4632", jacket: "#e9dcc0", gold: "#2c4b86", stocking: "#5a4632", slipper: "#2a1d16", shirt: "#e9dcc0", tie: "#e9dcc0" },
];

/** White, shirt to shoes, as the Camargue's raseteurs and tourneurs wear it. */
const ALL_WHITE: Partial<MatadorColours> = { suit: "#f1ede4", jacket: "#f4f1ea", shirt: "#f4f1ea", tie: "#f4f1ea", gold: "#d9d2c3", stocking: "#f1ede4", slipper: "#ece8df" };

/** What someone wears for their part, or nothing for the palette's own suit of lights (the matador). */
/** The same objects every time: a 3D figure is sculpted again only when its dress changes. */
const TOURNEUR: Partial<MatadorColours> = { ...ALL_WHITE, suit: "#e8e3d8", stocking: "#e8e3d8" };
const RECORTADOR: Partial<MatadorColours> = { suit: "#27324a", jacket: "#f4f1ea", shirt: "#f4f1ea", tie: "#f4f1ea", gold: "#27324a", stocking: "#27324a", slipper: "#ece8df" };

export function dressFor(role: Role, crewIndex: number): Partial<MatadorColours> | undefined {
  switch (role) {
    case "matador":
      return undefined;
    case "crew":
      return CREW_DRESS[crewIndex];
    case "raseteur":
      return ALL_WHITE;
    case "tourneur":
      return TOURNEUR;
    case "recortador":
      return RECORTADOR;
  }
}
