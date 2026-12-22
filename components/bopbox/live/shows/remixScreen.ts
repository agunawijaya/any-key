import { contrast, mix } from "@/lib/kit/color";
import type { Performance } from "@/lib/music/perform/cues";
import { clamp, cssFont, ease, roundRect } from "../paint";
import type { FrameInfo, Theme } from "../stage";
import { chapterAt, drumBar, ENVELOPE_POINTS, type RemixStory, type RollNote, type StepId } from "./remixStory";

/*
 * The robot lab's wall screen: the making of this tune's remix, told in six
 * chapters timed to the music (listening, choosing a genre, reshaping the
 * melody, the beat, harmony and bass, mixing), then a live view that stays
 * while the remix plays. Every number and note on it is read from the
 * arrangement that is playing; the remixes were written ahead of time as
 * rules in code, and the screen acts out those rules with the real data.
 *
 * Drawn in its own 240 × 135 space. The smallest type is 12 units, which
 * is 12 px on the 1280 × 720 studio, where the screen is about 245 px wide.
 */

export const SCREEN_W = 240;
export const SCREEN_H = 135;

const BODY = { x0: 8, x1: 232, y0: 24, y1: 112 };
const SMALL = 12;

type Ink = {
  bg0: string;
  bg1: string;
  bar: string;
  text: string;
  dim: string;
  faint: string;
  accent: string;
  accentText: string;
  drums: Record<"Kick" | "Snare" | "Hats" | "Perc", string>;
  meterLow: string;
  meterHigh: string;
};

/** Night: a deep glowing panel. Day: a bright, paper-white one with darker inks for contrast. */
const INKS: Record<Theme, Ink> = {
  dark: {
    bg0: "#0a1026",
    bg1: "#141c40",
    bar: "rgba(92, 242, 255, 0.08)",
    text: "#eaf6ff",
    dim: "#93a6cf",
    faint: "rgba(147, 166, 207, 0.22)",
    accent: "#5cf2ff",
    accentText: "#5cf2ff",
    drums: { Kick: "#ff5aa0", Snare: "#5cf2ff", Hats: "#ffd24a", Perc: "#8cff9e" },
    meterLow: "#5cf2ff",
    meterHigh: "#ff5aa0",
  },
  light: {
    bg0: "#ffffff",
    bg1: "#eaf1fa",
    bar: "rgba(20, 60, 120, 0.06)",
    text: "#13203c",
    dim: "#4f5f84",
    faint: "rgba(20, 40, 80, 0.14)",
    accent: "#0a9fc4",
    accentText: "#086680",
    drums: { Kick: "#d42a6e", Snare: "#0a8fb0", Hats: "#c48600", Perc: "#1f9d4c" },
    meterLow: "#0a9fc4",
    meterHigh: "#d42a6e",
  },
};

type Fonts = { sans: string; mono: string };

/** What a chapter painter gets: where it is in its chapter, and how to draw. */
type Moment = {
  ctx: CanvasRenderingContext2D;
  frame: FrameInfo;
  ink: Ink;
  /** 0..1 through the chapter. */
  p: number;
  /** An animation running between two points of the chapter; complete at once with reduced motion. */
  phase: (from: number, to: number) => number;
};

export class RemixScreen {
  private readonly perf: Performance;
  private readonly story: RemixStory;
  private fonts?: Fonts;
  private waveform?: Path2D;
  private readonly bars: number;

  constructor(perf: Performance, story: RemixStory) {
    this.perf = perf;
    this.story = story;
    this.bars = perf.arrangement.grid.length;
  }

  /** The step's colour: the screen's light changes with it, at night it tints the room. */
  glowColor(t: number, theme: Theme) {
    const { step } = chapterAt(this.story, t);
    if (step?.id === "reshape") return this.story.remix.leadColor;
    if (step?.id === "beat") return INKS[theme].drums.Kick;
    return INKS[theme].accent;
  }

