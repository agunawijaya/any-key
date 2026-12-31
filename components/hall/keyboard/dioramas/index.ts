import type { Diorama } from "../sculpt";
import { bopBox } from "./bopBox";
import { dartDare } from "./dartDare";
import { dontCrater } from "./dontCrater";
import { fiveTanks } from "./fiveTanks";
import { flipwire } from "./flipwire";
import { greatRemainder } from "./greatRemainder";
import { holdTheHill } from "./holdTheHill";
import { mugwumpCo } from "./mugwumpCo";
import { outtaHere } from "./outtaHere";
import { overShort } from "./overShort";
import { paneAndSimple } from "./paneAndSimple";
import { sameTrickTwice } from "./sameTrickTwice";
import { solYSombra } from "./solYSombra";
import { stickler } from "./stickler";
import { tenTurns } from "./tenTurns";
import { twoHumps } from "./twoHumps";
import { wombats } from "./wombats";

/** The little scene on top of each game's key, by game id. A game without one wears its emblem instead. */
export const DIORAMAS: Record<string, () => Diorama> = {
  music: bopBox,
  "two-humps": twoHumps,
  "five-tanks": fiveTanks,
  "pane-and-simple": paneAndSimple,
  "ten-turns": tenTurns,
  "dart-dare": dartDare,
  "over-short": overShort,
  wombats,
  "long-memory": sameTrickTwice,
  "sol-y-sombra": solYSombra,
  escape: outtaHere,
  "23mtch": stickler,
  flipwire,
  "great-remainder": greatRemainder,
  "hold-the-hill": holdTheHill,
  lander: dontCrater,
  "mugwump-co": mugwumpCo,
};
