import type { Generator } from "../../types";
import { FRACTION_ADDING } from "./fractions-add";
import { FRACTIONS_TIMES } from "./fractions-times";

export const FRACTIONS_DECIMALS: Generator[] = [...FRACTION_ADDING, ...FRACTIONS_TIMES];
