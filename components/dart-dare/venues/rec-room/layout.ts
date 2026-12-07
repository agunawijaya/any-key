import { OPENING } from "../../scene/layout";

/*
 * Where the rec room's things stand, in the scene's metres (x right, y up,
 * z away from the thrower). The board hangs where it hangs in every venue;
 * the room is built around it. The thrower's eye is 1.55 m up and the frame
 * looks a little upwards, so the floor never shows: everything worth seeing
 * sits on the wall, the console, the desk or hangs from the ceiling.
 */

export const ROOM = { left: -3.1, right: 3.4, ceiling: 3.45, wall: OPENING.back, near: 1.1 };

/** The cork board the target hangs on. */
export const CORK = { x0: -1.5, x1: 1.5, y0: 0.96, y1: 2.98, z: OPENING.back - 0.025, frame: 0.07 };

/** The small window high in the back wall, at ground level outside. */
export const WINDOW = { x0: -2.72, x1: -1.82, y0: 2.86, y1: 3.3, depth: 0.14 };

/** The long hi-fi console under the cork board. */
export const CONSOLE = { x0: -1.72, x1: 1.72, top: 0.8, front: 3.9, back: OPENING.back - 0.02 };

/** The desk in the left corner with the computer on it. */
export const DESK = { x0: ROOM.left, x1: -1.92, top: 0.74, front: 3.15, back: OPENING.back };

/** The shag rug hung on the wall to the right of the cork. */
export const RUG = { x0: 1.82, x1: 2.98, y0: 1.18, y1: 2.5 };
