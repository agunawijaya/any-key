"use client";

import { useEffect, useState } from "react";
import { effectsBus, isSoundOn } from "@/lib/kit/sound";
import type { GameDirector } from "./play/director";
import type { Venue } from "./venues/venue";

/*
 * Dart Dare's sounds, synthesised. This file holds the synthesiser and the
 * recipes every venue shares (the whoosh, the thunk, a cheer); each venue
 * composes its own bed and reactions from them in its folder. Everything
 * runs through the collection's effects bus, so the top bar's mute and the
 * volume apply. Nothing plays until the player has pressed something, as
 * browsers require.
 */

type Bus = ReturnType<typeof effectsBus>;

/** Something that keeps sounding until it is stopped: a venue's bed. */
export type Bed = { stop(): void };

export class Synth {
  private bus: Bus | null = null;
  private noise: AudioBuffer | null = null;
  private crackle: AudioBuffer | null = null;

  private ready() {
    if (!isSoundOn()) return null;
    this.bus ??= effectsBus(0.6);
    if (!this.noise) {
      const { ctx } = this.bus;
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return { ...this.bus, noise: this.noise };
  }

  /** Filtered noise with a quick rise and a fall: thuds, hisses, clicks, a crowd's vowel. */
  burst(delay: number, length: number, type: BiquadFilterType, from: number, to: number, level: number, q = 1) {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const at = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    source.buffer = audio.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(level, at + Math.min(0.03, length / 3));
    env.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(env).connect(out);
    source.start(at, Math.random() * 1.5);
    source.stop(at + length + 0.05);
  }

  /** One pitched note gliding from one frequency to another as it dies away. */
  tone(delay: number, length: number, from: number, to: number, level: number, type: OscillatorType = "sine") {
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(level, at + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(env).connect(out);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }

  /** Endless filtered noise, faded in: room tone, a fan, a crowd. `crackle` swaps the hiss for a worn record's clicks. */
  noiseLoop(type: BiquadFilterType, frequency: number, q: number, level: number, crackle = false): Bed | null {
    const audio = this.ready();
    if (!audio) return null;
    const { ctx, out } = audio;
    const source = ctx.createBufferSource();
    source.buffer = crackle ? this.crackleBuffer(ctx) : audio.noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.gain.setTargetAtTime(level, ctx.currentTime, 0.8);
    source.connect(filter).connect(gain).connect(out);
    source.start();
    return { stop: () => fadeOut(ctx, gain, source) };
  }

  /** A steady pitch under everything: mains hum, a tube's whine. */
  toneLoop(frequency: number, level: number, type: OscillatorType = "sine"): Bed | null {
    const audio = this.ready();
    if (!audio) return null;
    const { ctx, out } = audio;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.gain.setTargetAtTime(level, ctx.currentTime, 0.8);
    osc.connect(gain).connect(out);
    osc.start();
    return { stop: () => fadeOut(ctx, gain, osc) };
  }

  /** Two seconds of near silence sprinkled with clicks and pops, the sound of dust in a groove. */
  private crackleBuffer(ctx: AudioContext) {
    if (this.crackle) return this.crackle;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.04;
      if (Math.random() < 0.0009) data[i] = (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.6);
    }
    this.crackle = buffer;
    return buffer;
  }
}

function fadeOut(ctx: AudioContext, gain: GainNode, source: AudioScheduledSourceNode) {
  gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
  source.stop(ctx.currentTime + 1.5);
}

/** Several beds as one. */
export const beds = (...parts: (Bed | null)[]): Bed => ({ stop: () => parts.forEach((p) => p?.stop()) });

/* ---------- Recipes every venue can use ---------- */

/** The dart leaving the hand. */
export function whoosh(synth: Synth, level = 0.22, pitch = 1) {
  synth.burst(0, 0.32, "bandpass", 700 * pitch, 2600 * pitch, level, 1.4);
}

/** Deeper and fuller the closer to the gold: the board is thickest at its heart. `muffle` softens the click on top. */
export function thunk(synth: Synth, points: number, muffle = 0) {
  const depth = points / 40;
  synth.tone(0, 0.18, 190 - depth * 60, 70, 0.55, "triangle");
  synth.burst(0, 0.06, "lowpass", 2400 * (1 - muffle * 0.7), 600, 0.35);
  if (muffle < 1) synth.tone(0.005, 0.12, 900 + depth * 300, 500, 0.06 * (1 - muffle), "square");
}

/** A few voices of cheering, louder with `level`. */
export function cheer(synth: Synth, level = 1) {
  for (let i = 0; i < 6; i++) synth.burst(i * 0.05, 1.1 + i * 0.08, "bandpass", 1400 + i * 160, 1000 + i * 120, 0.06 * level, 1.2);
}

/** A falling "ooh" or "aww": voiced noise through a vowel that slides down. */
export function groan(synth: Synth, delay = 0.15, level = 1) {
  synth.burst(delay, 0.9, "bandpass", 520, 330, 0.16 * level, 5);
  synth.burst(delay, 0.9, "bandpass", 900, 700, 0.07 * level, 6);
}

/* ---------- Playing a game ---------- */

const isDark = () => document.documentElement.dataset.theme === "dark";

/** The bed of whichever venue is on screen; it changes with the next throw if the venue does. */
class BedPlayer {
  private playing: { venue: string; bed: Bed } | null = null;

  constructor(private readonly synth: Synth) {}

  play(venue: Venue) {
    if (this.playing?.venue === venue.id) return;
    this.stop();
    const bed = venue.sounds?.bed(this.synth) ?? null;
    if (bed) this.playing = { venue: venue.id, bed };
  }

  stop() {
    this.playing?.bed.stop();
    this.playing = null;
  }
}

/** Plays a game's sounds from its director's events, in the venue on screen; the bed pauses with the game. */
export function useGameSound(director: GameDirector, hidden: boolean) {
  const [sound] = useState(() => {
    const synth = new Synth();
    return { synth, bed: new BedPlayer(synth) };
  });

  useEffect(() => {
    const { synth, bed } = sound;
    const stop = director.onEvent((event) => {
      const venue = director.scene.venue;
      const sounds = venue.sounds;
      if (event.kind === "release") {
        bed.play(venue);
        sounds?.release(synth);
      } else if (event.kind === "landed") {
        const points = event.result.scored.points;
        if (points === 0) sounds?.miss(synth);
        else sounds?.thunk(synth, points);
        if (points === 40) sounds?.bullseye(synth);
      } else if (event.kind === "won") {
        sounds?.win(synth, isDark());
      }
    });
    const quiet = () => bed.stop();
    window.addEventListener("pagehide", quiet);
    return () => {
      stop();
      quiet();
      window.removeEventListener("pagehide", quiet);
    };
  }, [director, sound]);

  // Paused or behind the Story, the venue goes quiet; the next throw brings it back.
  useEffect(() => {
    if (hidden) sound.bed.stop();
  }, [hidden, sound]);
}
