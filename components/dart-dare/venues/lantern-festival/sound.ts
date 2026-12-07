import { beds, cheer, groan, thunk, whoosh, type Synth } from "../../sound";
import type { VenueSounds } from "../venue";

/*
 * The fair: a crowd's murmur under everything, a clatter and an "ooh" when a
 * dart misses, a bell and a cheer for the gold, fireworks by night or a
 * party horn by day for the win.
 */

function clatter(synth: Synth) {
  // The dart hits the frame, then the counter, and skitters.
  for (const [delay, pitch, level] of [
    [0, 2600, 0.25],
    [0.16, 3100, 0.18],
    [0.27, 2300, 0.12],
    [0.34, 2800, 0.08],
  ] as const) {
    synth.burst(delay, 0.05, "bandpass", pitch, pitch * 0.9, level, 6);
    synth.tone(delay, 0.08, pitch * 1.3, pitch * 1.1, level * 0.2, "square");
  }
  groan(synth);
}

function bell(synth: Synth) {
  for (const [ratio, level] of [
    [1, 0.2],
    [2.76, 0.07],
    [5.4, 0.04],
  ] as const) {
    synth.tone(0.02, 1.6, 880 * ratio, 870 * ratio, level);
  }
}

function fireworks(synth: Synth) {
  for (let i = 0; i < 10; i++) {
    const delay = 0.4 + i * 0.32 + Math.random() * 0.15;
    synth.tone(delay - 0.35, 0.35, 300, 1400, 0.03, "sine");
    synth.burst(delay, 0.5, "lowpass", 1600, 120, 0.4);
    for (let k = 0; k < 6; k++) synth.burst(delay + 0.2 + k * 0.07, 0.04, "highpass", 5000, 4000, 0.06);
  }
}

function horn(synth: Synth) {
  synth.tone(0, 0.5, 520, 560, 0.08, "sawtooth");
  synth.tone(0.55, 0.7, 560, 700, 0.08, "sawtooth");
}

export const festivalSounds: VenueSounds = {
  bed: (synth) => beds(synth.noiseLoop("bandpass", 420, 0.7, 0.035)),
  release: (synth) => whoosh(synth),
  thunk: (synth, points) => thunk(synth, points),
  miss: clatter,
  bullseye(synth) {
    bell(synth);
    cheer(synth);
  },
  win(synth, dark) {
    cheer(synth, 1.4);
    if (dark) fireworks(synth);
    else horn(synth);
  },
};
