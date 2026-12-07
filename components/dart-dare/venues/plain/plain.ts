import { FESTIVAL_DAY, FESTIVAL_NIGHT } from "../skins";
import type { Venue, VenueFrame } from "../venue";
import { OPENING } from "../../scene/layout";
import { vec } from "../../scene/camera";

/*
 * A bare room for the meter prototype: a wall, a floor and the board, so the
 * feel of the throw can be judged with nothing else to look at.
 */

export const plainVenue: Venue = {
  id: "plain",
  name: "Practice wall",
  blurb: "A bare wall for the meter lab.",
  skin: (dark) => (dark ? FESTIVAL_NIGHT : FESTIVAL_DAY),
  boardLight: ({ dark }) => (dark ? { spot: 0.7, sun: 0, ambient: 0.7, tint: "#fff1d6" } : { spot: 0, sun: 0.25, ambient: 1, tint: "#fffaf0" }),

  paintBehind({ ctx, camera, dark, paintSkyEffects }: VenueFrame) {
    const { width, height } = camera;
    const floor = camera.project(vec(0, 0, OPENING.back)).y;
    const wall = ctx.createLinearGradient(0, 0, 0, floor);
    wall.addColorStop(0, dark ? "#151827" : "#e9e4da");
    wall.addColorStop(1, dark ? "#1f2335" : "#f6f2ea");
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, width, floor);
    const ground = ctx.createLinearGradient(0, floor, 0, height);
    ground.addColorStop(0, dark ? "#0e101b" : "#d6cfc2");
    ground.addColorStop(1, dark ? "#07080e" : "#c4bcae");
    ctx.fillStyle = ground;
    ctx.fillRect(0, floor, width, height - floor);
    paintSkyEffects();
  },
  paintBooth() {},
  paintFront() {},
  react() {},
};