  /** Paints the screen into a context already moved to the screen's top-left corner and scaled to its units. */
  draw(ctx: CanvasRenderingContext2D, frame: FrameInfo) {
    const ink = INKS[frame.theme];
    this.fonts ??= { sans: cssFont("--font-geist-sans", "sans-serif"), mono: cssFont("--font-geist-mono", "monospace") };
    const { step, index, progress } = chapterAt(this.story, frame.t);
    const moment: Moment = {
      ctx,
      frame,
      ink,
      p: progress,
      phase: (from, to) => (frame.reduced ? 1 : ease((progress - from) / (to - from))),
    };
    ctx.save();
    ctx.clip(roundRect(0, 0, SCREEN_W, SCREEN_H, 4));
    const bg = ctx.createLinearGradient(0, 0, 0, SCREEN_H);
    bg.addColorStop(0, ink.bg0);
    bg.addColorStop(1, ink.bg1);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    this.header(moment, step?.title ?? "Now playing", index);
    if (!step) this.live(moment);
    else this.chapter(step.id, moment);
    this.log(moment, step ? step.log : this.liveLog(frame.beat), !step);
    ctx.restore();
  }

  private chapter(id: StepId, m: Moment) {
    const painters: Record<StepId, (m: Moment) => void> = {
      listen: (x) => this.listen(x),
      genre: (x) => this.genre(x),
      reshape: (x) => this.reshape(x),
      beat: (x) => this.beat(x),
      harmony: (x) => this.harmony(x),
      mix: (x) => this.mix(x),
    };
    painters[id](m);
  }

  // ---------- Frame: the header and the log ----------

