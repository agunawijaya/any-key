import { effectsBus, isSoundOn } from "@/lib/kit/sound";
import { play, UNITS_PER_SECOND } from "@/lib/music/listings/play";
import { battleSound } from "@/components/over-short/sound";

/*
 * What the battle sounds like. The guns, the shells' whistle and the bursts
 * are Over / Short's battlefield; the bugle calls are written for this game
 * as GW-BASIC PLAY strings, read by Bop Box's PLAY interpreter, so the same
 * calls sound through a brass voice in the painted modes and through the
 * PC's square-wave speaker on the 1982 screen. Everything goes through the
 * collection's effects bus, so the mute and the volume apply.
 */

export type Call = "to-arms" | "victory" | "retreat";

/**
 * Our bugle calls, on the bugle's natural notes (G, C, E, G, C). In this
 * PLAY dialect octave 2 holds middle C.
 */
const CALLS: Record<Call, string> = {
  "to-arms": "T150 MS O2 L8 C C L4 E L8 C E L4 G L8 E G O3 L2 C",
  victory: "T132 MN O2 L8 G O3 C L4 E L8 C E L4 G L8 E C O2 L2 G O3 L2 C",
  retreat: "T84 ML O3 L4 C O2 G L8 E E L4 C O1 L2 G",
};

type Tone = { hz: number; seconds: number };

const toneOf = (source: string): Tone[] => play(source).commands.map((c) => ({ hz: c.hz, seconds: c.units / UNITS_PER_SECOND }));

/** The modern battlefield: Over / Short's guns and shells, and a bugler. */
export function hillSound() {
  const battle = battleSound("great-war");
  let bus: ReturnType<typeof effectsBus> | null = null;
  const live = new Set<OscillatorNode>();

  /** A bugle: a bright, slightly breathy brass tone, each note swelling in and dying away. */
  function bugle(call: Call) {
    if (!isSoundOn()) return;
    bus ??= effectsBus(0.5);
    const { ctx, out } = bus;
    let at = ctx.currentTime + 0.05;
    for (const tone of toneOf(CALLS[call])) {
      if (tone.hz > 0) {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = tone.hz;
        const vibrato = ctx.createOscillator();
        vibrato.frequency.value = 5.5;
        const depth = ctx.createGain();
        depth.gain.value = tone.hz * 0.006;
        vibrato.connect(depth).connect(osc.frequency);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = Math.min(4000, tone.hz * 5);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.16, at + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.1, at + tone.seconds * 0.6);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + tone.seconds);
        osc.connect(filter).connect(gain).connect(out);
        osc.start(at);
        vibrato.start(at);
        osc.stop(at + tone.seconds + 0.02);
        vibrato.stop(at + tone.seconds + 0.02);
        live.add(osc);
        osc.onended = () => live.delete(osc);
      }
      at += tone.seconds;
    }
  }

  return {
    wake: () => battle.wake(),
    fire: () => battle.fire(),
    flight: (seconds: number) => battle.whistle(seconds),
    crater: () => battle.impact(0.8),
    nearMiss: () => battle.impact(1.2),
    hit: () => battle.destroyed(true),
    lost: () => undefined,
    quiet: (day: boolean) => battle.quiet(day),
    call: bugle,
    stop() {
      battle.stop();
      for (const osc of live) {
        try {
          osc.stop();
        } catch {
          // Already stopped.
        }
      }
      live.clear();
    },
  };
}

export type HillSound = ReturnType<typeof hillSound>;

/**
 * The 1982 screen's PC speaker: the bugle calls as square waves, the thud of
 * a shell going into the hill (179 Hz for three clock ticks), a longer one
 * for a near miss (five ticks), and three low blips for a battery going up.
 */
export function speaker1982() {
  let bus: ReturnType<typeof effectsBus> | null = null;
  const TICK = 1 / 18.2;
  const live = new Set<OscillatorNode>();

  function sound(tones: Tone[]) {
    if (!tones.length || !isSoundOn()) return;
    bus ??= effectsBus(0.25);
    const { ctx, out } = bus;
    let at = ctx.currentTime + 0.02;
    const osc = ctx.createOscillator();
    osc.type = "square";
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    osc.connect(gain).connect(out);
    for (const tone of tones) {
      // The speaker's divider can only make 1,193,180 Hz divided by a whole number.
      if (tone.hz > 0) osc.frequency.setValueAtTime(1193180 / Math.floor(1193180 / tone.hz), at);
      gain.gain.setValueAtTime(tone.hz > 0 ? 0.08 : 0.0001, at);
      at += tone.seconds;
    }
    gain.gain.setValueAtTime(0.0001, at);
    osc.start();
    osc.stop(at + 0.05);
    live.add(osc);
    osc.onended = () => live.delete(osc);
  }

  const blip = { hz: 174.6, seconds: 0.125 };
  const rest = { hz: 0, seconds: 0.125 };
  return {
    call: (call: Call) => sound(toneOf(CALLS[call])),
    thud: () => sound([{ hz: 179, seconds: 3 * TICK }]),
    nearMiss: () => sound([{ hz: 179, seconds: 5 * TICK }]),
    hit: () => sound([blip, rest, blip, rest, blip]),
    stop() {
      for (const osc of live) {
        try {
          osc.stop();
        } catch {
          // Already stopped.
        }
      }
      live.clear();
    },
  };
}
