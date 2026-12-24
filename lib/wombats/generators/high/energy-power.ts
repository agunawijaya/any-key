import type { Generator } from "../../types";
import { EFFICIENCY_COST } from "./efficiency-cost";
import { ENERGY_CHANGES } from "./energy-changes";
import { WORK_POWER } from "./work-power";

export const ENERGY_POWER: Generator[] = [ENERGY_CHANGES, WORK_POWER, EFFICIENCY_COST];
