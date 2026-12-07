import { beds, cheer, groan, thunk, whoosh, type Synth } from "../../sound";
import type { VenueSounds } from "../venue";

/*
 * The basement: room tone, a record crackling on the console and the tube's
 * thin whine under it all. Darts go into cork with a soft thud; a miss
 * knocks into the panelling and makes the needle jump. A bullseye gets a
 * beep from the computer and the family's cheer; the win, the printer
 * chattering out its banner and two party poppers.
 */

/** A knuckle on hollow panelling: a woody knock with a short ring. */
function knock(synth: Synth) {
  synth.tone(0, 0.14, 230, 120, 0.5, "triangle");
  synth.tone(0, 0.09, 520, 380, 0.12, "triangle");
  synth.burst(0, 0.08, "lowpass", 1800, 300, 0.3);
}

/** The stylus skidding across a groove or two. */
function skip(synth: Synth) {
  synth.burst(0.06, 0.05, "highpass", 2500, 6000, 0.12, 0.8);
  synth.tone(0.06, 0.07, 1400, 420, 0.03, "sawtooth");
  synth.burst(0.16, 0.03, "bandpass", 3200, 3000, 0.1, 3);
}

/** The 1978 computer's beep, up a fifth. */
function beep(synth: Synth) {
  synth.tone(0.05, 0.12, 1046, 1046, 0.05, "square");
  synth.tone(0.19, 0.2, 1568, 1568, 0.05, "square");
}

/** A dot-matrix printer: bursts of needle chatter, a line at a time, with the carriage returning between. */
function printer(synth: Synth) {
  for (let line = 0; line < 4; line++) {
    const start = 0.15 + line * 0.42;
    for (let k = 0; k < 9; k++) synth.burst(start + k * 0.028, 0.02, "bandpass", 2600, 2400, 0.07, 4);
    synth.burst(start + 0.3, 0.09, "lowpass", 600, 300, 0.05);
  }
}

function popper(synth: Synth, delay: number) {
  synth.burst(delay, 0.12, "lowpass", 3000, 400, 0.4);
  synth.burst(delay + 0.02, 0.5, "highpass", 6000, 3000, 0.04);
}

export const recRoomSounds: VenueSounds = {
  bed: (synth) =>
    beds(
      synth.noiseLoop("lowpass", 240, 0.7, 0.022),
      synth.noiseLoop("highpass", 1400, 0.5, 0.06, true),
      // The line whine of an old picture tube: very high and very quiet.
      synth.toneLoop(15734, 0.0025),
    ),
  release: (synth) => whoosh(synth, 0.18),
  // Cork is softer than the fair's lacquer: less click on top.
  thunk: (synth, points) => thunk(synth, points, 0.5),
  miss(synth) {
    knock(synth);
    skip(synth);
    groan(synth, 0.25, 0.6);
  },
  bullseye(synth) {
    beep(synth);
    cheer(synth, 0.7);
  },
  win(synth) {
    printer(synth);
    popper(synth, 0.05);
    popper(synth, 0.3);
    cheer(synth, 1.2);
  },
};
