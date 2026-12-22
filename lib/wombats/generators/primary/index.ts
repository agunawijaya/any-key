import type { Generator } from "../../types";
import { FOUR_OPERATIONS } from "./four-operations";
import { SIMPLE_FRACTIONS } from "./fractions-simple";
import { MEASURING } from "./measuring";
import { MONEY } from "./money";
import { PATTERNS } from "./patterns";
import { PLACE_VALUE } from "./place-value";
import { SHARING_GROUPING } from "./sharing-grouping";
import { TIME } from "./time";

/** Primary school: every topic file's generators, in topic order. */
export const PRIMARY: Generator[] = [...FOUR_OPERATIONS, ...PLACE_VALUE, ...MONEY, ...TIME, ...SIMPLE_FRACTIONS, ...MEASURING, ...SHARING_GROUPING, ...PATTERNS];
