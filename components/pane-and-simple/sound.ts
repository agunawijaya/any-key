import { effectsBus, isSoundOn } from "@/lib/kit/sound";
import { COLS, ROWS, type Cell } from "@/lib/pane-and-simple/table";
import type { News, Round } from "@/lib/pane-and-simple/round";

/*
 * Every sound is made here, from sine waves and noise. The marble keeps the
 * beat (one cell, one eighth-note) and the panes are tuned to one five-note
 * scale, so whatever the player builds comes out as music.
 */

const SCALE = [0, 2, 4, 7, 9];
const ROOT = 50;
/** Bass notes under the scale, a bar each. */
const BASS = [0, -3, -7, -5];

const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

type Tone = { gain?: number; decay?: number; pan?: number; attack?: number; wet?: number; when?: number; type?: OscillatorType; slide?: number };

export class GlassSound {
  private bus: { ctx: AudioContext; out: GainNode; wet: GainNode; noise: AudioBuffer } | null = null;

  /** The way into the room, made at the first sound: browsers only allow one after a click or a key. */
  private open() {
    if (!isSoundOn()) return null;
    if (this.bus) return this.bus;
    const { ctx, out } = effectsBus(0.75);
    const room = ctx.createConvolver();
    room.buffer = tiledRoom(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    wet.connect(room).connect(out);
    return (this.bus = { ctx, out, wet, noise: whiteNoise(ctx, 1) });
  }

  hear(news: News, round: Round) {
    switch (news.what) {
      case "step":
        this.beat(round.steps);
        if (news.bounced) this.rail();
        return;
      case "pane":
        return this.place();
      case "knock":
        return this.pane(news.pane);
      case "shatter":
        return this.shatter();
      case "lit":
        return this.lit(news.touched);
      case "missed":
      case "back":
        return this.missed();
      case "wrong-colour":
      case "refused":
        return this.no();
    }
  }

  /** Lets the shared bus go of this game's own little room. */
  stop() {
    this.bus?.out.disconnect();
    this.bus = null;
  }

  private tone(frequency: number, { gain = 0.1, decay = 1, pan = 0, attack = 0.002, wet = 0.6, when = 0, type = "sine", slide = 1 }: Tone = {}) {
    const bus = this.open();
    if (!bus) return;
    const { ctx: audio, out, wet: room } = bus;
    const t = audio.currentTime + when;
    const wave = audio.createOscillator();
    wave.type = type;
    wave.frequency.setValueAtTime(frequency, t);
    if (slide !== 1) wave.frequency.exponentialRampToValueAtTime(frequency * slide, t + decay * 0.6);
    const level = audio.createGain();
    level.gain.setValueAtTime(0, t);
    level.gain.linearRampToValueAtTime(gain, t + attack);
    level.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    const side = audio.createStereoPanner();
    side.pan.value = pan;
    const send = audio.createGain();
    send.gain.value = wet;
    wave.connect(level).connect(side);
    side.connect(out);
    side.connect(send).connect(room);
    wave.start(t);
    wave.stop(t + decay + 0.05);
  }

  private hiss({ gain = 0.05, decay = 0.08, pitch = 3000, when = 0, wet = 0.2 }) {
    const bus = this.open();
    if (!bus) return;
    const { ctx: audio, out, wet: room, noise } = bus;
    const t = audio.currentTime + when;
    const source = audio.createBufferSource();
    source.buffer = noise;
    const band = audio.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = pitch;
    const level = audio.createGain();
    level.gain.setValueAtTime(gain, t);
    level.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    const send = audio.createGain();
    send.gain.value = wet;
    source.connect(band).connect(level);
    level.connect(out);
    level.connect(send).connect(room);
    source.start(t, Math.random() * 0.5, decay + 0.05);
  }

  /** A struck glass bar: left to right is low to high. */
  pane({ c, r }: Cell, gain = 1) {
    const place = Math.round((c / (COLS - 1)) * 11) + (r < ROWS / 2 ? 2 : 0);
    const note = ROOT + 12 + 12 * Math.floor(place / 5) + SCALE[place % 5];
    const f = hertz(note);
    const pan = (c / (COLS - 1)) * 1.4 - 0.7;
    this.tone(f, { gain: 0.17 * gain, decay: 2.1, pan });
    this.tone(f * 2.76, { gain: 0.05 * gain, decay: 0.8, pan });
    this.tone(f * 5.4, { gain: 0.022 * gain, decay: 0.3, pan });
  }

  /** One cell further: a tick, and on the bar line a soft bass note. */
  private beat(step: number) {
    this.hiss({ gain: step % 2 ? 0.012 : 0.022, decay: 0.03, pitch: step % 4 ? 5200 : 2600, wet: 0.05 });
    if (step % 8 === 0) {
      const f = hertz(ROOT - 12 + BASS[(step / 8) % 4]);
      this.tone(f, { gain: 0.13, decay: 1.9, attack: 0.02, wet: 0.2 });
      this.tone(f * 2, { gain: 0.05, decay: 1.6, attack: 0.05, wet: 0.5, type: "triangle" });
    }
  }

  private rail() {
    this.tone(150, { gain: 0.1, decay: 0.12, slide: 0.6, wet: 0.1 });
  }

  private place() {
    this.hiss({ gain: 0.06, decay: 0.05, pitch: 1800 });
    this.tone(hertz(ROOT + 36), { gain: 0.03, decay: 0.3 });
  }

  private lit(touched: number) {
    const notes = Math.min(8, 4 + touched);
    for (let i = 0; i < notes; i++) this.tone(hertz(ROOT + 24 + 12 * Math.floor(i / 5) + SCALE[i % 5]), { gain: 0.075, decay: 1.6, when: i * 0.045, wet: 1 });
  }

  private missed() {
    this.tone(hertz(ROOT + 10), { gain: 0.1, decay: 0.8, slide: 0.7, type: "triangle" });
    this.tone(hertz(ROOT + 4), { gain: 0.08, decay: 1.1, slide: 0.7, type: "triangle", when: 0.12 });
  }

  private shatter() {
    for (let i = 0; i < 9; i++) {
      this.tone(2200 + Math.random() * 4200, { gain: 0.03, decay: 0.2 + Math.random() * 0.3, when: i * 0.022, pan: Math.random() - 0.5 });
      this.hiss({ gain: 0.05, decay: 0.07, pitch: 5000 + i * 400, when: i * 0.018 });
    }
  }

  private no() {
    this.tone(180, { gain: 0.08, decay: 0.15, type: "triangle" });
  }
}

function whiteNoise(audio: AudioContext, seconds: number) {
  const buffer = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** The echo of a tall tiled room. */
function tiledRoom(audio: AudioContext) {
  const length = audio.sampleRate * 2.6;
  const buffer = audio.createBuffer(2, length, audio.sampleRate);
  for (const channel of [0, 1]) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.2;
  }
  return buffer;
}
