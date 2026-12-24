import { battleSound } from "@/components/over-short/sound";
import { effectsBus, isSoundOn } from "@/lib/kit/sound";
import type { OriginalSound } from "@/lib/five-tanks/original";
import type { WorldEvent } from "@/lib/five-tanks/world";

/*
 * What the battle sounds like, all synthesised. The gun, the crump of a
 * shell landing and the blast of a tank going up are Over / Short's
 * battlefield in its modern voice; the rest is written here: the
 * engines' low grumble that rises while a tank drives, the ping of a shell
 * glancing off brick, the crack and clatter of a wall breaking, and the
 * clank of a fresh tank set down. The original mode has the PC speaker's
 * square wave instead. Everything goes through the collection's effects bus,
 * so the mute and the volume apply.
 */

export function tankSound() {
  const battle = battleSound("seventies");
  let bus: ReturnType<typeof effectsBus> | null = null;
  let noise: AudioBuffer | null = null;
  let engines: { osc: OscillatorNode; gain: GainNode; filter: BiquadFilterNode }[] = [];

  const open = () => {
    if (!isSoundOn()) return null;
    bus ??= effectsBus(0.6);
    return bus;
  };

  function noiseBuffer(ctx: AudioContext) {
    if (noise) return noise;
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return noise;
  }

  /** A short burst of filtered noise: grit, dust, falling brick. */
  function burst(frequency: number, seconds: number, level: number, q = 1) {
    const b = open();
    if (!b) return;
    const { ctx, out } = b;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    const at = ctx.currentTime;
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    source.connect(filter).connect(gain).connect(out);
    source.start(at, Math.random() * 0.5);
    source.stop(at + seconds + 0.05);
  }

  /** The bright ping of steel on brick, falling as it flies off. */
  function ping() {
    const b = open();
    if (!b) return;
    const { ctx, out } = b;
    const at = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(2400, at);
    osc.frequency.exponentialRampToValueAtTime(700, at + 0.22);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.25);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + 0.3);
    burst(3200, 0.06, 0.15, 2);
  }

  function clank() {
    const b = open();
    if (!b) return;
    const { ctx, out } = b;
    const at = ctx.currentTime;
    for (const [hz, delay] of [
      [180, 0],
      [240, 0.07],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = "square";
      osc.frequency.value = hz;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.05, at + delay);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + delay + 0.12);
      osc.connect(gain).connect(out);
      osc.start(at + delay);
      osc.stop(at + delay + 0.15);
    }
    burst(500, 0.25, 0.12);
  }

  /** Two engines, idling low; `engine` raises one while its tank drives. */
  function startEngines() {
    const b = open();
    if (!b || engines.length) return;
    const { ctx, out } = b;
    engines = [48, 53].map((hz) => {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = hz;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 220;
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      osc.connect(filter).connect(gain).connect(out);
      osc.start();
      return { osc, gain, filter };
    });
  }

  return {
    wake: () => battle.wake(),
    startEngines,
    /** How hard each side's engine is working: 0 idle, 1 driving, -1 no tank. */
    engine(side: 0 | 1, effort: number) {
      const e = engines[side];
      if (!e) return;
      const t = e.osc.context.currentTime;
      const level = effort < 0 ? 0.0001 : 0.025 + effort * 0.035;
      e.gain.gain.setTargetAtTime(level, t, 0.12);
      e.osc.frequency.setTargetAtTime((side ? 53 : 48) * (1 + effort * 0.45), t, 0.2);
      e.filter.frequency.setTargetAtTime(220 + effort * 260, t, 0.2);
    },
    onEvent(event: WorldEvent) {
      switch (event.kind) {
        case "fire":
          battle.fire();
          break;
        case "bounce":
          ping();
          break;
        case "brick-crack":
          burst(900, 0.18, 0.3);
          break;
        case "brick-break":
          burst(600, 0.5, 0.45);
          burst(1400, 0.35, 0.2, 3);
          break;
        case "spent":
        case "wreck-hit":
          battle.impact(0.35);
          break;
        case "shells-meet":
          battle.impact(0.9);
          ping();
          break;
        case "destroyed":
          battle.destroyed(true);
          break;
        case "roll-in":
          clank();
          break;
        case "over":
          break;
      }
    },
    stop() {
      for (const e of engines) {
        try {
          e.osc.stop();
        } catch {
          // Already stopped.
        }
      }
      engines = [];
      battle.stop();
    },
  };
}

/*
 * The PC speaker for the original mode. Its notes came from a divider on
 * the 1,193,180 Hz clock, so only frequencies that divide it evenly
 * sound; we round to those as the hardware did. Lengths are in clock ticks,
 * 18.2 to the second.
 */
export function speaker() {
  let bus: ReturnType<typeof effectsBus> | null = null;
  const TICK = 1 / 18.2;
  let queueEnd = 0;

  function tones(list: { hz: number; ticks: number }[]) {
    if (!isSoundOn()) return;
    bus ??= effectsBus(0.22);
    const { ctx, out } = bus;
    let at = Math.max(ctx.currentTime + 0.01, queueEnd);
    // A run of notes that has fallen far behind is dropped rather than played late.
    if (at - ctx.currentTime > 0.6) return;
    const osc = ctx.createOscillator();
    osc.type = "square";
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    osc.connect(gain).connect(out);
    for (const tone of list) {
      osc.frequency.setValueAtTime(1193180 / Math.floor(1193180 / tone.hz), at);
      gain.gain.setValueAtTime(0.07, at);
      at += tone.ticks * TICK;
    }
    gain.gain.setValueAtTime(0.0001, at);
    osc.start();
    osc.stop(at + 0.02);
    queueEnd = at;
  }

  return {
    play(sound: OriginalSound) {
      if (sound === "miss")
        tones([
          { hz: 250, ticks: 0.7 },
          { hz: 450, ticks: 0.9 },
          { hz: 350, ticks: 0.9 },
        ]);
      else if (sound === "hit-flash")
        tones([
          { hz: 440, ticks: 0.4 },
          { hz: 230.81, ticks: 0.4 },
          { hz: 780, ticks: 0.4 },
        ]);
      else tones([{ hz: 800, ticks: 4 }]);
    },
  };
}
