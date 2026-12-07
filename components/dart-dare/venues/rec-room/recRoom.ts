import { vec } from "../../scene/camera";
import { BOARD_CENTRE } from "../../scene/layout";
import type { Venue, VenueFrame } from "../venue";
import { paintBanner } from "./banner";
import { paintComputer } from "./computer";
import { paintConsole } from "./console";
import { paintCorkBoard } from "./corkBoard";
import { paintBeanbag, paintHangingPlant, paintRug, paintSwagLamp } from "./decor";
import { paintLamp, paintLampPool } from "./lamp";
import { paintLavaLamp } from "./lavaLamp";
import { paintGrade, paintSunShaft } from "./light";
import { DAY, NIGHT, REC_ROOM_DAY, REC_ROOM_NIGHT } from "./palette";
import { recRoomSounds } from "./sound";
import { paintCeiling, paintWalls, paintWindow, type RoomMood } from "./room";

/*
 * The 1978 Rec Room: a basement with walnut panelling, a beamed ceiling and
 * a window up by the lawn. The target hangs on the family's cork board. By
 * day the afternoon sun comes in at a slant; by night a desk lamp, the green
 * screen and the lava lamp light the game. A miss sticks in the panelling
 * and jolts the record player.
 */

const moodOf = (frame: VenueFrame): RoomMood => ({ dark: frame.dark, time: frame.time, dpr: frame.dpr, reducedMotion: frame.reducedMotion });

const PARTY = ["#d9592b", "#f2b33d", "#5f7a2e", "#2f6fb5", "#e8607a", "#f6eedc"];

export const recRoom: Venue = {
  id: "rec-room",
  name: "1978 Rec Room",
  blurb: "A panelled basement with a green-screen computer in the corner. Misses stick in the wall.",
  motion: { miss: "stick", float: 0 },
  sounds: recRoomSounds,
  skin: (dark) => (dark ? REC_ROOM_NIGHT : REC_ROOM_DAY),
  boardLight: (frame) =>
    frame.dark ? { spot: 1, sun: 0, ambient: 0.52, tint: "#ffd49a" } : { spot: 0, sun: 0.55, ambient: 0.95, tint: "#ffe6c0" },

  paintBehind(frame) {
    const { ctx, camera } = frame;
    const pal = frame.dark ? NIGHT : DAY;
    const mood = moodOf(frame);
    paintCeiling(ctx, camera, pal, mood);
    paintWalls(ctx, camera, pal, mood);
    paintWindow(ctx, camera, pal, mood);
    frame.paintSkyEffects();
    paintRug(ctx, camera, pal, mood);
    paintCorkBoard(ctx, camera, pal, mood);
    paintLampPool(ctx, camera, mood);
  },

  paintBooth(frame) {
    const { ctx, camera } = frame;
    const pal = frame.dark ? NIGHT : DAY;
    const mood = moodOf(frame);
    paintBanner(ctx, camera, { ...mood, winAge: frame.winAge, winnerColour: frame.winnerColour });
    paintConsole(ctx, camera, pal, { ...mood, sinceMiss: frame.since.miss });
    paintLavaLamp(ctx, camera, { ...mood, winAge: frame.winAge });
    paintBeanbag(ctx, camera, pal, mood);
    paintLamp(ctx, camera, mood);
    paintHangingPlant(ctx, camera, mood);
    paintSwagLamp(ctx, camera, mood);
    paintComputer(ctx, camera, pal, { ...mood, sinceBullseye: frame.since.bullseye, winAge: frame.winAge });
  },

  paintFront(frame) {
    const { ctx, camera } = frame;
    const mood = moodOf(frame);
    if (!frame.dark) paintSunShaft(ctx, camera, mood);
    paintGrade(ctx, camera, mood);
  },

  react(event, effects, rng) {
    if (event.kind === "bullseye") {
      effects.confettiBurst(event.at, rng, PARTY, 70, 0.8);
    } else if (event.kind === "win") {
      // Party poppers from both sides of the room, and streamers off the beam.
      for (const side of [-1, 1]) effects.confettiBurst(vec(side * 1.9, 1.2, 3.4), rng, [...PARTY, event.colour], 90, 1.1);
      effects.streamerFall(vec(BOARD_CENTRE.x, 3.3, 3.6), 4.5, rng, [...PARTY, event.colour], 18);
    }
  },
};
