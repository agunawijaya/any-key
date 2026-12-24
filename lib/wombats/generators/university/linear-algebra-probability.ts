import type { Generator } from "../../types";
import { THREE_UNKNOWNS } from "./la-three-unknowns";
import { COUNTING_CHANCES } from "./prob-counting";
import { NORMAL_DISTRIBUTION } from "./prob-normal";

export const LINEAR_ALGEBRA_PROBABILITY: Generator[] = [THREE_UNKNOWNS, NORMAL_DISTRIBUTION, COUNTING_CHANCES];
