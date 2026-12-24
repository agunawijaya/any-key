import type { Generator } from "../../types";
import { CALCULUS } from "./calculus";
import { INTEGRATION } from "./integration";
import { DIFFERENTIAL_EQUATIONS } from "./differential-equations";
import { FLUID_MECHANICS } from "./fluid-mechanics";
import { HEAT_TRANSFER } from "./heat-transfer";
import { MECHANICS } from "./mechanics";
import { LINEAR_ALGEBRA_PROBABILITY } from "./linear-algebra-probability";

/** University: every topic file's generators, in topic order. */
export const UNIVERSITY: Generator[] = [...CALCULUS, ...INTEGRATION, ...DIFFERENTIAL_EQUATIONS, ...FLUID_MECHANICS, ...HEAT_TRANSFER, ...MECHANICS, ...LINEAR_ALGEBRA_PROBABILITY];
