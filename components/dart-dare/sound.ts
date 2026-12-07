"use client";

import { useEffect, useState } from "react";
import { effectsBus, isSoundOn } from "@/lib/kit/sound";
import type { GameDirector } from "./play/director";

/*
 * Dart Dare's sounds, synthesised: the swing's whoosh, a thunk that deepens
 * towards the gold, the clatter of a miss and the crowd's "ooh", a cheer and
 * a bell for a bullseye, fireworks or a party horn for the win, and under it
 * all the fair's murmur. Everything runs through the collection's effects
 * bus, so the top bar's mute and the volume apply. Nothing plays until the
 * player has pressed something, as browsers require.
 */

type Bus = ReturnType<typeof effectsBus>;

class FairSound {
  private bus: Bus | null = null;
  private noise: AudioBuffer | null = null;
  private bed: { source: AudioBufferSourceNode; gain: GainNode } | null = null;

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

  private burst(delay: number, length: number, type: BiquadFilterType, from: number, to: number, level: number, q = 1) {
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

  private tone(delay: number, length: number, from: number, to: number, level: number, type: OscillatorType = "sine") {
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

  whoosh() {
    this.burst(0, 0.32, "bandpass", 700, 2600, 0.22, 1.4);
  }

  /** Deeper and fuller the closer to the gold: the board is thickest at its heart. */
  thunk(points: number) {
    const depth = points / 40;
    this.tone(0, 0.18, 190 - depth * 60, 70, 0.55, "triangle");
    this.burst(0, 0.06, "lowpass", 2400, 600, 0.35);
    this.tone(0.005, 0.12, 900 + depth * 300, 500, 0.06, "square");
  }

  clatter() {
    // The dart hits the frame, then the counter, and skitters.
    for (const [delay, pitch, level] of [
      [0, 2600, 0.25],
      [0.16, 3100, 0.18],
      [0.27, 2300, 0.12],
      [0.34, 2800, 0.08],
    ] as const) {
      this.burst(delay, 0.05, "bandpass", pitch, pitch * 0.9, level, 6);
      this.tone(delay, 0.08, pitch * 1.3, pitch * 1.1, level * 0.2, "square");
    }
    this.ooh();
  }

  /** A crowd's falling "ooh": voiced noise through a vowel that slides down. */
  private ooh() {
    this.burst(0.15, 0.9, "bandpass", 520, 330, 0.16, 5);
    this.burst(0.15, 0.9, "bandpass", 900, 700, 0.07, 6);
  }

  cheer(level = 1) {
    for (let i = 0; i < 6; i++) this.burst(i * 0.05, 1.1 + i * 0.08, "bandpass", 1400 + i * 160, 1000 + i * 120, 0.06 * level, 1.2);
  }

  bell() {
    for (const [ratio, level] of [
      [1, 0.2],
      [2.76, 0.07],
      [5.4, 0.04],
    ] as const) {
      this.tone(0.02, 1.6, 880 * ratio, 870 * ratio, level);
    }
  }

  fireworks() {
    for (let i = 0; i < 10; i++) {
      const delay = 0.4 + i * 0.32 + Math.random() * 0.15;
      this.tone(delay - 0.35, 0.35, 300, 1400, 0.03, "sine");
      this.burst(delay, 0.5, "lowpass", 1600, 120, 0.4);
      for (let k = 0; k < 6; k++) this.burst(delay + 0.2 + k * 0.07, 0.04, "highpass", 5000, 4000, 0.06);
    }
  }

  horn() {
    this.tone(0, 0.5, 520, 560, 0.08, "sawtooth");
    this.tone(0.55, 0.7, 560, 700, 0.08, "sawtooth");
  }

  /** The fair's murmur: low, soft, always there while a game is on screen. */
  murmur(on: boolean) {
    if (!on) {
      if (this.bed) {
        const { ctx } = this.bus!;
        this.bed.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
        this.bed.source.stop(ctx.currentTime + 1.5);
        this.bed = null;
      }
      return;
    }
    if (this.bed) return;
    const audio = this.ready();
    if (!audio) return;
    const { ctx, out } = audio;
    const source = ctx.createBufferSource();
    source.buffer = audio.noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 420;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.gain.setTargetAtTime(0.035, ctx.currentTime, 0.8);
    source.connect(filter).connect(gain).connect(out);
    source.start();
    this.bed = { source, gain };
  }
}

const isDark = () => document.documentElement.dataset.theme === "dark";

/** Plays a game's sounds from its director's events; the murmur pauses with the game. */
export function useGameSound(director: GameDirector, hidden: boolean) {
  const [sound] = useState(() => new FairSound());

  useEffect(() => {
    const stop = director.onEvent((event) => {
      if (event.kind === "release") {
        sound.murmur(true);
        sound.whoosh();
      } else if (event.kind === "landed") {
        const points = event.result.scored.points;
        if (points === 0) sound.clatter();
        else sound.thunk(points);
        if (points === 40) {
          sound.bell();
          sound.cheer();
        }
      } else if (event.kind === "won") {
        sound.cheer(1.4);
        if (isDark()) sound.fireworks();
        else sound.horn();
      }
    });
    const quiet = () => sound.murmur(false);
    window.addEventListener("pagehide", quiet);
    return () => {
      stop();
      quiet();
      window.removeEventListener("pagehide", quiet);
    };
  }, [director, sound]);

  // Paused or behind the Story, the fair goes quiet; the next throw brings it back.
  useEffect(() => {
    if (hidden) sound.murmur(false);
  }, [hidden, sound]);
}
