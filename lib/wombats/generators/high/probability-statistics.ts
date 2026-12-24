import type { Generator } from "../../types";
import { COMBINED_EVENTS } from "./probability-combined";
import { EXPECTATION } from "./probability-expectation";
import { SPREAD } from "./probability-spread";

export const PROBABILITY_STATISTICS: Generator[] = [...COMBINED_EVENTS, ...SPREAD, ...EXPECTATION];
