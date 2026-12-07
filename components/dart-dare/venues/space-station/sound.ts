import { beds, cheer, thunk, whoosh, type Synth } from "../../sound";
import type { VenueSounds } from "../venue";

/*
 * The dome in orbit: the air handlers' hum, fans hissing, now and then a
 * soft double beep from a panel. Darts go in with a muffled thud; a miss
 * pings off the bulkhead's metal edge and then there is only the hum. A
 * bullseye rings a soft chime round the status lights; the win, a longer
 * chime and the crew cheering over the intercom.
 */

/** Two soft beeps from a panel somewhere, every few seconds while the bed plays. */
function panelBeeps(synth: Synth) {
  const id = window.setInterval(() => {
    synth.tone(0, 0.08, 1318, 1318, 0.018);
    synth.tone(0.12, 0.08, 1760, 1760, 0.014);
  }, 6400);
  return { stop: () => window.clearInterval(id) };
}

/** Notes rising through a chord, each ringing on: the status ring's chime. */
function chime(synth: Synth, notes: number[], level: number, gap = 0.09) {
  notes.forEach((f, i) => {
    synth.tone(i * gap, 1.8, f, f * 0.998, level);
    synth.tone(i * gap, 1.2, f * 2, f * 2, level * 0.25);
  });
}

function ping(synth: Synth) {
  synth.tone(0, 1.1, 2400, 2392, 0.1);
  synth.tone(0, 0.7, 2400 * 2.41, 2400 * 2.4, 0.03);
  synth.burst(0, 0.03, "highpass", 5000, 4000, 0.08);
}

export const stationSounds: VenueSounds = {
  bed: (synth) =>
    beds(
      synth.noiseLoop("lowpass", 160, 0.8, 0.05),
      synth.noiseLoop("bandpass", 900, 0.5, 0.012),
      synth.toneLoop(120, 0.006),
      panelBeeps(synth),
    ),
  // The air is thin on noise up here: a softer, lower rush.
  release: (synth) => whoosh(synth, 0.12, 0.8),
  thunk: (synth, points) => thunk(synth, points, 1),
  miss: ping,
  bullseye: (synth) => chime(synth, [784, 988, 1175, 1568], 0.06),
  win(synth) {
    chime(synth, [523, 659, 784, 1046, 1318, 1568], 0.06, 0.12);
    cheer(synth, 0.6);
  },
};
