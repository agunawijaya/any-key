/*
 * Flipwire's sounds, all made with WebAudio as they play: the clack of a
 * brass lever, the tick of a relay as a hidden wire flips a far lamp, the
 * glass shimmer of a wire revealed, the cold whistle of a ghost, a faint
 * filament hum that grows with the lamps that are lit, and a chord on solve.
 * Everything runs into the kit's effects bus, so the collection's mute and
 * volume apply.
 */

import { effectsBus, isSoundOn } from "@/lib/kit/sound";

type Bus = { ctx: AudioContext; out: GainNode };

export type SwitchboardSound = {
  lever(): void;
  relay(count: number, echo: boolean): void;
  reveal(): void;
  ghost(): void;
  solve(): void;
  /** 0..1 of the panel lit; 0 or null silences the hum. */
  hum(level: number | null): void;
  stop(): void;
};

function noiseBuffer(ctx: AudioContext, seconds: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // A fixed pattern, not Math.random: the same clack every time.
  let seed = 12345;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    data[i] = (seed / 4294967296) * 2 - 1;
  }
  return buffer;
}

function envelope(ctx: AudioContext, at: number, peak: number, attack: number, release: number) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + release);
  return gain;
}

export function switchboardSound(): SwitchboardSound {
  let bus: Bus | null = null;
  let noise: AudioBuffer | null = null;
  let humVoice: { gain: GainNode; stop: () => void } | null = null;

  const ready = () => {
    if (!isSoundOn()) return null;
    bus ??= effectsBus(0.75);
    noise ??= noiseBuffer(bus.ctx, 0.5);
    return bus;
  };

  /** A burst of filtered noise: the body of every mechanical sound. */
  function tick(b: Bus, at: number, frequency: number, q: number, peak: number, release: number) {
    const src = b.ctx.createBufferSource();
    src.buffer = noise;
    const filter = b.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = q;
    src.connect(filter).connect(envelope(b.ctx, at, peak, 0.002, release)).connect(b.out);
    src.start(at);
    src.stop(at + release + 0.05);
  }

  function tone(b: Bus, at: number, hz: number, type: OscillatorType, peak: number, attack: number, release: number, glideTo?: number) {
    const osc = b.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, at);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, at + attack + release);
    osc.connect(envelope(b.ctx, at, peak, attack, release)).connect(b.out);
    osc.start(at);
    osc.stop(at + attack + release + 0.05);
  }

  return {
    lever() {
      const b = ready();
      if (!b) return;
      const t = b.ctx.currentTime;
      tick(b, t, 2600, 2.5, 0.5, 0.05);
      tick(b, t + 0.012, 900, 1.2, 0.35, 0.08);
      tone(b, t, 140, "sine", 0.25, 0.003, 0.09, 80);
    },
    relay(count, echo) {
      const b = ready();
      if (!b) return;
      const t = b.ctx.currentTime + 0.05;
      for (let k = 0; k < count; k++) {
        tick(b, t + k * 0.045, echo ? 4200 : 3300, 9, 0.22, 0.03);
        tone(b, t + k * 0.045, echo ? 1760 : 1320, "triangle", 0.04, 0.002, 0.12);
      }
    },
    reveal() {
      const b = ready();
      if (!b) return;
      const t = b.ctx.currentTime + 0.08;
      [2093, 2637, 3136, 3951, 4699].forEach((hz, k) => tone(b, t + k * 0.07, hz * (1 + ((k % 2) - 0.5) * 0.004), "sine", 0.05, 0.01, 0.9));
    },
    ghost() {
      const b = ready();
      if (!b) return;
      const t = b.ctx.currentTime + 0.05;
      tone(b, t, 523, "sine", 0.09, 0.25, 1.2, 784);
      tone(b, t + 0.12, 1046, "sine", 0.04, 0.3, 1.1, 1318);
    },
    solve() {
      const b = ready();
      if (!b) return;
      const t = b.ctx.currentTime + 0.1;
      // A warm major chord rolled upward, then held.
      [261.6, 329.6, 392, 523.3, 659.3].forEach((hz, k) => {
        tone(b, t + k * 0.09, hz, "triangle", 0.11, 0.02, 2.2);
        tone(b, t + k * 0.09, hz * 2, "sine", 0.03, 0.02, 1.6);
      });
    },
    hum(level) {
      const b = level ? ready() : bus;
      if (!b) return;
      if (!level) {
        humVoice?.gain.gain.setTargetAtTime(0, b.ctx.currentTime, 0.2);
        return;
      }
      if (!humVoice) {
        const gain = b.ctx.createGain();
        gain.gain.value = 0;
        const low = b.ctx.createOscillator();
        low.frequency.value = 100;
        const high = b.ctx.createOscillator();
        high.type = "triangle";
        high.frequency.value = 200;
        const soft = b.ctx.createBiquadFilter();
        soft.type = "lowpass";
        soft.frequency.value = 500;
        low.connect(soft);
        high.connect(soft);
        soft.connect(gain).connect(b.out);
        low.start();
        high.start();
        humVoice = {
          gain,
          stop: () => {
            low.stop();
            high.stop();
          },
        };
      }
      humVoice.gain.gain.setTargetAtTime(0.012 * level, b.ctx.currentTime, 0.3);
    },
    stop() {
      humVoice?.stop();
      humVoice = null;
    },
  };
}
