import type { Generator } from "../../types";
import { SECTORS } from "./circles-arcs";
import { CHORDS } from "./circles-chords";
import { WHEELS } from "./circles-wheels";

/** High School circles: arcs and sectors, chords and segments, turning wheels. */
export const CIRCLES: Generator[] = [...SECTORS, ...CHORDS, ...WHEELS];
