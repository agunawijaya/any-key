import type { Generator } from "../../types";
import { LINES_MEET } from "./coordinate-crossing";
import { LINE_EQUATION } from "./coordinate-lines";
import { TWO_POINTS } from "./coordinate-points";

export const COORDINATE_GEOMETRY: Generator[] = [TWO_POINTS, LINE_EQUATION, LINES_MEET];
