import { effectsBus, isSoundOn } from "@/lib/kit/sound";

/*
 * Over / Short's sounds, synthesised: no recordings. The gun's report and
 * its echo off the hills; the shell's whistle climbing as the camera rides
 * it in (Cannoneer's PC speaker swept from 3,000 to 4,000 Hz for the same
 * moment); the distant crump of a round landing, a bigger one for a hit and
 * a rolling chain for a dump going up; the telephone line crackling before
 * the observer speaks, and the field telephone's ring; the enemy's incoming
 * shell, falling in pitch as it comes (where our own climbs as it goes); a
 * crew call before each round and a cheer for a target destroyed; the team
 * of horses and the limber's wheels when the gun moves; the pop and hiss of
 * a star shell; birds between barrages.
 * Everything runs through the collection's effects bus, so the top bar's
 * mute and the volume apply, and nothing starts before the player presses
 * something.
 */

export type BattleSound = {
  fire(): void;
  /** The shell's whistle over the `seconds` the flight plays on screen. */
  whistle(seconds: number): void;
  impact(power: number): void;
  destroyed(big: boolean): void;
  report(): void;
  incoming(): void;
  cheer(): void;
  limber(): void;
  /** The field telephone's ring before the observer speaks. */
  telephone(): void;
  /** A star shell: the pop of it bursting and the hiss of it burning. */
  starShell(): void;
  /** Called now and then while all is quiet: sometimes a bird. */
  quiet(day: boolean): void;
  /** Opens the audio ahead of the first sound: opening it takes a moment the first round should not wait for. */
  wake(): void;
  stop(): void;
};

/**
 * Which era's battlefield is heard. The cues stay the same; each voice
 * plays them its own way: black powder's long boom and a ball that hums,
 * a howitzer's flat crack and a radio's squelch, a spring's twang and a
 * marshmallow's soft bump.
 */
export type SoundVoice = "great-war" | "age-of-sail" | "seventies" | "toy-tabletop";

