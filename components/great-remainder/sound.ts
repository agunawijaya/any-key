"use client";

import { effectsBus } from "@/lib/kit/sound";

/*
 * The theatre's sounds, all synthesised: no samples. A drum roll is a fast
 * train of noise taps through a tom-like band-pass; the cymbal is bright
 * noise with a long tail; a gear tick is a short click whose pitch falls as
 * the gear grows, so the 3-gear chirps and the 13-gear clunks; the crowd is
 * shaped noise, filtered like many voices at once.
 *
 * Everything runs into the kit's effects bus, so the top bar's mute and the
 * volume slider govern it. The bus is opened on the first sound, which
 * always follows a click or a key.
 */

let bus: { ctx: AudioContext; out: GainNode } | null = null;
let noise: AudioBuffer | null = null;

function audio() {
  bus ??= effectsBus(0.7);
  return bus;
}

function noiseBuffer(ctx: AudioContext) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noise;
}

/** A burst of filtered noise with an attack and a decay, starting `at` seconds from now. */
function noiseHit(opts: { at?: number; type: BiquadFilterType; freq: number; q?: number; level: number; attack?: number; decay: number; sweepTo?: number }) {
  const { ctx, out } = audio();
  const t = ctx.currentTime + (opts.at ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = opts.type;
  filter.frequency.setValueAtTime(opts.freq, t);
  if (opts.sweepTo) filter.frequency.exponentialRampToValueAtTime(opts.sweepTo, t + opts.decay);
  filter.Q.value = opts.q ?? 1;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(opts.level, t + (opts.attack ?? 0.004));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + (opts.attack ?? 0.004) + opts.decay);
  src.connect(filter).connect(gain).connect(out);
  src.start(t, Math.random());
  src.stop(t + (opts.attack ?? 0.004) + opts.decay + 0.05);
}

function tone(opts: { at?: number; freq: number; to?: number; type?: OscillatorType; level: number; decay: number; attack?: number }) {
  const { ctx, out } = audio();
  const t = ctx.currentTime + (opts.at ?? 0);
  const osc = ctx.createOscillator();
  osc.type = opts.type ?? "sine";
  osc.frequency.setValueAtTime(opts.freq, t);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + opts.decay);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(opts.level, t + (opts.attack ?? 0.005));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + (opts.attack ?? 0.005) + opts.decay);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + (opts.attack ?? 0.005) + opts.decay + 0.05);
}

const safely =
  <A extends unknown[]>(play: (...args: A) => void) =>
  (...args: A) => {
    try {
      play(...args);
    } catch {
      // No audio on this device, or the browser refused it: the show goes on silently.
    }
  };

export const sfx = {
  /** One tooth's click; bigger gears are lower. */
  tick: safely((cycle: number) => {
    const freq = 2600 / Math.sqrt(cycle);
    tone({ freq, to: freq * 0.7, type: "triangle", level: 0.16, decay: 0.05, attack: 0.001 });
    noiseHit({ type: "highpass", freq: 3000, level: 0.05, decay: 0.03 });
  }),

  /** The snare roll before a reveal, `seconds` long, swelling. */
  drumRoll: safely((seconds: number) => {
    const taps = Math.floor(seconds * 26);
    for (let i = 0; i < taps; i++) {
      const swell = 0.06 + 0.22 * (i / taps);
      noiseHit({ at: i / 26, type: "bandpass", freq: 1900, q: 0.8, level: swell, decay: 0.06 });
      noiseHit({ at: i / 26, type: "lowpass", freq: 220, level: swell * 0.5, decay: 0.05 });
    }
  }),

  /** The crash at the end of the roll. */
  cymbal: safely((at: number = 0) => {
    noiseHit({ at, type: "highpass", freq: 5200, level: 0.32, decay: 1.8, attack: 0.002 });
    noiseHit({ at, type: "bandpass", freq: 8000, q: 0.6, level: 0.18, decay: 2.4 });
    tone({ at, freq: 90, to: 55, level: 0.3, decay: 0.3 });
  }),

  /** The number flying out: a rising whoosh. */
  whoosh: safely((seconds: number = 1.1) => {
    noiseHit({ type: "bandpass", freq: 400, sweepTo: 2600, q: 1.4, level: 0.22, attack: seconds * 0.6, decay: seconds * 0.4 });
  }),

  /** Caught on the card: a bright two-note chime. */
  chime: safely(() => {
    tone({ freq: 1318, type: "triangle", level: 0.16, decay: 0.7 });
    tone({ at: 0.09, freq: 1975, type: "triangle", level: 0.12, decay: 0.9 });
  }),

  /** A dial refusing a remainder: a little spring. */
  boing: safely(() => {
    tone({ freq: 330, to: 520, type: "sine", level: 0.14, decay: 0.12 });
    tone({ at: 0.1, freq: 520, to: 300, type: "sine", level: 0.1, decay: 0.2 });
  }),

  /** The crowd's comic gasp: a breath in through hundreds of mouths. */
  gasp: safely(() => {
    noiseHit({ type: "bandpass", freq: 900, sweepTo: 1700, q: 1.8, level: 0.3, attack: 0.18, decay: 0.45 });
    noiseHit({ at: 0.05, type: "bandpass", freq: 600, sweepTo: 1200, q: 2.4, level: 0.18, attack: 0.15, decay: 0.4 });
  }),

  /** Applause: many soft claps, thinning out. */
  applause: safely((seconds: number = 2.2) => {
    const claps = Math.floor(seconds * 38);
    for (let i = 0; i < claps; i++) {
      const at = Math.random() * seconds * (0.4 + 0.6 * (i / claps));
      const fade = 1 - at / seconds;
      noiseHit({ at, type: "bandpass", freq: 1100 + Math.random() * 1400, q: 1.2, level: 0.05 + 0.12 * fade, decay: 0.05 });
    }
  }),

  /** A soft page turn for the book of tricks. */
  page: safely(() => {
    noiseHit({ type: "bandpass", freq: 2400, sweepTo: 900, q: 0.9, level: 0.08, attack: 0.05, decay: 0.22 });
  }),

  /** The 1978 terminal's key click. */
  key: safely(() => {
    tone({ freq: 1800, type: "square", level: 0.03, decay: 0.02, attack: 0.001 });
  }),
};

/**
 * The house before the show: a low murmur of the audience. Returns a stop
 * function; the murmur fades out.
 */
export function startMurmur(level = 0.05): () => void {
  try {
    const { ctx, out } = audio();
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 500;
    filter.Q.value = 0.7;
    // A slow wobble in the filter, like conversations rising and falling.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.23;
    const depth = ctx.createGain();
    depth.gain.value = 180;
    lfo.connect(depth).connect(filter.frequency);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(level, ctx.currentTime + 1.5);
    src.connect(filter).connect(gain).connect(out);
    src.start();
    lfo.start();
    return () => {
      const t = ctx.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      src.stop(t + 0.9);
      lfo.stop(t + 0.9);
    };
  } catch {
    return () => {};
  }
}
