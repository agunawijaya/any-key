import type { Oracle } from "..";
import { LINEAR_SIMULTANEOUS_ORACLES } from "./linear-simultaneous";
import { QUADRATICS_ORACLES } from "./quadratics";
import { EXPONENTIALS_ORACLES } from "./exponentials";
import { SEQUENCES_ORACLES } from "./sequences";
import { TRIGONOMETRY_ORACLES } from "./trigonometry";
import { CIRCLES_ORACLES } from "./circles";
import { SOLIDS_ORACLES } from "./solids";
import { COORDINATE_GEOMETRY_ORACLES } from "./coordinate-geometry";
import { VECTORS_ORACLES } from "./vectors";
import { KINEMATICS_ORACLES } from "./kinematics";
import { FORCES_ORACLES } from "./forces";
import { ENERGY_POWER_ORACLES } from "./energy-power";
import { HEAT_ORACLES } from "./heat";
import { WAVES_ORACLES } from "./waves";
import { ELECTRICITY_ORACLES } from "./electricity";
import { PROBABILITY_STATISTICS_ORACLES } from "./probability-statistics";

/** High School: every topic file's oracles, by generator id. */
export const HIGH_ORACLES: Record<string, Oracle> = { ...LINEAR_SIMULTANEOUS_ORACLES, ...QUADRATICS_ORACLES, ...EXPONENTIALS_ORACLES, ...SEQUENCES_ORACLES, ...TRIGONOMETRY_ORACLES, ...CIRCLES_ORACLES, ...SOLIDS_ORACLES, ...COORDINATE_GEOMETRY_ORACLES, ...VECTORS_ORACLES, ...KINEMATICS_ORACLES, ...FORCES_ORACLES, ...ENERGY_POWER_ORACLES, ...HEAT_ORACLES, ...WAVES_ORACLES, ...ELECTRICITY_ORACLES, ...PROBABILITY_STATISTICS_ORACLES };
