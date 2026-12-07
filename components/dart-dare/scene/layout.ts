import { vec } from "./camera";

/*
 * Where things stand in every venue, in metres. Venues dress the space
 * around these points; they never move them, so a throw looks the same
 * distance and the same size wherever it is thrown. The target is a big
 * fairground board, wider than a pub's, so it holds the frame from four
 * metres away with room above it for the venue's sign and sky.
 */

/** The thrower's eyes, and where they look while aiming. */
export const EYE = vec(0, 1.55, 0);
export const LOOK = vec(0, 2.42, 4.3);
export const FOV = (58 * Math.PI) / 180;

/** The board's centre and radius (the outer edge of the 10 ring). It faces the thrower. */
export const BOARD_CENTRE = vec(0, 1.98, 4.3);
export const BOARD_RADIUS = 0.72;

/** Where the dart leaves the hand. */
export const RELEASE_POINT = vec(0.24, 1.4, 0.55);

/** The booth's opening: the venue frames this box (x from -half to half, floor to top, front to back wall). */
export const OPENING = { halfWidth: 2.05, top: 3.1, front: 3.65, back: 4.36, counter: 1.0 };
