import { effectsBus, isSoundOn } from "@/lib/kit/sound";

/*
 * Mugwump & Co.'s sounds, all synthesised. A bed for each world (the marsh,
 * the pond, the forest; each different by day and by night) and short
 * effects: the pebble's plop, the vane's creak, the lantern's hiss as it
 * catches, the thermometer's ticks, the thump of footsteps, a pencil
 * scratching the journal, each creature's call, a terminal's key. Everything runs through the collection's
 * effects bus, so the top bar's mute and the volume setting apply. Nothing
 * plays before the player has pressed something, as browsers require.
 */

export type SoundName =
  | "plop"
  | "creak"
  | "hiss"
  | "tick"
  | "thud"
  | "scratch"
  | "chirp-mugwump"
  | "chirp-hurkle"
  | "chirp-snark"
  | "chirp-muffle"
  | "chirp-rootle"
  | "rustle"
  | "page"
  | "key";

const TOOL_SOUNDS: Record<string, SoundName> = { pebble: "plop", vane: "creak", lantern: "hiss", thermometer: "tick", steps: "thud" };

/** The sound a tool makes when used. */
export const toolSound = (tool: string): SoundName => TOOL_SOUNDS[tool] ?? "plop";

/** The sound a creature makes when found. */
export const chirpOf = (creature: string): SoundName => (["mugwump", "hurkle", "snark", "muffle", "rootle"].includes(creature) ? (`chirp-${creature}` as SoundName) : "chirp-mugwump");

export type HuntSound = {
  play(name: SoundName): void;
  /** A world's bed by day or by night; null stops it. */
  ambience(name: string | null, night: boolean): void;
  stop(): void;
};