export function battleSound(voice: SoundVoice = "great-war"): BattleSound {
  let bus: ReturnType<typeof effectsBus> | null = null;
  let noise: AudioBuffer | null = null;
  const live = new Set<AudioScheduledSourceNode>();

  const ready = () => {
    if (!isSoundOn()) return null;
    bus ??= effectsBus(0.6);
    if (!noise) {
      const { ctx } = bus;
      noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return { ...bus, noise };
  };

  const track = <T extends AudioScheduledSourceNode>(node: T) => {
    live.add(node);
    node.onended = () => live.delete(node);
    return node;
  };

  /** Filtered noise with a sharp attack and an exponential tail: every bang, crump and crackle starts here. */
  const noiseHit = (at: number, length: number, type: BiquadFilterType, frequency: number, level: number, q = 0.7) => {
    const audio = ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const t = ctx.currentTime + at;
    const source = track(ctx.createBufferSource());
    source.buffer = audio.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    source.connect(filter).connect(gain).connect(out);
    source.start(t, Math.random() * 1.5);
    source.stop(t + length + 0.05);
  };

  /** A falling sine: the chest-thump under every explosion. */
  const thump = (at: number, from: number, to: number, length: number, level: number) => {
    const audio = ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const t = ctx.currentTime + at;
    const osc = track(ctx.createOscillator());
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + length + 0.05);
  };

  /** A tone gliding from one pitch to another, with a little waver: whistles and bird calls. */
  const glide = (at: number, length: number, from: number, to: number, level: number, wobble = 0, type: OscillatorType = "sine") => {
    const audio = ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const t = ctx.currentTime + at;
    const osc = track(ctx.createOscillator());
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + Math.min(0.08, length * 0.3));
    gain.gain.setValueAtTime(level, t + length * 0.85);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    if (wobble) {
      const lfo = track(ctx.createOscillator());
      lfo.frequency.value = 7;
      const depth = ctx.createGain();
      depth.gain.value = wobble;
      lfo.connect(depth).connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + length + 0.05);
    }
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + length + 0.05);
  };

  /** A shout from the crew: a buzzy voice through two vowel formants, pitch falling at the end. */
  const call = (at: number, pitch: number, length: number, level: number) => {
    const audio = ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const t = ctx.currentTime + at;
    const voice = track(ctx.createOscillator());
    voice.type = "sawtooth";
    voice.frequency.setValueAtTime(pitch, t);
    voice.frequency.linearRampToValueAtTime(pitch * 1.12, t + length * 0.3);
    voice.frequency.exponentialRampToValueAtTime(pitch * 0.7, t + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    for (const [frequency, q, share] of [
      [760, 6, 1],
      [1180, 8, 0.6],
    ]) {
      const formant = ctx.createBiquadFilter();
      formant.type = "bandpass";
      formant.frequency.value = frequency;
      formant.Q.value = q;
      const mix = ctx.createGain();
      mix.gain.value = share;
      voice.connect(formant).connect(mix).connect(gain);
    }
    gain.connect(out);
    voice.start(t);
    voice.stop(t + length + 0.05);
  };

  const greatWar: BattleSound = {
    fire() {
      call(0, 165, 0.32, 0.12);
      // The report: a hard crack, a deep thump, then the hills answering twice.
      noiseHit(0.42, 0.5, "lowpass", 2400, 0.9);
      thump(0.42, 110, 32, 0.7, 0.9);
      noiseHit(0.82, 0.9, "lowpass", 700, 0.18);
      noiseHit(1.45, 1.2, "lowpass", 420, 0.1);
    },
    whistle(seconds) {
      // Climbing as it comes in, loudest just before it lands.
      glide(0.6, Math.max(0.8, seconds - 0.6), 1400, 2600, 0.035, 18);
      noiseHit(0.6, Math.max(0.8, seconds - 0.4), "bandpass", 2400, 0.025, 4);
    },
    impact(power) {
      noiseHit(0, 1.4 + power * 0.4, "lowpass", 380, 0.7 * power);
      thump(0, 70, 26, 1.2, 0.6 * power);
    },
    destroyed(big) {
      noiseHit(0, 2.2, "lowpass", 520, 1);
      thump(0, 80, 24, 1.6, 1);
      if (!big) return;
      // The secondaries, ragged, for a few seconds.
      for (let k = 0; k < 7; k++) {
        const at = 0.4 + k * 0.5 + Math.random() * 0.25;
        noiseHit(at, 1.2, "lowpass", 300 + Math.random() * 400, 0.35 + Math.random() * 0.3);
        thump(at, 60, 25, 0.9, 0.3);
      }
      noiseHit(0.6, 4, "bandpass", 1800, 0.05, 0.6);
    },
    report() {
      // The line opens with a crackle and a click before the voice.
      for (let k = 0; k < 9; k++) noiseHit(k * 0.05 + Math.random() * 0.03, 0.04, "bandpass", 1800 + Math.random() * 1500, 0.1, 3);
      noiseHit(0.5, 0.03, "highpass", 3000, 0.15);
    },
    incoming() {
      // Theirs falls in pitch and swells as it comes down on you; ours climbs as it goes away.
      glide(0, 0.8, 2900, 620, 0.07, 40, "triangle");
      noiseHit(0, 0.85, "bandpass", 1600, 0.05, 2);
    },
    cheer() {
      call(0, 210, 0.45, 0.07);
      call(0.08, 175, 0.5, 0.07);
      call(0.15, 240, 0.4, 0.06);
    },
    limber() {
      call(0, 140, 0.4, 0.1);
      // Hooves at the walk, four beats a stride; the limber's iron tyres rumbling; the harness chinking.
      for (let k = 0; k < 18; k++) {
        const at = 0.5 + k * 0.24 + (k % 2) * 0.03;
        noiseHit(at, 0.06, "bandpass", 900 + (k % 4) * 140, 0.22, 4);
        thump(at, 120, 70, 0.08, 0.12);
      }
      noiseHit(1.4, 3.2, "lowpass", 180, 0.18, 0.8);
      for (let k = 0; k < 6; k++) glide(1.5 + k * 0.5 + Math.random() * 0.2, 0.05, 5200, 4800, 0.02);
    },
    telephone() {
      // A magneto ring: a buzz chopped twice.
      for (const at of [0, 0.32]) glide(at, 0.22, 920, 900, 0.035, 25, "square");
    },
    starShell() {
      noiseHit(0, 0.12, "highpass", 1800, 0.35);
      thump(0, 220, 90, 0.15, 0.25);
      noiseHit(0.15, 2.6, "highpass", 3200, 0.04, 0.5);
    },
    quiet(day) {
      if (!day || Math.random() > 0.35) return;
      const at = Math.random() * 0.5;
      for (let k = 0; k < 3; k++) glide(at + k * 0.13, 0.09, 3800 + Math.random() * 1200, 5200 + Math.random() * 900, 0.018);
    },
    wake() {
      ready();
    },
    stop() {
      for (const node of live) {
        try {
          node.stop();
        } catch {
          // Already stopped.
        }
      }
      live.clear();
    },
  };

  /** Black powder: a long, soft-edged boom rolling over the water, a ball that hums, timber and spray where it strikes. */
  const ageOfSail: Partial<BattleSound> = {
    fire() {
      call(0, 150, 0.4, 0.11);
      // The linstock's fizz at the vent, then the boom and the smoke's long rumble across the bay.
      noiseHit(0.3, 0.14, "highpass", 4200, 0.12);
      noiseHit(0.44, 1.1, "lowpass", 900, 0.95);
      thump(0.44, 90, 28, 1.1, 0.9);
      noiseHit(1.0, 1.8, "lowpass", 300, 0.16);
      noiseHit(2.0, 1.6, "lowpass", 220, 0.08);
    },
    whistle(seconds) {
      // A round shot does not whistle: it hums, low, and the hum deepens as it drops.
      glide(0.6, Math.max(0.8, seconds - 0.6), 420, 260, 0.03, 9, "triangle");
    },
    impact(power) {
      // A ball striking: a dull blow and the patter of earth, no burst.
      thump(0, 95, 38, 0.5, 0.55 * power);
      noiseHit(0, 0.5, "lowpass", 600, 0.35 * power);
      for (let k = 0; k < 6; k++) noiseHit(0.12 + k * 0.07 + Math.random() * 0.04, 0.08, "bandpass", 700 + Math.random() * 600, 0.08 * power, 2);
    },
    destroyed(big) {
      // Timber: a crack, a long splintering groan, and what falls after it.
      noiseHit(0, 0.25, "highpass", 1500, 0.6);
      thump(0, 110, 30, 1.0, 0.7);
      glide(0.15, 1.3, 190, 70, 0.07, 14, "sawtooth");
      for (let k = 0; k < 8; k++) noiseHit(0.3 + k * 0.16 + Math.random() * 0.1, 0.12, "bandpass", 900 + Math.random() * 1400, 0.22, 3);
      noiseHit(1.5, 1.4, "lowpass", 500, 0.3);
      if (big) greatWar.destroyed(true);
    },
    report() {
      // Signal flags make no sound of their own: canvas snapping in the wind as the arms change.
      for (let k = 0; k < 4; k++) noiseHit(k * 0.22 + Math.random() * 0.05, 0.09, "bandpass", 1300 + Math.random() * 500, 0.14, 1.2);
    },
    telephone() {
      // A ship's bell, twice, in place of the telephone.
      for (const at of [0, 0.36]) {
        glide(at, 0.7, 1180, 1170, 0.05);
        glide(at, 0.5, 2950, 2930, 0.018);
      }
    },
    starShell() {
      // A light ball: a thump from a mortar and the fizz of it burning.
      thump(0, 160, 60, 0.3, 0.3);
      noiseHit(0.2, 3, "bandpass", 2600, 0.035, 0.8);
    },
    quiet(day) {
      if (Math.random() > 0.4) return;
      const at = Math.random() * 0.5;
      // Gulls by day; at night the rigging creaks.
      if (day) for (let k = 0; k < 2; k++) glide(at + k * 0.3, 0.25, 1500, 1050 + Math.random() * 150, 0.02, 30);
      else glide(at, 0.6, 210, 180, 0.012, 6, "sawtooth");
    },
  };

  /** The 1970s: a howitzer's hard flat crack, the engine idling, a radio that squelches before it speaks. */
  const seventies: Partial<BattleSound> = {
    fire() {
      // No shout: a buzzer in the turret, then the crack, the hull's clang and the plain's flat echo.
      glide(0, 0.18, 880, 880, 0.03, 0, "square");
      noiseHit(0.3, 0.35, "lowpass", 3600, 1);
      thump(0.3, 140, 30, 0.6, 1);
      noiseHit(0.36, 0.25, "bandpass", 1900, 0.2, 6);
      noiseHit(0.95, 1.4, "lowpass", 520, 0.12);
    },
    whistle(seconds) {
      // Spin-stabilised: a tearing rush rather than a whistle.
      noiseHit(0.5, Math.max(0.8, seconds - 0.3), "bandpass", 1500, 0.045, 1.5);
      glide(0.6, Math.max(0.8, seconds - 0.6), 900, 1500, 0.015, 10);
    },
    impact(power) {
      noiseHit(0, 1.1 + power * 0.3, "lowpass", 520, 0.8 * power);
      thump(0, 85, 24, 1.0, 0.7 * power);
      // Stones and dust coming down on the dry ground.
      noiseHit(0.4, 1.2, "highpass", 2600, 0.03 * power, 0.5);
    },
    report() {
      // The radio keys up: a squelch tail, a click, static under the voice.
      noiseHit(0, 0.18, "bandpass", 2400, 0.16, 1);
      glide(0.18, 0.05, 1900, 1900, 0.03, 0, "square");
      noiseHit(0.24, 0.5, "highpass", 3400, 0.035, 0.6);
    },
    telephone() {
      // The fire direction computer: two short tones as the solution comes up.
      glide(0, 0.09, 1320, 1320, 0.03, 0, "square");
      glide(0.14, 0.09, 1760, 1760, 0.03, 0, "square");
    },
    cheer() {
      // A burst of radio chatter, clipped.
      call(0, 190, 0.22, 0.05);
      noiseHit(0.24, 0.1, "bandpass", 2400, 0.1, 1);
    },
    limber() {
      // The diesel starting and the tracks clattering off.
      noiseHit(0, 0.5, "lowpass", 260, 0.3);
      for (let k = 0; k < 40; k++) thump(0.4 + k * 0.075, 78 + (k % 3) * 6, 52, 0.07, 0.16);
      for (let k = 0; k < 16; k++) noiseHit(0.9 + k * 0.17, 0.05, "bandpass", 2800, 0.07, 5);
      noiseHit(0.4, 3.2, "lowpass", 140, 0.22, 0.8);
    },
    quiet(day) {
      if (Math.random() > 0.3) return;
      // Wind over the plain by day; a cricket at night.
      if (day) noiseHit(Math.random() * 0.5, 1.8, "bandpass", 500, 0.012, 0.6);
      else for (let k = 0; k < 5; k++) glide(k * 0.07, 0.04, 4300, 4300, 0.01);
    },
  };

  /** The toy table: everything small, wooden and soft. Nothing here should startle anyone. */
  const toyTabletop: Partial<BattleSound> = {
    fire() {
      // The spring let go: a twang and the pop of the ball leaving the barrel.
      glide(0, 0.28, 310, 620, 0.07, 45, "triangle");
      noiseHit(0.02, 0.07, "bandpass", 1500, 0.3, 2);
      thump(0.02, 260, 140, 0.09, 0.3);
    },
    whistle(seconds) {
      // A slide whistle going over.
      const length = Math.max(0.8, seconds - 0.5);
      glide(0.4, length * 0.5, 700, 1500, 0.03, 6);
      glide(0.4 + length * 0.5, length * 0.5, 1500, 600, 0.03, 6);
    },
    impact(power) {
      // A marshmallow on the mat: a soft bump, then a smaller one.
      thump(0, 180, 90, 0.14, 0.3 * power);
      noiseHit(0, 0.12, "lowpass", 900, 0.12 * power);
      thump(0.22, 200, 120, 0.09, 0.12 * power);
    },
    destroyed() {
      // Wooden blocks going over: a clatter of knocks at different pitches, a few bouncing on.
      for (let k = 0; k < 14; k++) {
        const at = k * 0.07 + Math.random() * 0.06 + (k > 9 ? (k - 9) * 0.14 : 0);
        const pitch = 500 + Math.random() * 900;
        glide(at, 0.05, pitch, pitch * 0.92, 0.07 * (1 - k / 20), 0, "triangle");
        noiseHit(at, 0.03, "bandpass", pitch * 2.2, 0.1, 4);
      }
    },
    report() {
      // A tin can on a string: a hollow rattle.
      for (let k = 0; k < 5; k++) noiseHit(k * 0.06, 0.05, "bandpass", 900 + (k % 2) * 300, 0.1, 9);
    },
    telephone() {
      // A bicycle bell.
      for (const at of [0, 0.16]) glide(at, 0.35, 2400, 2380, 0.03);
    },
    incoming() {
      glide(0, 0.7, 1500, 500, 0.04, 6);
    },
    cheer() {
      // A toy trumpet: three rising notes.
      [523, 659, 784].forEach((pitch, k) => glide(k * 0.13, 0.16, pitch, pitch, 0.035, 0, "square"));
    },
    limber() {
      // A wind-up motor: the key's ratchet, then the whirr running down.
      for (let k = 0; k < 8; k++) noiseHit(k * 0.07, 0.03, "bandpass", 2600, 0.12, 6);
      glide(0.7, 2.6, 190, 95, 0.035, 12, "sawtooth");
      for (let k = 0; k < 22; k++) noiseHit(0.7 + k * 0.11, 0.025, "bandpass", 1400, 0.05, 5);
    },
    starShell() {
      // A lamp's switch and a little chime.
      noiseHit(0, 0.03, "highpass", 2500, 0.2);
      glide(0.05, 0.6, 1568, 1568, 0.025);
      glide(0.15, 0.6, 2093, 2093, 0.02);
    },
    quiet(day) {
      if (Math.random() > 0.25) return;
      // A clock ticking in the room; at night, now and then, the cat.
      if (day) for (let k = 0; k < 4; k++) noiseHit(k * 0.5, 0.02, "bandpass", 2200 + (k % 2) * 500, 0.035, 8);
      else glide(Math.random() * 0.4, 0.9, 62, 58, 0.03, 3, "sawtooth");
    },
  };

  const voices: Record<SoundVoice, Partial<BattleSound>> = { "great-war": {}, "age-of-sail": ageOfSail, seventies, "toy-tabletop": toyTabletop };
  return { ...greatWar, ...voices[voice] };
}
