import { bisectRoot } from "../numeric";
import { inAskedUnit, si, the, type Oracle } from "..";

/*
 * Wave oracles. The generators use v = f × λ, T = 1 ÷ f and the rest of the
 * formulas; these reach the same numbers by counting and marching. Crests are
 * counted as a pattern slides past a fixed point, a pulse is marched out and
 * back in small time steps, and a string's note is found by asking when a
 * whole number of half-wavelengths fits along it.
 */

const MARCH_STEPS = 2000;

/** Crests that go past a fixed point in `seconds` when a pattern with this wavelength slides by at `speed`. */
function crestsPast(speed: number, wavelength: number, seconds: number): number {
  const dt = seconds / MARCH_STEPS;
  let slid = 0;
  for (let i = 0; i < MARCH_STEPS; i++) slid += speed * dt;
  return Math.floor(slid / wavelength + 1e-9);
}

/** The smallest x in [lo, hi] for which `holds` is true, where it is false below some point and true above it. */
function smallestWhere(holds: (x: number) => boolean, lo: number, hi: number): number {
  let [low, high] = [lo, hi];
  for (let i = 0; i < 100; i++) {
    const mid = (low + high) / 2;
    if (holds(mid)) high = mid;
    else low = mid;
  }
  return high;
}

/** How long a long count lasts: enough seconds that a whole crest more or less is a tiny share of the total. */
const COUNT_SECONDS = 20;

/** The frequency of a pattern: crests counted over a long window, divided by the window. */
const frequencyOf = (speed: number, wavelength: number) => crestsPast(speed, wavelength, COUNT_SECONDS) / COUNT_SECONDS;

/** The wavelength at which `crests` crests go past in `seconds`: the longest one that still lets that many through. */
const wavelengthFor = (speed: number, crests: number, seconds: number) => smallestWhere((wavelength) => crestsPast(speed, wavelength, seconds) < crests, 1e-9, 1e9);

/** The speed at which `crests` crests of this wavelength go past in `seconds`. */
const speedFor = (wavelength: number, crests: number, seconds: number) => smallestWhere((speed) => crestsPast(speed, wavelength, seconds) >= crests, 1e-9, 1e10);

/** Time for a pattern sliding at `speed` to carry one wavelength past a point, marched in small steps. */
function timeForOneCrest(speed: number, wavelength: number): number {
  const dt = wavelength / speed / MARCH_STEPS;
  let slid = 0;
  let elapsed = 0;
  while (slid < wavelength - 1e-12) {
    slid += speed * dt;
    elapsed += dt;
  }
  return elapsed;
}

/** Time for a source vibrating `perSecond` times a second to finish one vibration, counting off its phase. */
function timeForOneVibration(perSecond: number): number {
  const dt = 1 / perSecond / MARCH_STEPS;
  let phase = 0;
  let elapsed = 0;
  while (phase < 1 - 1e-12) {
    phase += perSecond * dt;
    elapsed += dt;
  }
  return elapsed;
}

const COUNTED = 2e-3;

/** Crests that a count over `cycles` of the stated frequency should let through: a window of that many periods. */
const CYCLES_WATCHED = 50;

const radioFrequency = (p: Parameters<Oracle>[0]) => (p.quantities.some((q) => q.id === "fmhz") ? si(p, "fmhz") : si(p, "fkhz"));

const waveSpeed: Oracle = (p) => {
  switch (p.frame) {
    case "buoy": {
      if (p.asked.id === "period") return { value: timeForOneCrest(si(p, "speed"), si(p, "lambda")), share: COUNTED };
      const bobs = the(p, "bobs");
      if (p.asked.id === "speed") return { value: speedFor(si(p, "lambda"), bobs, si(p, "time")), share: COUNTED };
      return { value: wavelengthFor(si(p, "speed"), bobs, si(p, "time")), share: COUNTED };
    }
    case "radio": {
      const light = si(p, "c");
      if (p.asked.id === "fkhz") return { value: inAskedUnit(p, frequencyOf(light, si(p, "lambda"))), share: COUNTED };
      const frequency = radioFrequency(p);
      return { value: wavelengthFor(light, CYCLES_WATCHED, CYCLES_WATCHED / frequency), share: COUNTED };
    }
    case "fork":
    case "speaker": {
      if (p.asked.id === "period") return { value: timeForOneVibration(si(p, "f")), share: COUNTED };
      if (p.asked.id === "f") return { value: frequencyOf(si(p, "c"), si(p, "lcm")), share: COUNTED };
      if (p.asked.id === "speed") return { value: speedFor(si(p, "lcm"), COUNT_SECONDS * si(p, "f"), COUNT_SECONDS), share: COUNTED };
      const frequency = p.frame === "fork" ? si(p, "f") : si(p, "fkhz");
      return { value: inAskedUnit(p, wavelengthFor(si(p, "c"), COUNT_SECONDS * frequency, COUNT_SECONDS)), share: COUNTED };
    }
    default:
      throw new Error(`${p.generator}: no frame ${p.frame}`);
  }
};


/* ---------- Echoes and timing ---------- */

const PULSE_STEPS = 4000;

/**
 * Marches a pulse from the source towards a reflector `distance` away, in
 * equal time steps, and (for an echo) back again. Returns the time it has
 * taken when it reaches the far end, or the source again.
 */