  private header({ ctx, ink, p, frame }: Moment, title: string, index: number) {
    ctx.fillStyle = ink.bar;
    ctx.fillRect(0, 0, SCREEN_W, 18);
    // Six dots: the chapters done, the one running, the ones to come.
    for (let i = 0; i < 6; i++) {
      const x = 9 + i * 7;
      ctx.beginPath();
      ctx.arc(x, 9, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = i < index || index >= 6 ? ink.accent : i === index ? ink.text : ink.faint;
      ctx.fill();
    }
    this.text(ctx, title, 54, 9.5, { size: SMALL, weight: 600, color: ink.text, maxWidth: 120 });
    const remaining = index < 6 ? `${index + 1} of 6` : clock(frame.t, this.story.duration);
    this.text(ctx, remaining, 232, 9.5, { size: SMALL, color: ink.dim, align: "right", font: "mono" });
    if (index < 6) {
      ctx.fillStyle = ink.accent;
      ctx.fillRect(0, 17, SCREEN_W * p, 1);
    }
  }

  private log({ ctx, ink, p, frame }: Moment, line: string, live: boolean) {
    ctx.fillStyle = ink.bar;
    ctx.fillRect(0, 116, SCREEN_W, SCREEN_H - 116);
    // The line types itself out in the first fifth of the chapter, like a command being run.
    const typed = live || frame.reduced ? line.length : Math.round(line.length * clamp(p * 5));
    const shown = line.slice(0, typed);
    const width = this.text(ctx, shown, 8, 126, { size: SMALL, color: ink.accentText, font: "mono", maxWidth: 216 });
    const on = frame.reduced || Math.floor(frame.wall * 2.2) % 2 === 0;
    if (on) {
      ctx.fillStyle = ink.accentText;
      ctx.fillRect(8 + width + 1.5, 120, 6, 11);
    }
  }

  private liveLog(beat: number) {
    const bar = Math.min(this.bars, this.perf.bar(beat).index + 1);
    return `> playing · bar ${bar} of ${this.bars}`;
  }

  // ---------- 1. Listening ----------

  private listen(m: Moment) {
    const { ctx, ink, phase } = m;
    const { original } = this.story;
    const box = { x0: BODY.x0, x1: 128, y0: 38, y1: 110 };
    this.panel(ctx, ink, box);
    const sweep = phase(0.02, 0.5);
    const range = pitchRange(original.melody);
    this.roll(ctx, original.melody, original.span, box, range, ink.text, { reveal: sweep, alpha: 0.9 });
    if (sweep < 1) this.sweepLine(ctx, ink, box, sweep);
    this.text(ctx, "the tune as written", box.x0, 30, { size: SMALL, color: ink.dim });
    const facts: [string, string][] = [
      ["key", original.key],
      ["tempo", `${original.bpm} bpm`],
      ["metre", original.meter],
      ["range", original.range],
    ];
    facts.forEach(([label, value], i) => {
      const show = phase(0.3 + i * 0.08, 0.38 + i * 0.08);
      if (show <= 0) return;
      const y = 40 + i * 20;
      ctx.globalAlpha = show;
      this.text(ctx, label, 136, y, { size: SMALL, color: ink.dim });
      this.text(ctx, value, 232, y, { size: 13, weight: 700, color: ink.text, align: "right", maxWidth: 62 });
      ctx.globalAlpha = 1;
    });
  }

  // ---------- 2. Choosing a genre ----------

  private genre(m: Moment) {
    const { ctx, ink, phase } = m;
    const { candidates, genre, why } = this.story;
    const decided = phase(0.55, 0.68);
    const listAlpha = 1 - decided;
    if (listAlpha > 0) {
      ctx.globalAlpha = listAlpha;
      candidates.forEach((c, i) => {
        const y = 36 + i * 19;
        const fill = phase(0.04 + i * 0.04, 0.42) * c.fit;
        this.text(ctx, c.genre, BODY.x0, y, { size: SMALL, weight: c.chosen ? 700 : 400, color: c.chosen ? ink.text : ink.dim, maxWidth: 104 });
        ctx.fillStyle = ink.faint;
        ctx.fill(roundRect(118, y - 3, 114, 6, 3));
        ctx.fillStyle = c.chosen ? ink.accent : ink.dim;
        ctx.fill(roundRect(118, y - 3, Math.max(6, 114 * fill), 6, 3));
      });
      ctx.globalAlpha = 1;
    }
    if (decided > 0) {
      ctx.globalAlpha = decided;
      this.text(ctx, genre, BODY.x0, 36, { size: 18, weight: 700, color: ink.accentText, maxWidth: 224 });
      this.paragraph(ctx, why, BODY.x0, 58, 224, 14, 4, { size: SMALL, color: ink.text });
      ctx.globalAlpha = 1;
    }
  }

  // ---------- 3. Reshaping the melody ----------

  private reshape(m: Moment) {
    const { ctx, ink, phase } = m;
    const { original, remix } = this.story;
    const box = { x0: BODY.x0, x1: BODY.x1, y0: 40, y1: 110 };
    this.panel(ctx, ink, box);
    const morph = phase(0.22, 0.72);
    const before = original.melody.map((n) => ({ at: n.at / original.span, dur: n.dur / original.span, pitch: n.pitch }));
    const after = remix.lead.map((n) => ({ at: n.at / remix.span, dur: n.dur / remix.span, pitch: n.pitch }));
    const range = pitchRange([...before, ...after]);
    const x = (at: number) => box.x0 + 4 + at * (box.x1 - box.x0 - 8);
    const y = (pitch: number) => box.y1 - 5 - ((pitch - range.lo) / Math.max(1, range.hi - range.lo)) * (box.y1 - box.y0 - 10);
    const bar = clamp((box.y1 - box.y0 - 10) / Math.max(1, range.hi - range.lo), 2.4, 5);
    // The original stays as a faint ghost, so the move can be read.
    ctx.globalAlpha = 0.25 + 0.2 * (1 - morph);
    ctx.fillStyle = ink.dim;
    for (const n of before) ctx.fill(roundRect(x(n.at), y(n.pitch) - bar / 2, Math.max(1.5, x(n.at + n.dur) - x(n.at) - 0.6), bar, bar / 2));
    ctx.globalAlpha = 1;
    // Notes pair up in order and glide to their new time and pitch; extra notes fade in or out.
    const color = mix(ink.text, this.onScreen(remix.leadColor, ink), morph);
    const pairs = Math.max(before.length, after.length);
    for (let i = 0; i < pairs; i++) {
      const a = before[i];
      const b = after[i];
      const from = a ?? b!;
      const to = b ?? a!;
      const k = !a ? 1 : !b ? 0 : morph;
      const at = from.at + (to.at - from.at) * k;
      const dur = from.dur + (to.dur - from.dur) * k;
      const pitch = from.pitch + (to.pitch - from.pitch) * k;
      ctx.globalAlpha = !a ? morph : !b ? 1 - morph : 1;
      ctx.fillStyle = color;
      ctx.fill(roundRect(x(at), y(pitch) - bar / 2, Math.max(1.5, x(at + dur) - x(at) - 0.6), bar, bar / 2));
    }
    ctx.globalAlpha = 1;
    const was = `${original.meter} · ${original.bpm} bpm`;
    const now = `${remix.meter} · ${remix.bpm} bpm`;
    this.text(ctx, was, BODY.x0, 31, { size: SMALL, color: ink.dim });
    const arrow = phase(0.22, 0.4);
    ctx.globalAlpha = arrow;
    this.text(ctx, `→  ${now}`, 116, 31, { size: SMALL, weight: 700, color: ink.text });
    ctx.globalAlpha = 1;
  }

  // ---------- 4. Building the beat ----------

  private beat(m: Moment) {
    const { ctx, ink, frame, phase } = m;
    const rows = this.story.drumRows;
    if (!rows.length) {
      this.text(ctx, "No drum kit here.", 120, 58, { size: 16, weight: 700, color: ink.text, align: "center" });
      this.text(ctx, "The waltz keeps its own time.", 120, 80, { size: SMALL, color: ink.dim, align: "center" });
      return;
    }
    const pattern = drumBar(this.perf, this.story, frame.beat);
    const x0 = 46;
    const x1 = BODY.x1;
    const cell = (x1 - x0) / pattern.steps;
    const rowH = Math.min(20, (BODY.y1 - 30) / rows.length);
    const top = 30 + (BODY.y1 - 30 - rowH * rows.length) / 2;
    const now = Math.floor((frame.beat - pattern.at) * 4 + 1e-6);
    const built = Math.ceil(phase(0.02, 0.4) * pattern.steps);
    // A light runs along the step that is playing.
    if (now >= 0 && now < pattern.steps) {
      ctx.fillStyle = ink.faint;
      ctx.fillRect(x0 + now * cell, top - 3, cell, rowH * rows.length + 3);
    }
    rows.forEach((row, r) => {
      const y = top + r * rowH;
      this.text(ctx, row.label, BODY.x0, y + rowH / 2, { size: SMALL, color: ink.dim });
      const color = ink.drums[row.label];
      for (let s = 0; s < pattern.steps; s++) {
        const cx = x0 + s * cell + 0.8;
        const w = cell - 1.6;
        const h = rowH - 4;
        const vel = s < built ? pattern.rows[r][s] : 0;
        ctx.fillStyle = s % 4 === 0 ? mix(ink.bg1, ink.dim, 0.28) : mix(ink.bg1, ink.dim, 0.16);
        ctx.fill(roundRect(cx, y + 2, w, h, 1.6));
        if (!vel) continue;
        const hit = s === now;
        ctx.globalAlpha = hit ? 1 : 0.55 + (0.35 * vel) / 127;
        ctx.fillStyle = color;
        ctx.fill(roundRect(cx, y + 2, w, h, 1.6));
        if (hit) {
          ctx.globalAlpha = 0.35;
          ctx.fill(roundRect(cx - 1.2, y + 0.8, w + 2.4, h + 2.4, 2.2));
        }
        ctx.globalAlpha = 1;
      }
    });
  }

  // ---------- 5. Harmony and bass ----------

  private harmony(m: Moment) {
    const { ctx, ink, frame, phase } = m;
    const grid = this.perf.arrangement.grid;
    const here = this.perf.bar(frame.beat).index;
    const first = Math.max(0, Math.floor(here / 4) * 4);
    const last = Math.min(grid.length - 1, first + 3);
    const from = grid[first].at;
    const to = grid[last].at + grid[last].len;
    const x = (beat: number) => BODY.x0 + ((beat - from) / (to - from)) * (BODY.x1 - BODY.x0);
    const reveal = phase(0.02, 0.35);
    ctx.save();
    ctx.beginPath();
    ctx.rect(BODY.x0 - 1, BODY.y0, (BODY.x1 - BODY.x0) * reveal + 2, BODY.y1 - BODY.y0);
    ctx.clip();
    // Bar lines.
    ctx.strokeStyle = ink.faint;
    ctx.lineWidth = 0.8;
    for (let b = first; b <= last + 1; b++) {
      const bx = x(b <= last ? grid[b].at : to);
      ctx.beginPath();
      ctx.moveTo(bx, 28);
      ctx.lineTo(bx, BODY.y1);
      ctx.stroke();
    }
    // Chord symbols over the bars, each where it starts.
    let lastRight = -Infinity;
    for (const chord of this.story.chords) {
      if (chord.at + chord.dur <= from || chord.at >= to) continue;
      const cx = x(Math.max(chord.at, from)) + 3;
      if (cx < lastRight + 6) continue;
      const on = frame.beat >= chord.at && frame.beat < chord.at + chord.dur;
      const w = this.text(ctx, chord.symbol, cx, 39, { size: 15, weight: 700, color: on ? ink.accentText : ink.text, maxWidth: 52 });
      lastRight = cx + w;
    }
    this.bassLine(ctx, ink, from, to, x);
    ctx.restore();
    if (frame.beat >= from && frame.beat < to) {
      ctx.fillStyle = ink.accent;
      ctx.fillRect(x(frame.beat) - 0.4, 28, 0.8, BODY.y1 - 28);
    }
  }

  private bassLine(ctx: CanvasRenderingContext2D, ink: Ink, from: number, to: number, x: (beat: number) => number) {
    const id = this.story.bassTrackId;
    const cues = id ? this.perf.track(id) : undefined;
    if (!cues) return;
    const notes = cues.track.notes.filter((n) => n.at < to && n.at + n.dur > from);
    if (!notes.length) return;
    const lo = Math.min(...notes.map((n) => n.pitch));
    const hi = Math.max(...notes.map((n) => n.pitch));
    const y = (pitch: number) => BODY.y1 - 14 - ((pitch - lo) / Math.max(7, hi - lo)) * 42;
    const color = this.onScreen(cues.track.color, ink);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    notes.forEach((n, i) => (i ? ctx.lineTo(x(n.at), y(n.pitch)) : ctx.moveTo(x(n.at), y(n.pitch))));
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    for (const n of notes) ctx.fill(roundRect(x(n.at), y(n.pitch) - 2, Math.max(2, x(n.at + n.dur) - x(n.at) - 0.8), 4, 2));
    this.text(ctx, cues.track.name.toLowerCase(), BODY.x1, BODY.y1 + 1, { size: SMALL, color: ink.dim, align: "right", baseline: "bottom" });
  }

  // ---------- 6. Mixing, then the render ----------

  private mix(m: Moment) {
    const { ctx, ink, phase } = m;
    // The strips fade out before the render fades in: the two never share the screen.
    const out = phase(0.6, 0.66);
    if (out < 1) {
      ctx.globalAlpha = 1 - out;
      this.strips(m, BODY.y0 + 4);
      ctx.globalAlpha = 1;
      return;
    }
    const render = phase(0.66, 0.98);
    ctx.globalAlpha = phase(0.66, 0.7);
    this.text(ctx, render < 1 ? "Rendering…" : "Rendered", BODY.x0, 34, { size: 14, weight: 700, color: ink.text });
    this.text(ctx, `${Math.round(render * 100)}%`, BODY.x1, 34, { size: SMALL, color: ink.dim, align: "right", font: "mono" });
    this.wave(ctx, ink, { x0: BODY.x0, x1: BODY.x1, y0: 48, y1: 108 }, render, render);
    ctx.globalAlpha = 1;
  }

  /** One row per track: its colour, its name, and a meter that moves with its notes. */
  private strips({ ctx, ink, frame }: Moment, top: number) {
    const tracks = this.story.tracks;
    const columns = tracks.length > 4 ? 2 : 1;
    const perColumn = Math.ceil(tracks.length / columns);
    const rowH = Math.min(22, (BODY.y1 - top) / perColumn);
    const colW = (BODY.x1 - BODY.x0 - (columns - 1) * 10) / columns;
    tracks.forEach((track, i) => {
      const col = Math.floor(i / perColumn);
      const x = BODY.x0 + col * (colW + 10);
      const y = top + (i % perColumn) * rowH;
      const muted = frame.muted.has(track.id);
      ctx.fillStyle = this.onScreen(track.color, ink);
      ctx.globalAlpha = muted ? 0.3 : 1;
      ctx.fill(roundRect(x, y + 1, 4, 9, 1.5));
      this.text(ctx, track.name, x + 8, y + 6, { size: SMALL, color: muted ? ink.dim : ink.text, maxWidth: colW - 10 });
      this.meter(ctx, ink, x + 8, y + 13, colW - 10, muted ? 0 : this.level(track.id, track.drums, frame.t));
      ctx.globalAlpha = 1;
    });
  }

  private meter(ctx: CanvasRenderingContext2D, ink: Ink, x: number, y: number, w: number, level: number) {
    const segments = 14;
    const seg = w / segments;
    for (let s = 0; s < segments; s++) {
      const lit = s < Math.round(level * segments);
      ctx.fillStyle = lit ? mix(ink.meterLow, ink.meterHigh, s / segments) : ink.faint;
      ctx.fillRect(x + s * seg, y, seg - 1, 3.5);
    }
  }

  /** How loud a track is at `t`: a drum hit flicks the meter up and lets it fall, a held note holds it. */
  private level(id: string, drums: boolean, t: number) {
    const cues = this.perf.track(id);
    if (!cues) return 0;
    if (drums) {
      const { prev } = cues.lane.around(t);
      return prev ? Math.exp(-(t - prev.t) / 0.14) * (0.45 + (0.55 * prev.vel) / 127) : 0;
    }
    let level = 0;
    for (const hit of cues.lane.sounding(t)) level = Math.max(level, (hit.vel / 127) * (0.55 + 0.45 * Math.exp(-(t - hit.t) / 0.35)));
    return clamp(level);
  }

  // ---------- After the six chapters: the remix, live ----------

  private live(m: Moment) {
    const { ctx, ink, frame } = m;
    const { genre, remix, tracks } = this.story;
    this.text(ctx, genre, BODY.x0, 34, { size: 17, weight: 700, color: ink.accentText, maxWidth: 140 });
    this.text(ctx, `${remix.bpm} bpm · ${remix.meter} · ${tracks.length} tracks`, BODY.x0, 52, { size: SMALL, color: ink.dim, maxWidth: 140 });
    // A small meter bridge: one bar per track, in its colour.
    const bridge = { x0: 158, x1: BODY.x1, y0: 25, y1: 56 };
    const w = (bridge.x1 - bridge.x0) / tracks.length;
    tracks.forEach((track, i) => {
      const level = frame.muted.has(track.id) ? 0 : this.level(track.id, track.drums, frame.t);
      const h = Math.max(1.5, level * (bridge.y1 - bridge.y0));
      ctx.fillStyle = ink.faint;
      ctx.fillRect(bridge.x0 + i * w + 1, bridge.y0, w - 2, bridge.y1 - bridge.y0);
      ctx.fillStyle = this.onScreen(track.color, ink);
      ctx.fillRect(bridge.x0 + i * w + 1, bridge.y1 - h, w - 2, h);
    });
    const progress = clamp(frame.t / this.story.duration);
    this.wave(ctx, ink, { x0: BODY.x0, x1: BODY.x1, y0: 64, y1: 110 }, 1, progress);
    const px = BODY.x0 + progress * (BODY.x1 - BODY.x0);
    ctx.fillStyle = ink.text;
    ctx.fillRect(px - 0.5, 62, 1, 50);
  }

  /** The whole remix's loudness as a waveform: drawn up to `shown`, lit up to `played`. */
  private wave(ctx: CanvasRenderingContext2D, ink: Ink, box: Box, shown: number, played: number) {
    this.waveform ??= waveformPath(this.story.envelope);
    const w = box.x1 - box.x0;
    const h = box.y1 - box.y0;
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x0, box.y0, w * shown, h);
    ctx.clip();
    ctx.translate(box.x0, box.y0 + h / 2);
    ctx.scale(w / ENVELOPE_POINTS, h / 2);
    ctx.fillStyle = ink.faint;
    ctx.fill(this.waveform);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x0, box.y0, w * Math.min(shown, played), h);
    ctx.clip();
    ctx.translate(box.x0, box.y0 + h / 2);
    ctx.scale(w / ENVELOPE_POINTS, h / 2);
    ctx.fillStyle = ink.accent;
    ctx.fill(this.waveform);
    ctx.restore();
  }

  // ---------- Drawing helpers ----------

  /** A track's colour, deepened when it would vanish into the day screen (the white drum kit, say). */
  private onScreen(color: string, ink: Ink) {
    return contrast(color, ink.bg0) >= 2 ? color : mix(color, ink.text, 0.45);
  }

  private panel(ctx: CanvasRenderingContext2D, ink: Ink, box: Box) {
    ctx.fillStyle = ink.bar;
    ctx.fill(roundRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0, 3));
  }

  private sweepLine(ctx: CanvasRenderingContext2D, ink: Ink, box: Box, at: number) {
    ctx.fillStyle = ink.accent;
    ctx.fillRect(box.x0 + 4 + at * (box.x1 - box.x0 - 8) - 0.4, box.y0 + 2, 0.8, box.y1 - box.y0 - 4);
  }

  /** A piano roll of `notes` (beats over `span`) in a box; `reveal` draws only the first part of it. */
  private roll(ctx: CanvasRenderingContext2D, notes: RollNote[], span: number, box: Box, range: Range, color: string, { reveal = 1, alpha = 1 } = {}) {
    const x = (at: number) => box.x0 + 4 + (at / span) * (box.x1 - box.x0 - 8);
    const y = (pitch: number) => box.y1 - 5 - ((pitch - range.lo) / Math.max(1, range.hi - range.lo)) * (box.y1 - box.y0 - 10);
    const bar = clamp((box.y1 - box.y0 - 10) / Math.max(1, range.hi - range.lo), 2.4, 5);
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    for (const n of notes) {
      if (n.at / span > reveal) break;
      ctx.fill(roundRect(x(n.at), y(n.pitch) - bar / 2, Math.max(1.5, x(n.at + n.dur) - x(n.at) - 0.6), bar, bar / 2));
    }
    ctx.globalAlpha = 1;
  }

  /** Draws one line of text and returns its width. */
  private text(
    ctx: CanvasRenderingContext2D,
    value: string,
    x: number,
    y: number,
    { size, weight = 400, color, align = "left", baseline = "middle", font = "sans", maxWidth }: TextStyle,
  ) {
    ctx.font = `${weight} ${size}px ${this.fonts![font]}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    const width = ctx.measureText(value).width;
    if (maxWidth !== undefined && width > maxWidth) {
      ctx.fillText(value, x, y, maxWidth);
      return maxWidth;
    }
    ctx.fillText(value, x, y);
    return width;
  }

  /** Text wrapped to `width`, at most `lines` lines; the last one ends in an ellipsis if the text runs on. */
  private paragraph(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, width: number, leading: number, lines: number, style: TextStyle) {
    ctx.font = `${style.weight ?? 400} ${style.size}px ${this.fonts![style.font ?? "sans"]}`;
    const rows = wrap(value, width, (s) => ctx.measureText(s).width);
    rows.slice(0, lines).forEach((row, i) => {
      const cut = i === lines - 1 && rows.length > lines ? `${row}…` : row;
      this.text(ctx, cut, x, y + i * leading, { ...style, maxWidth: width });
    });
  }
}

type Box = { x0: number; x1: number; y0: number; y1: number };
type Range = { lo: number; hi: number };
type TextStyle = {
  size: number;
  weight?: number;
  color: string;
  align?: CanvasTextAlign;
  baseline?: CanvasTextBaseline;
  font?: keyof Fonts;
  maxWidth?: number;
};

function pitchRange(notes: { pitch: number }[]): Range {
  if (!notes.length) return { lo: 60, hi: 72 };
  const pitches = notes.map((n) => n.pitch);
  const lo = Math.min(...pitches);
  const hi = Math.max(...pitches);
  // A narrow tune still gets an octave of height, so its steps don't look like leaps.
  const pad = Math.max(0, 12 - (hi - lo)) / 2;
  return { lo: lo - pad - 1, hi: hi + pad + 1 };
}

/** The envelope as a closed shape, mirrored about its centre line: x in points, y in -1..1. */
function waveformPath(envelope: number[]) {
  const path = new Path2D();
  const shape = (v: number) => 0.06 + 0.94 * Math.sqrt(clamp(v));
  path.moveTo(0, 0);
  envelope.forEach((v, i) => path.lineTo(i + 0.5, -shape(v)));
  path.lineTo(envelope.length, 0);
  for (let i = envelope.length - 1; i >= 0; i--) path.lineTo(i + 0.5, shape(envelope[i]));
  path.closePath();
  return path;
}

function wrap(value: string, width: number, measure: (s: string) => number) {
  const rows: string[] = [];
  let row = "";
  for (const word of value.split(/\s+/)) {
    const next = row ? `${row} ${word}` : word;
    if (row && measure(next) > width) {
      rows.push(row);
      row = word;
    } else row = next;
  }
  if (row) rows.push(row);
  return rows;
}

function clock(t: number, total: number) {
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  return `${mmss(Math.max(0, t))} / ${mmss(total)}`;
}
