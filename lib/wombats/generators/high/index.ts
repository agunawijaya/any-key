import type { Generator } from "../../types";
import { LINEAR_SIMULTANEOUS } from "./linear-simultaneous";
import { QUADRATICS } from "./quadratics";
import { EXPONENTIALS } from "./exponentials";
import { SEQUENCES } from "./sequences";
import { TRIGONOMETRY } from "./trigonometry";
import { CIRCLES } from "./circles";
import { SOLIDS } from "./solids";
import { COORDINATE_GEOMETRY } from "./coordinate-geometry";
import { VECTORS } from "./vectors";
import { KINEMATICS } from "./kinematics";
import { FORCES } from "./forces";
import { ENERGY_POWER } from "./energy-power";
import { HEAT } from "./heat";
import { WAVES } from "./waves";
import { ELECTRICITY } from "./electricity";
import { PROBABILITY_STATISTICS } from "./probability-statistics";

/** High School: every topic file's generators, in topic order. */
export const HIGH: Generator[] = [...LINEAR_SIMULTANEOUS, ...QUADRATICS, ...EXPONENTIALS, ...SEQUENCES, ...TRIGONOMETRY, ...CIRCLES, ...SOLIDS, ...COORDINATE_GEOMETRY, ...VECTORS, ...KINEMATICS, ...FORCES, ...ENERGY_POWER, ...HEAT, ...WAVES, ...ELECTRICITY, ...PROBABILITY_STATISTICS];
