"use client";

import { effectsBus, isSoundOn } from "@/lib/kit/sound";

/*
 * The book's few sounds, made in Web Audio: a paper rustle when a page
 * turns (filtered noise with a quick swell and fall) and a soft two-note
 * chime for a right answer. Quiet by design; the master volume and mute in
 * the top bar govern both.
 */

let bus: ReturnType<typeof effectsBus> | null = null;

function output() {
  if (!isSoundOn()) return null;
  bus ??= effectsBus(0.5);
  return bus;
}

export function playPageTurn() {
  const out = output();
  if (!out) return;
  const { ctx } = out;
  const length = 0.42;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.setValueAtTime(1800, ctx.currentTime);
  band.frequency.linearRampToValueAtTime(3600, ctx.currentTime + length);
  band.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.12);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + length);
  noise.connect(band).connect(gain).connect(out.out);
  noise.start();
}

export function playRight() {
  const out = output();
  if (!out) return;
  const { ctx } = out;
  [659.25, 987.77].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    const start = ctx.currentTime + i * 0.11;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.6);
    osc.connect(gain).connect(out.out);
    osc.start(start);
    osc.stop(start + 0.65);
  });
}
