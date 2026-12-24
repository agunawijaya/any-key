import type { Oracle } from "..";
import { CALCULUS_ORACLES } from "./calculus";
import { INTEGRATION_ORACLES } from "./integration";
import { DIFFERENTIAL_EQUATIONS_ORACLES } from "./differential-equations";
import { FLUID_MECHANICS_ORACLES } from "./fluid-mechanics";
import { HEAT_TRANSFER_ORACLES } from "./heat-transfer";
import { MECHANICS_ORACLES } from "./mechanics";
import { LINEAR_ALGEBRA_PROBABILITY_ORACLES } from "./linear-algebra-probability";

/** University: every topic file's oracles, by generator id. */
export const UNIVERSITY_ORACLES: Record<string, Oracle> = { ...CALCULUS_ORACLES, ...INTEGRATION_ORACLES, ...DIFFERENTIAL_EQUATIONS_ORACLES, ...FLUID_MECHANICS_ORACLES, ...HEAT_TRANSFER_ORACLES, ...MECHANICS_ORACLES, ...LINEAR_ALGEBRA_PROBABILITY_ORACLES };
