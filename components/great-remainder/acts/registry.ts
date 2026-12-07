import type { ActEngine, ActId } from "@/lib/great-remainder/acts";
import { boomerangEngine } from "@/lib/great-remainder/boomerang";
import { liarEngine } from "@/lib/great-remainder/liar";
import { mindCardsEngine } from "@/lib/great-remainder/mind-cards";
import { twentyOneEngine } from "@/lib/great-remainder/twenty-one";
import { undoEngine } from "@/lib/great-remainder/undo";
import { BoomerangApprentice } from "./boomerang/BoomerangApprentice";
import { boomerangQuick } from "./boomerang/BoomerangQuick";
import { BoomerangReveal } from "./boomerang/BoomerangReveal";
import { BoomerangShow } from "./boomerang/BoomerangShow";
import { LiarApprentice } from "./liar/LiarApprentice";
import { liarQuick } from "./liar/LiarQuick";
import { LiarReveal } from "./liar/LiarReveal";
import { LiarShow } from "./liar/LiarShow";
import { MindCardsApprentice } from "./mind-cards/MindCardsApprentice";
import { mindCardsQuick } from "./mind-cards/MindCardsQuick";
import { MindCardsReveal } from "./mind-cards/MindCardsReveal";
import { MindCardsShow } from "./mind-cards/MindCardsShow";
import { TwentyOneApprentice } from "./twenty-one/TwentyOneApprentice";
import { TwentyOneReveal } from "./twenty-one/TwentyOneReveal";
import { TwentyOneShow } from "./twenty-one/TwentyOneShow";
import type { ActRegistry } from "./types";
import { UndoApprentice } from "./undo/UndoApprentice";
import { undoQuick } from "./undo/UndoQuick";
import { UndoReveal } from "./undo/UndoReveal";
import { UndoShow } from "./undo/UndoShow";

/*
 * The screens and engines of every act that is built. To add an act: write
 * its engine in lib/great-remainder/ (an ActEngine), mark it ready in ACTS,
 * and register its engine here and its Show, Reveal and Apprentice
 * components below. An act that can be asked as a quick question also
 * registers `quick` and gives its engine `speedExercise`; Speed Apprentice
 * then picks it up once the act is mastered.
 */

export const ACT_SCREENS: ActRegistry = {
  boomerang: { show: BoomerangShow, reveal: BoomerangReveal, apprentice: BoomerangApprentice, quick: boomerangQuick },
  "mind-cards": { show: MindCardsShow, reveal: MindCardsReveal, apprentice: MindCardsApprentice, quick: mindCardsQuick },
  "undo-machine": { show: UndoShow, reveal: UndoReveal, apprentice: UndoApprentice, quick: undoQuick },
  "twenty-one": { show: TwentyOneShow, reveal: TwentyOneReveal, apprentice: TwentyOneApprentice },
  "liars-gear": { show: LiarShow, reveal: LiarReveal, apprentice: LiarApprentice, quick: liarQuick },
};

export const ACT_ENGINES: Partial<Record<ActId, ActEngine<unknown, unknown>>> = {
  boomerang: boomerangEngine,
  "mind-cards": mindCardsEngine,
  "undo-machine": undoEngine,
  "twenty-one": twentyOneEngine,
  "liars-gear": liarEngine,
};
