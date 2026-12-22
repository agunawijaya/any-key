import type { Generator } from "../../types";
import { ANGLES } from "./angles";
import { AVERAGES_PROBABILITY } from "./averages-probability";
import { EQUATIONS } from "./equations";
import { NEGATIVE_NUMBERS } from "./negative-numbers";
import { PERCENTAGES } from "./percentages";
import { PERIMETER_AREA_VOLUME } from "./perimeter-area-volume";
import { PYTHAGORAS } from "./pythagoras";
import { RATIO } from "./ratio";
import { UNIT_CONVERSION } from "./unit-conversion";

/** Middle school: every topic file's generators, in topic order. */
export const MIDDLE: Generator[] = [...PERCENTAGES, ...RATIO, ...NEGATIVE_NUMBERS, ...EQUATIONS, ...PERIMETER_AREA_VOLUME, ...ANGLES, ...PYTHAGORAS, ...AVERAGES_PROBABILITY, ...UNIT_CONVERSION];
