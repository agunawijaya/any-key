import type { Generator } from "../../types";
import { ANGLES } from "./angles";
import { AVERAGES_PROBABILITY } from "./averages-probability";
import { EQUATIONS } from "./equations";
import { FRACTIONS_DECIMALS } from "./fractions-decimals";
import { NEGATIVE_NUMBERS } from "./negative-numbers";
import { PERCENTAGES } from "./percentages";
import { PERIMETER_AREA_VOLUME } from "./perimeter-area-volume";
import { PYTHAGORAS } from "./pythagoras";
import { RATIO } from "./ratio";
import { SIMILAR_SHAPES } from "./similar-shapes";
import { UNIT_CONVERSION } from "./unit-conversion";

/** Middle school: every topic file's generators, in topic order. */
export const MIDDLE: Generator[] = [...FRACTIONS_DECIMALS, ...PERCENTAGES, ...RATIO, ...NEGATIVE_NUMBERS, ...EQUATIONS, ...PERIMETER_AREA_VOLUME, ...ANGLES, ...PYTHAGORAS, ...SIMILAR_SHAPES, ...AVERAGES_PROBABILITY, ...UNIT_CONVERSION];