export function huntSound(): HuntSound {
  let bus: ReturnType<typeof effectsBus> | null = null;
  let noise: AudioBuffer | null = null;
  let bed: { stop: () => void; key: string } | null = null;

  const ready = () => {
    if (!isSoundOn()) return null;
    bus ??= effectsBus(0.55);
    if (bus.ctx.state === "suspended") void bus.ctx.resume();
    if (!noise) {
      const { ctx } = bus;
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return bus;
  };

  /** A burst of filtered noise. */
  const hiss = (start: number, length: number, filter: BiquadFilterType, frequency: number, level: number, q = 1, sweepTo?: number) => {
    const b = ready();
    if (!b) return;
    const { ctx, out } = b;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    const t = ctx.currentTime + start;
    f.frequency.setValueAtTime(frequency, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + length);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + Math.min(0.02, length / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random());
    src.stop(t + length + 0.05);
  };

  /** A sliding tone. */
  const tone = (start: number, length: number, type: OscillatorType, from: number, to: number, level: number) => {
    const b = ready();
    if (!b) return;
    const { ctx, out } = b;
    const o = ctx.createOscillator();
    o.type = type;
    const g = ctx.createGain();
    const t = ctx.currentTime + start;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + length + 0.05);
  };

  const EFFECTS: Record<SoundName, () => void> = {
    // The pebble lands 0.75 s after the throw: a whoosh, then the plop and a few drips.
    plop: () => {
      hiss(0.05, 0.6, "bandpass", 900, 0.05, 0.8, 2400);
      tone(0.75, 0.16, "sine", 900, 180, 0.32);
      hiss(0.75, 0.25, "lowpass", 1200, 0.12);
      tone(0.98, 0.08, "sine", 1400, 700, 0.08);
      tone(1.15, 0.07, "sine", 1700, 900, 0.05);
    },
    creak: () => {
      for (let k = 0; k < 5; k++) tone(0.35 + k * 0.17 + k * k * 0.03, 0.12, "sawtooth", 320 - k * 25, 240 - k * 20, 0.035);
      hiss(0.3, 0.9, "bandpass", 2400, 0.03, 4);
    },
    scratch: () => {
      for (let k = 0; k < 9; k++) hiss(k * 0.32 + Math.random() * 0.08, 0.18 + Math.random() * 0.1, "highpass", 3500 + Math.random() * 1500, 0.04);
    },
    "chirp-mugwump": () => {
      tone(0, 0.12, "sine", 600, 900, 0.14);
      tone(0.14, 0.18, "sine", 750, 1150, 0.12);
      hiss(0, 0.3, "lowpass", 800, 0.05);
    },
    "chirp-hurkle": () => {
      for (let k = 0; k < 3; k++) tone(k * 0.07, 0.06, "triangle", 1800 + k * 200, 2600 + k * 200, 0.08);
      hiss(0.2, 0.35, "bandpass", 1800, 0.06, 1.5);
    },
    // The wick catches with a breathy hiss, then a soft steady purr.
    hiss: () => {
      hiss(0, 0.35, "bandpass", 3200, 0.07, 1.2, 1400);
      hiss(0.3, 1.2, "bandpass", 900, 0.025, 0.6);
      tone(0.05, 0.25, "sine", 180, 120, 0.04);
    },
    // Glass on stone, then the red climbing in small dry ticks.
    tick: () => {
      tone(0.68, 0.05, "triangle", 2400, 2200, 0.07);
      for (let k = 0; k < 6; k++) tone(0.85 + k * 0.11, 0.025, "square", 1600 + k * 60, 1500 + k * 60, 0.018);
    },
    // A boot on the ground, then the thumps coming back, quicker and quieter.
    thud: () => {
      tone(0, 0.18, "sine", 110, 55, 0.4);
      hiss(0, 0.12, "lowpass", 400, 0.12);
      for (let k = 0; k < 5; k++) tone(0.35 + k * 0.17, 0.12, "sine", 95, 60, 0.16 * (1 - k * 0.15));
    },
    "chirp-snark": () => {
      tone(0, 0.2, "sine", 1300, 700, 0.1);
      tone(0.22, 0.12, "triangle", 900, 1100, 0.06);
    },
    "chirp-muffle": () => {
      // A sleepy little purr and a yawn.
      for (let k = 0; k < 6; k++) tone(k * 0.05, 0.05, "sawtooth", 70, 60, 0.03);
      tone(0.35, 0.5, "sine", 500, 280, 0.08);
    },
    "chirp-rootle": () => {
      tone(0, 0.06, "square", 900, 1300, 0.05);
      tone(0.08, 0.06, "square", 950, 1400, 0.05);
      hiss(0.15, 0.25, "lowpass", 700, 0.08);
    },
    key: () => {
      tone(0, 0.02, "square", 1900, 1700, 0.02);
      hiss(0, 0.03, "highpass", 3000, 0.03);
    },
    rustle: () => {
      hiss(0, 0.5, "bandpass", 2200, 0.08, 0.8);
      hiss(0.3, 0.4, "bandpass", 1600, 0.06, 0.8);
    },
    page: () => hiss(0, 0.35, "highpass", 1800, 0.07, 0.7, 5000),
  };

  type BedSpec = { filter: BiquadFilterType; frequency: number; level: number; swell: number; every: number; voice: () => void };

  /** A bed: moving air or water under everything (filtered noise that swells slowly), and a voice heard every so often. */
  function makeBed(spec: BedSpec) {
    const b = ready();
    if (!b) return null;
    const { ctx, out } = b;
    const air = ctx.createBufferSource();
    air.buffer = noise;
    air.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = spec.filter;
    f.frequency.value = spec.frequency;
    const g = ctx.createGain();
    g.gain.value = spec.level;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = spec.swell;
    const depth = ctx.createGain();
    depth.gain.value = spec.level * 0.57;
    lfo.connect(depth).connect(g.gain);
    air.connect(f).connect(g).connect(out);
    air.start();
    lfo.start();
    const timer = window.setInterval(() => {
      if (isSoundOn()) spec.voice();
    }, spec.every);
    return {
      stop: () => {
        window.clearInterval(timer);
        g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
        air.stop(ctx.currentTime + 0.8);
        lfo.stop(ctx.currentTime + 0.8);
      },
    };
  }

  /** The marsh: moving air and water under everything; frogs and birds by day, crickets by night. */
  const marshBed = (night: boolean) =>
    makeBed({
      filter: "lowpass",
      frequency: night ? 420 : 650,
      level: 0.035,
      swell: 0.07,
      every: night ? 900 : 2600,
      voice: () => {
        if (night) {
          for (let k = 0; k < 4; k++) tone(k * 0.06, 0.04, "sine", 4200, 4300, 0.012);
        } else if (Math.random() < 0.5) {
          tone(0, 0.09, "square", 140, 110, 0.02);
          tone(0.14, 0.09, "square", 140, 110, 0.016);
        } else {
          tone(0, 0.12, "sine", 2600, 3400, 0.02);
          tone(0.16, 0.1, "sine", 3000, 2500, 0.016);
        }
      },
    });

  /** The pond: water lapping at the jetty; by day a far-off bird and the whirr of a dragonfly passing, by night frogs and an owl. */
  const pondBed = (night: boolean) =>
    makeBed({
      filter: "lowpass",
      frequency: night ? 330 : 520,
      level: 0.04,
      swell: 0.18,
      every: night ? 2200 : 3100,
      voice: () => {
        // A lap against a post, every time.
        hiss(0, 0.35, "lowpass", 700, 0.03, 0.7, 300);
        const roll = Math.random();
        if (night) {
          if (roll < 0.55) for (let k = 0; k < 3; k++) tone(0.3 + k * 0.16, 0.1, "square", 120 - k * 6, 95, 0.018);
          else if (roll < 0.75) {
            tone(0.2, 0.3, "sine", 410, 380, 0.03);
            tone(0.62, 0.45, "sine", 400, 360, 0.026);
          }
        } else if (roll < 0.4) {
          tone(0.1, 0.22, "sine", 3200, 2400, 0.018);
          tone(0.36, 0.16, "sine", 2600, 2900, 0.014);
        } else if (roll < 0.6) hiss(0.2, 0.6, "bandpass", 180, 0.025, 6);
      },
    });

  /** The forest: wind high in the leaves; by day birdsong and dew dripping, by night a low hum and soft glassy chimes from the glowing things. */
  const forestBed = (night: boolean) =>
    makeBed({
      filter: night ? "lowpass" : "bandpass",
      frequency: night ? 260 : 1800,
      level: night ? 0.04 : 0.022,
      swell: 0.05,
      every: night ? 1700 : 2300,
      voice: () => {
        const roll = Math.random();
        if (night) {
          // Notes of a pentatonic scale, each ringing a long while.
          const notes = [523, 587, 659, 784, 880, 1047];
          const note = notes[Math.floor(Math.random() * notes.length)];
          if (roll < 0.6) tone(0, 1.6, "sine", note, note, 0.012);
          else for (let k = 0; k < 5; k++) tone(k * 0.05, 0.035, "sine", 3100, 3200, 0.008);
        } else if (roll < 0.45) {
          for (let k = 0; k < 4; k++) tone(k * 0.09, 0.07, "sine", 2800 + k * 180, 3400 + k * 120, 0.014);
        } else if (roll < 0.75) tone(0, 0.12, "sine", 1900, 900, 0.022);
      },
    });

  const BEDS: Record<string, (night: boolean) => ReturnType<typeof makeBed>> = { marsh: marshBed, pond: pondBed, forest: forestBed };

  return {
    play(name) {
      EFFECTS[name]();
    },
    ambience(name, night) {
      const key = name ? `${name}:${night}` : "";
      if (bed?.key === key) return;
      bed?.stop();
      bed = null;
      if (!name) return;
      // Every world has a bed of its own; the marsh stands in for any world without one.
      const made = (BEDS[name] ?? marshBed)(night);
      if (made) bed = { ...made, key };
    },
    stop() {
      bed?.stop();
      bed = null;
    },
  };
}
