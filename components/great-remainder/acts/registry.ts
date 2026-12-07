import { BoomerangApprentice } from "./boomerang/BoomerangApprentice";
import { BoomerangReveal } from "./boomerang/BoomerangReveal";
import { BoomerangShow } from "./boomerang/BoomerangShow";
import { LiarApprentice } from "./liar/LiarApprentice";
import { LiarReveal } from "./liar/LiarReveal";
import { LiarShow } from "./liar/LiarShow";
import type { ActRegistry } from "./types";

/*
 * The screens of every act that is built. To add an act: write its engine in
 * lib/great-remainder/ (an ActEngine), mark it ready in ACTS, and register
 * its Show, Reveal and Apprentice components here.
 */

export const ACT_SCREENS: ActRegistry = {
  boomerang: { show: BoomerangShow, reveal: BoomerangReveal, apprentice: BoomerangApprentice },
  "liars-gear": { show: LiarShow, reveal: LiarReveal, apprentice: LiarApprentice },
};
