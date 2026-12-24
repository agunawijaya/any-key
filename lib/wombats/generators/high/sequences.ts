import type { Generator } from "../../types";
import { arithmetic } from "./sequences-arithmetic";
import { compare } from "./sequences-compare";
import { geometric } from "./sequences-geometric";

export const SEQUENCES: Generator[] = [arithmetic, geometric, compare];
