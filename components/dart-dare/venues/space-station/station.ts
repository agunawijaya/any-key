import type { Camera } from "../../scene/camera";
import type { Venue, VenueFrame } from "../venue";
import { glow, type Ctx } from "../paint";
import { paintBulkhead } from "./bulkhead";
import { paintCables, paintRails, paintTether } from "./cables";
import { paintModuleWalls, paintWindowRing, type ModuleMood } from "./cupola";
import { paintOutside } from "./earth";
import { paintFloatingScraps, paintPip } from "./mascot";
import { DAY, NIGHT, STATION_DAY, STATION_NIGHT } from "./palette";
import { stationSounds } from "./sound";

/*
 * The Space Station: an observation dome in orbit. The target is strapped
 * to a padded bulkhead in the middle of a ring of windows, with the Earth
 * turning below. Nothing here has weight: the dart drifts on a lazy arc, a
 * miss pings off the padding and floats away, and the win sends the crew's
 * plush tumbling past the glass.
 */

const moodOf = (frame: VenueFrame): ModuleMood => ({ dark: frame.dark, time: frame.time, dpr: frame.dpr, reducedMotion: frame.reducedMotion });

/** Sun pouring in through the upper windows by day; deep, cool corners by night. */
function paintGrade(ctx: Ctx, camera: Camera, dark: boolean) {
  const { width, height } = camera;
  if (!dark) glow(ctx, width * 0.86, height * 0.05, height * 0.9, "255,244,220", 0.16);
  const v = ctx.createRadialGradient(width / 2, height * 0.55, height * 0.35, width / 2, height * 0.55, height * 1.1);
  v.addColorStop(0, "rgba(2,4,12,0)");
  v.addColorStop(1, dark ? "rgba(2,4,12,0.6)" : "rgba(10,20,40,0.25)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, width, height);
}

export const spaceStation: Venue = {
  id: "space-station",
  name: "Space Station",
  blurb: "An observation dome in orbit, the Earth turning below. Nothing here has weight.",
  motion: { miss: "drift", float: 0.32 },
  sounds: stationSounds,
  skin: (dark) => (dark ? STATION_NIGHT : STATION_DAY),
  boardLight: (frame) =>
    frame.dark ? { spot: 0.85, sun: 0, ambient: 0.55, tint: "#d4e6ff" } : { spot: 0, sun: 0.45, ambient: 1, tint: "#f6f9ff" },

  paintBehind(frame) {
    const { ctx, camera } = frame;
    const pal = frame.dark ? NIGHT : DAY;
    const mood = moodOf(frame);
    paintModuleWalls(ctx, camera, pal, mood);
    paintWindowRing(ctx, camera, pal, mood, () => {
      paintOutside(ctx, camera, pal, mood);
      frame.paintSkyEffects();
    });
    paintBulkhead(ctx, camera, pal, { ...mood, sinceBullseye: frame.since.bullseye, winnerColour: frame.winnerColour, winAge: frame.winAge });
    paintRails(ctx, camera, pal, mood);
  },

  paintBooth(frame) {
    const { ctx, camera } = frame;
    const mood = moodOf(frame);
    paintCables(ctx, camera, mood);
    const win = { ...mood, winAge: frame.winAge, winnerColour: frame.winnerColour };
    paintFloatingScraps(ctx, camera, win);
    paintPip(ctx, camera, win);
  },

  paintFront(frame) {
    const { ctx, camera } = frame;
    paintTether(ctx, camera, moodOf(frame));
    paintGrade(ctx, camera, frame.dark);
  },

  // Everything here reacts through the frame's clocks: the status lights, Pip and the scraps need no spawned effects.
  react() {},
};
