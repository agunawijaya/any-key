import type { Generator } from "../../types";
import { COMPOSITE } from "./solids-composite";
import { CONES_AND_SPHERES } from "./solids-cones-spheres";
import { CYLINDERS } from "./solids-cylinders";

export const SOLIDS: Generator[] = [...CYLINDERS, ...CONES_AND_SPHERES, ...COMPOSITE];