function marchPulse(distance: number, speed: number, dt: number, thereAndBack: boolean): number {
  let position = 0;
  let outward = true;
  let elapsed = 0;
  for (;;) {
    elapsed += dt;
    position += (outward ? speed : -speed) * dt;
    if (outward && position >= distance) {
      if (!thereAndBack) return elapsed;
      outward = false;
    } else if (!outward && position <= 0) return elapsed;
  }
}

/** The reflector distance whose pulse takes `seconds` to arrive (or come back): searched, not divided out. */
function distanceForTime(speed: number, seconds: number, thereAndBack: boolean): number {
  const dt = seconds / PULSE_STEPS;
  return smallestWhere((distance) => marchPulse(distance, speed, dt, thereAndBack) >= seconds * (1 - 1e-9), 0, speed * seconds);
}

/** How long a pulse takes to reach a reflector `distance` away, and back if asked. */
function timeForDistance(speed: number, distance: number, thereAndBack: boolean): number {
  const dt = (distance * (thereAndBack ? 2 : 1)) / speed / PULSE_STEPS;
  return marchPulse(distance, speed, dt, thereAndBack);
}

/** The speed at which a pulse covers a known distance, there and back, in a measured time. */
function speedForTime(distance: number, seconds: number): number {
  const dt = seconds / PULSE_STEPS;
  return smallestWhere((speed) => marchPulse(distance, speed, dt, true) <= seconds * (1 + 1e-9), 1, 1e6);
}

const ECHOED = 3e-3;

const echoes: Oracle = (p) => {
  switch (p.frame) {
    case "cliff":
      if (p.asked.id === "dist") return { value: distanceForTime(si(p, "c"), si(p, "echo"), true), share: ECHOED };
      return { value: timeForDistance(si(p, "c"), si(p, "d"), true), share: ECHOED };
    case "wall":
      return { value: speedForTime(si(p, "d"), si(p, "echo")), share: ECHOED };
    case "thunder": {
      const sound = si(p, "c");
      if (p.asked.id === "dist") return { value: inAskedUnit(p, distanceForTime(sound, si(p, "delay"), false)), share: ECHOED };
      if (p.asked.id === "delay") return { value: timeForDistance(sound, si(p, "d"), false), share: ECHOED };
      const closed = distanceForTime(sound, si(p, "first"), false) - distanceForTime(sound, si(p, "second"), false);
      return { value: inAskedUnit(p, closed / si(p, "minutes")), share: ECHOED };
    }
    case "sonar": {
      const sea = si(p, "c");
      if (p.asked.id === "echo") return { value: timeForDistance(sea, si(p, "d"), true), share: ECHOED };
      const sensor = p.quantities.some((q) => q.id === "sensor") ? si(p, "sensor") : 0;
      return { value: distanceForTime(sea, si(p, "echo"), true) + sensor, share: ECHOED };
    }
    default:
      throw new Error(`${p.generator}: no frame ${p.frame}`);
  }
};


/* ---------- Strings and standing waves ---------- */

/** How many half-wavelengths of a note at `frequency` fit along a string of `length`, when waves run at `speed`. */
const halfWavesFitting = (frequency: number, speed: number, length: number) => length / (speed / frequency / 2);

/** The note at which `loops` half-wavelengths exactly fit along the string. */
const resonance = (speed: number, length: number, loops: number) => bisectRoot((frequency) => halfWavesFitting(frequency, speed, length) - loops, 1e-3, 1e6);

/** The wave speed at which a note of this frequency fits `loops` half-wavelengths along the string. */
const speedFitting = (frequency: number, length: number, loops: number) => bisectRoot((speed) => halfWavesFitting(frequency, speed, length) - loops, 1e-3, 1e6);

/** The string length at which a note of this frequency fits `loops` half-wavelengths, at this speed. */
const lengthFitting = (frequency: number, speed: number, loops: number) => bisectRoot((length) => halfWavesFitting(frequency, speed, length) - loops, 1e-6, 1e3);

const strings: Oracle = (p) => {
  switch (p.frame) {
    case "fundamental":
      return { value: resonance(si(p, "speed"), si(p, "len"), 1), share: 1e-3 };
    case "harmonic": {
      const loops = the(p, "n");
      if (p.asked.id === "f") return { value: resonance(si(p, "speed"), si(p, "len"), loops), share: 1e-3 };
      const loopsLength = si(p, "len");
      const wavelength = bisectRoot((trial) => loopsLength / (trial / 2) - loops, 1e-6, 1e3);
      return { value: inAskedUnit(p, wavelength), share: 1e-3 };
    }
    case "speed":
      return { value: speedFitting(si(p, "f"), si(p, "len"), 1), share: 1e-3 };
    case "fret": {
      const speed = speedFitting(si(p, "f1"), si(p, "len"), 1);
      return { value: inAskedUnit(p, lengthFitting(si(p, "f2"), speed, 1)), share: 1e-3 };
    }
    default:
      throw new Error(`${p.generator}: no frame ${p.frame}`);
  }
};

export const WAVES_ORACLES: Record<string, Oracle> = { "high.waves.wave-speed": waveSpeed, "high.waves.echoes": echoes, "high.waves.strings": strings };
