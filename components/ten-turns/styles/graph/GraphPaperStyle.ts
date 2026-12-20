/*
 * The 1970s Graph Paper: the pit as a pen plotter would draw it, on graph
 * paper by day and on a green phosphor screen by night. The plan is seen
 * from straight above, one cell to a square of the paper, with the pit's
 * circle plotted and its axes ticked; the kid and the rabbit stand on it as
 * pen sketches that the pen keeps going over. A pounce leaves a dotted
 * trajectory with its angle written beside it, the way the 1970s program
 * printed it, and a teletype in the margin types what happened.
 */

import { type Cell, inCircle } from "@/lib/ten-turns/geometry";
import type { RabbitKind } from "@/lib/ten-turns/lifeline";
import { type ArenaView, type BoardView, type KidView, type LifelineView, type RabbitView, type SceneFrame, type Spot, standingKid } from "../../scene/view";
import type { PitStyle, ReleaseMoment, ScreenSpot, StyleId } from "../style";
import { motionReduced } from "../motion";
import { MONO, type Sheet, sheetFor } from "./look";
import { ellipsePts, hatch, penFor, plottedRock, sketchKid, sketchRabbit, stroke } from "./plotter";
import { drawGraphRelease } from "./release";

const TAU = Math.PI * 2;
/** How many times a second the pen goes over the figures again. */
const REDRAWS = 4;
const LOG_LINES = 22;
/** A figure in the air is drawn this far up the sheet per unit of height, with a dotted drop line to its spot. */
const LIFT = 0.4;
/** How big the pen sketches are, in squares per unit of each figure's own drawing. */
const KID_SIZE = 1.5;
const RABBIT_SIZE = 1.35;

type Layout = { cx: number; cy: number; s: number; plot: { x: number; y: number; size: number }; log: { x: number; y: number; w: number; h: number } };

type Trail = { from: Spot; to: Spot; angle: number; age: number };

export class GraphPaperStyle implements PitStyle {
  readonly id: StyleId = "graph-paper";
  private sheet: Sheet = sheetFor(false);
  private width = 1;
  private height = 1;
  private dpr = 1;
  private board: BoardView | null = null;
  private layout: Layout = { cx: 0, cy: 0, s: 1, plot: { x: 0, y: 0, size: 1 }, log: { x: 0, y: 0, w: 1, h: 1 } };
  private paper: HTMLCanvasElement | null = null;
  /** What the teletype has typed, newest last. */
  private log: string[] = ["PIT PLOT   RUN 1", "--------------------------"];
  private trails: Trail[] = [];
  private last: { kid: Cell | null; leaping: Map<number, Spot>; ground: Map<number, Spot>; shout: string | null; moves: number } = { kid: null, leaping: new Map(), ground: new Map(), shout: null, moves: 0 };

  /** The plotter has only its own typewriter face, so the game's fonts go unused here. */
  constructor(private readonly ctx: CanvasRenderingContext2D) {}

  resize(width: number, height: number, dpr: number) {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.repaint();
  }

  setNight(night: boolean) {
    if (this.sheet.night === night) return;
    this.sheet = sheetFor(night);
    this.repaint();
  }

  setBoard(board: BoardView) {
    const changed = !this.board || this.board.radius !== board.radius;
    this.board = board;
    if (changed) this.repaint();
  }

  dispose() {
    this.paper = null;
  }

  /* ---------- Where things are ---------- */

  private fit() {
    const r = (this.board?.radius ?? 10) + 1.6;
    const logW = Math.max(220, this.width * 0.22);
    const size = Math.min(this.height * 0.9, this.width - logW - this.width * 0.1);
    const plot = { x: Math.max(this.width * 0.05, (this.width - logW - size) / 2), y: (this.height - size) / 2, size };
    this.layout = {
      cx: plot.x + size / 2,
      cy: plot.y + size / 2,
      s: size / (2 * r),
      plot,
      log: { x: plot.x + size + this.width * 0.03, y: plot.y, w: this.width - (plot.x + size + this.width * 0.03) - this.width * 0.03, h: size },
    };
  }

  project(spot: Spot, lift = 0): ScreenSpot {
    const l = this.layout;
    return { x: l.cx + spot.x * l.s, y: l.cy - spot.y * l.s - lift * l.s * LIFT, scale: l.s };
  }

  floorAt(x: number, y: number): Spot {
    const l = this.layout;
    return { x: (x - l.cx) / l.s, y: (l.cy - y) / l.s };
  }

  cellAt(x: number, y: number): Cell | null {
    const f = this.floorAt(x, y);
    const cell = { x: Math.round(f.x), y: Math.round(f.y) };
    return inCircle(cell, this.board?.radius ?? 10) ? cell : null;
  }

  /* ---------- The sheet, plotted once ---------- */

  private repaint() {
    if (this.width < 2) return;
    this.fit();
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(this.width * this.dpr);
    canvas.height = Math.round(this.height * this.dpr);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(this.dpr, this.dpr);
    this.plotSheet(ctx);
    this.paper = canvas;
  }

  private plotSheet(ctx: CanvasRenderingContext2D) {
    const sh = this.sheet;
    const l = this.layout;
    const radius = this.board?.radius ?? 10;
    ctx.fillStyle = sh.ground;
    ctx.fillRect(0, 0, this.width, this.height);
    if (!sh.night) {
      // The paper's tooth.
      for (let i = 0; i < 2500; i++) {
        ctx.fillStyle = `rgb(120 100 60 / ${Math.random() * 0.06})`;
        ctx.fillRect(Math.random() * this.width, Math.random() * this.height, 1.5, 1.5);
      }
    }
    // The grid: a line on every cell boundary, stronger every five.
    const first = Math.floor((0 - l.cx) / l.s);
    const last = Math.ceil((this.width - l.cx) / l.s);
    for (let k = first; k <= last; k++) {
      const x = l.cx + (k + 0.5) * l.s;
      ctx.strokeStyle = (k + 0.5) % 5 === 2.5 || (k + 0.5) % 5 === -2.5 ? sh.major : sh.minor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    const top = Math.floor((l.cy - this.height) / l.s);
    const bottom = Math.ceil(l.cy / l.s);
    for (let k = top; k <= bottom; k++) {
      const y = l.cy - (k + 0.5) * l.s;
      ctx.strokeStyle = (k + 0.5) % 5 === 2.5 || (k + 0.5) % 5 === -2.5 ? sh.major : sh.minor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
    // The margin rule beside the teletype.
    ctx.strokeStyle = sh.margin;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(l.log.x - this.width * 0.012, 0);
    ctx.lineTo(l.log.x - this.width * 0.012, this.height);
    ctx.stroke();

    const pen = penFor(sh, sh.ink, Math.max(1.4, l.s * 0.07), 3, 0.25);
    // The pit: a double circle, and its axes with ticks every cell and numbers every five.
    const circle = (r: number) => ellipsePts(l.cx, l.cy, r * l.s, r * l.s, 0, 160);
    stroke(ctx, circle(radius + 0.5), pen, true);
    stroke(ctx, circle(radius + 0.75), { ...pen, width: pen.width * 0.5 }, true);
    const axis = { ...pen, width: pen.width * 0.5 };
    stroke(ctx, [{ x: l.cx - (radius + 1.2) * l.s, y: l.cy }, { x: l.cx + (radius + 1.2) * l.s, y: l.cy }], axis, false, [l.s * 0.3, l.s * 0.15]);
    stroke(ctx, [{ x: l.cx, y: l.cy - (radius + 1.2) * l.s }, { x: l.cx, y: l.cy + (radius + 1.2) * l.s }], axis, false, [l.s * 0.3, l.s * 0.15]);
    ctx.font = `${Math.round(Math.max(10, l.s * 0.42))}px ${MONO}`;
    ctx.fillStyle = sh.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let k = -radius; k <= radius; k++) {
      const big = k % 5 === 0;
      const t = (big ? 0.3 : 0.15) * l.s;
      stroke(ctx, [{ x: l.cx + k * l.s, y: l.cy - t }, { x: l.cx + k * l.s, y: l.cy + t }], axis);
      stroke(ctx, [{ x: l.cx - t, y: l.cy - k * l.s }, { x: l.cx + t, y: l.cy - k * l.s }], axis);
      if (big && k !== 0) {
        ctx.fillText(String(k), l.cx + k * l.s, l.cy + l.s * 0.4);
        ctx.textAlign = "right";
        ctx.fillText(String(k), l.cx - l.s * 0.4, l.cy - k * l.s - l.s * 0.2);
        ctx.textAlign = "center";
      }
    }
    ctx.fillText("X", l.cx + (radius + 1.35) * l.s, l.cy - l.s * 0.25);
    ctx.fillText("Y", l.cx + l.s * 0.35, l.cy - (radius + 1.55) * l.s);
    // Compass bearings round the circle, as the program counted them: 0 east, 90 north.
    ctx.fillStyle = sh.note;
    for (const deg of [0, 45, 90, 135, 180, 225, 270, 315]) {
      const a = (deg * Math.PI) / 180;
      const r = radius + 1.15;
      ctx.fillText(`${deg}°`, l.cx + Math.cos(a) * r * l.s, l.cy - Math.sin(a) * r * l.s - l.s * 0.2);
    }
    // The title block in the corner.
    const box = { x: l.log.x, y: l.log.y + l.log.h - l.s * 2.6, w: Math.min(l.log.w, l.s * 8), h: l.s * 2.4 };
    stroke(ctx, [{ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y }, { x: box.x + box.w, y: box.y + box.h }, { x: box.x, y: box.y + box.h }], axis, true);
    ctx.textAlign = "left";
    ctx.fillStyle = sh.ink;
    ctx.font = `${Math.round(Math.max(10, l.s * 0.45))}px ${MONO}`;
    ctx.fillText("PIT PLAN   SCALE 1 SQ = 1 STEP", box.x + l.s * 0.25, box.y + l.s * 0.3);
    ctx.fillText(`RADIUS ${radius}   SHEET 1 OF 1`, box.x + l.s * 0.25, box.y + l.s * 1.0);
    ctx.fillText("DRAWN BY THE PLOTTER", box.x + l.s * 0.25, box.y + l.s * 1.7);
  }

  /* ---------- A frame ---------- */

  render(frame: SceneFrame) {
    const ctx = this.ctx;
    if (!this.paper) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.drawImage(this.paper, 0, 0, this.width, this.height);
    const l = this.layout;
    // Under reduced motion the pen stops going over its lines.
    const tick = motionReduced() ? 0 : Math.floor(frame.time * REDRAWS);
    this.listen(frame);

    this.drawBoard(frame.board, tick);
    this.drawMarks(frame);
    if (frame.lifeline) this.drawLifeline(frame.lifeline, frame.kid, tick);
    if (frame.arena) this.drawArena(frame.arena, tick);
    this.drawTrails(frame, tick);
    for (const land of frame.effects.landing) this.target(land.at, land.closeness, tick);

    type Item = { y: number; draw: () => void };
    const items: Item[] = [];
    frame.rabbits.forEach((r, i) => items.push({ y: r.at.y, draw: () => this.figureRabbit(r, tick + i * 3) }));
    if (frame.kid) {
      const kid = frame.kid;
      items.push({ y: kid.at.y - 0.01, draw: () => (kid.pose === "hidden" ? this.peek(kid.at, frame.time) : this.figureKid(kid, tick)) });
    }
    if (frame.lifeline) {
      const friend = frame.lifeline.rescuer;
      items.push({ y: 99, draw: () => this.figureFriend(friend, tick) });
    }
    items.sort((a, b) => b.y - a.y);
    for (const item of items) item.draw();

    for (const d of frame.effects.dust) this.scribble(d.at, d.age, d.size, tick);
    for (const s of frame.effects.stars) this.asterisks(s.at, s.lift, frame.time);
    for (const f of frame.effects.flying) {
      if (f.kind === "hat") this.hat(this.project(f.at, f.lift), l.s, f.spin, tick);
      else this.carrot(this.project(f.at, f.lift), l.s * 0.8, f.spin, tick);
    }
    if (frame.effects.burp) this.burp(frame.effects.burp.at, frame.effects.burp.age);
    if (frame.effects.dusk) this.dusk(frame.effects.dusk);
    if (frame.effects.shout) this.stamp(frame.effects.shout.text, frame.effects.shout.at, frame.effects.shout.lift);
    this.typeLog(frame.time);
    if (frame.effects.blackout > 0) this.tear(frame.effects.blackout);
    if (frame.effects.pageTurn) this.newSheet(frame.effects.pageTurn.amount, frame.effects.pageTurn.title, frame.effects.pageTurn.line);
    this.finish();
  }

  renderRelease(moment: ReleaseMoment) {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    drawGraphRelease(this.ctx, this.sheet, this.width, this.height, moment);
    this.finish();
  }

  /* ---------- The teletype ---------- */

  /** Watches the frames for things worth typing: steps, pounces and landings, shouts. */
  private listen(frame: SceneFrame) {
    const kid = frame.kid;
    if (kid && kid.lift < 0.05 && kid.pose !== "fall") {
      const cell = { x: Math.round(kid.at.x), y: Math.round(kid.at.y) };
      if (!this.last.kid || this.last.kid.x !== cell.x || this.last.kid.y !== cell.y) {
        if (this.last.kid) this.type(`T${String(++this.last.moves).padStart(2, "0")} YOU TO ${pair(cell)}`);
        else this.type(`DROP AT ${pair(cell)}`);
        this.last.kid = cell;
      }
    }
    frame.rabbits.forEach((r, i) => {
      const leaping = this.last.leaping.get(i);
      if (r.pose === "leap") {
        if (!leaping) {
          const from = this.last.ground.get(i) ?? r.at;
          this.last.leaping.set(i, from);
          const target = frame.effects.landing[0]?.at ?? r.at;
          const angle = bearing(from, target);
          this.type(`    POUNCE ${String(angle).padStart(3, " ")}°`);
        }
      } else {
        if (leaping) {
          const angle = bearing(leaping, r.at);
          this.trails.push({ from: leaping, to: { ...r.at }, angle, age: 0 });
          if (this.trails.length > 6) this.trails.shift();
          this.type(`    LANDS ${pair({ x: Math.round(r.at.x), y: Math.round(r.at.y) })}`);
          this.last.leaping.delete(i);
        }
        this.last.ground.set(i, { ...r.at });
      }
    });
    const shout = frame.effects.shout?.text ?? null;
    if (shout && shout !== this.last.shout) this.type(`*** ${shout.replace(/[!.]/g, "").toUpperCase()} ***`);
    this.last.shout = shout;
  }

  private type(line: string) {
    this.log.push(line);
    if (this.log.length > LOG_LINES) this.log.splice(2, this.log.length - LOG_LINES);
  }

  private typeLog(time: number) {
    const ctx = this.ctx;
    const sh = this.sheet;
    const l = this.layout.log;
    const size = Math.max(11, Math.min(18, l.w / 17));
    ctx.save();
    ctx.font = `${Math.round(size)}px ${MONO}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = sh.note;
    if (sh.night) {
      ctx.shadowColor = sh.note;
      ctx.shadowBlur = 6;
    }
    this.log.forEach((line, i) => ctx.fillText(line, l.x, l.y + i * size * 1.45));
    // The print head waiting on the next line.
    if (Math.floor(time * 2) % 2 === 0) ctx.fillRect(l.x, l.y + this.log.length * size * 1.45, size * 0.6, size);
    ctx.restore();
  }

  /* ---------- The plan's contents ---------- */

  private drawBoard(board: BoardView, tick: number) {
    const ctx = this.ctx;
    const sh = this.sheet;
    const s = this.layout.s;
    const pen = penFor(sh, sh.ink, Math.max(1.1, s * 0.05), tick, 0.3);
    for (const c of board.rocks) plottedRock(ctx, sh, this.project(c), s, c.x * 31 + c.y * 17);
    for (const c of [...board.burrows, ...board.caved]) {
      const p = this.project(c);
      stroke(ctx, ellipsePts(p.x, p.y, s * 0.4, s * 0.4), pen, true);
      if (board.caved.includes(c)) stroke(ctx, [{ x: p.x - s * 0.28, y: p.y - s * 0.28 }, { x: p.x + s * 0.28, y: p.y + s * 0.28 }], pen);
      else hatch(ctx, ellipsePts(p.x, p.y, s * 0.4, s * 0.4), s * 0.07, 0.7, { ...pen, width: pen.width * 0.5 });
    }
    for (const [a, b] of board.tunnels) stroke(ctx, [this.project(a), this.project(b)], { ...pen, width: pen.width * 0.6 }, false, [s * 0.15, s * 0.15]);
    for (const c of board.stones) {
      const p = this.project(c);
      stroke(ctx, [{ x: p.x, y: p.y - s * 0.38 }, { x: p.x + s * 0.34, y: p.y + s * 0.22 }, { x: p.x - s * 0.34, y: p.y + s * 0.22 }], pen, true);
    }
    for (const c of board.patches) this.carrot(this.project(c), s * 0.7, 0.3, tick);
    for (const c of board.carrots) this.carrot(this.project(c), s * 0.6, 0.9, tick);
  }

  private carrot(at: ScreenSpot, size: number, spin: number, tick: number) {
    const sh = this.sheet;
    const pen = penFor(sh, sh.rabbit, Math.max(1, size * 0.07), tick, 0.3);
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(spin);
    stroke(ctx, [{ x: 0, y: -size * 0.35 }, { x: size * 0.15, y: size * 0.3 }, { x: -size * 0.15, y: size * 0.3 }], pen, true);
    stroke(ctx, [{ x: 0, y: -size * 0.35 }, { x: -size * 0.1, y: -size * 0.6 }], pen);
    stroke(ctx, [{ x: 0, y: -size * 0.35 }, { x: size * 0.12, y: -size * 0.58 }], pen);
    ctx.restore();
  }

  private drawMarks(frame: SceneFrame) {
    const ctx = this.ctx;
    const sh = this.sheet;
    const s = this.layout.s;
    const thin = penFor(sh, sh.ink, Math.max(1, s * 0.035), 1, 0);
    for (const c of frame.marks.reachable) {
      const p = this.project(c);
      stroke(ctx, ellipsePts(p.x, p.y, s * 0.18, s * 0.18), thin, true);
    }
    if (frame.marks.hover) {
      const p = this.project(frame.marks.hover);
      stroke(ctx, [{ x: p.x - s * 0.45, y: p.y - s * 0.45 }, { x: p.x + s * 0.45, y: p.y - s * 0.45 }, { x: p.x + s * 0.45, y: p.y + s * 0.45 }, { x: p.x - s * 0.45, y: p.y + s * 0.45 }], { ...thin, width: thin.width * 1.6 }, true);
    }
    for (const c of frame.marks.targets) {
      const p = this.project(c);
      stroke(ctx, ellipsePts(p.x, p.y, s * 0.4, s * 0.4), thin, true, [s * 0.1, s * 0.08]);
    }
    if (frame.marks.rustle) {
      ctx.save();
      ctx.font = `${Math.round(s * 0.6)}px ${MONO}`;
      ctx.fillStyle = sh.rabbit;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const c of frame.marks.rustle) {
        const p = this.project(c);
        ctx.fillText("?", p.x, p.y);
      }
      ctx.restore();
    }
    if (frame.marks.refused) {
      const p = this.project(frame.marks.refused.cell);
      const alarm = penFor(sh, sh.alarm, s * 0.08, 1, 0);
      stroke(ctx, [{ x: p.x - s * 0.35, y: p.y - s * 0.35 }, { x: p.x + s * 0.35, y: p.y + s * 0.35 }], alarm);
      stroke(ctx, [{ x: p.x + s * 0.35, y: p.y - s * 0.35 }, { x: p.x - s * 0.35, y: p.y + s * 0.35 }], alarm);
    }
    // The rabbit's plan: a dotted line to where it will land, with its bearing.
    for (const intent of frame.marks.intents) this.trajectory(intent.from, intent.to, bearing(intent.from, intent.to), intent.first ? 1 : 0.6, 0);
  }

  /** A dotted trajectory with a protractor arc and its angle written by the start. */
  private trajectory(from: Spot, to: Spot, angle: number, strength: number, tick: number, progress = 1) {
    const ctx = this.ctx;
    const sh = this.sheet;
    const s = this.layout.s;
    const a = this.project(from);
    const b = this.project(to);
    const end = { x: a.x + (b.x - a.x) * progress, y: a.y + (b.y - a.y) * progress };
    const pen = penFor(sh, sh.rabbit, Math.max(1.1, s * 0.05), tick, 0);
    ctx.save();
    ctx.globalAlpha = strength;
    // The path bows a little, as if seen from above a leap.
    const mid = { x: (a.x + end.x) / 2 - (end.y - a.y) * 0.12, y: (a.y + end.y) / 2 + (end.x - a.x) * 0.12 };
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      pts.push({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * mid.x + t * t * end.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * mid.y + t * t * end.y });
    }
    stroke(ctx, pts, pen, false, [1, s * 0.22]);
    // The protractor: a short arc from east round to the pounce's bearing, the short way.
    const rad = (((angle + 180) % 360) - 180) * (Math.PI / 180);
    const arc: { x: number; y: number }[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = (i / 16) * rad;
      arc.push({ x: a.x + Math.cos(t) * s * 0.9, y: a.y - Math.sin(t) * s * 0.9 });
    }
    stroke(ctx, [a, { x: a.x + s * 1.2, y: a.y }], { ...pen, width: pen.width * 0.5 });
    if (Math.abs(rad) > 0.05) stroke(ctx, arc, { ...pen, width: pen.width * 0.5 });
    ctx.font = `${Math.round(Math.max(10, s * 0.5))}px ${MONO}`;
    ctx.fillStyle = sh.rabbit;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const label = rad / 2;
    ctx.fillText(`${angle}°`, a.x + Math.cos(label) * s * 1.1, a.y - Math.sin(label) * s * 1.1);
    ctx.restore();
  }

  /** Trajectories of this turn's pounces, the one in the air drawn as far as the rabbit has got. */
  private drawTrails(frame: SceneFrame, tick: number) {
    for (const t of this.trails) t.age += 1 / 60;
    this.trails = this.trails.filter((t) => t.age < 6);
    for (const t of this.trails) this.trajectory(t.from, t.to, t.angle, Math.max(0.25, 1 - t.age / 6), tick);
    frame.rabbits.forEach((r, i) => {
      const from = this.last.leaping.get(i);
      if (!from || r.pose !== "leap") return;
      const to = frame.effects.landing[0]?.at ?? r.at;
      const progress = Math.max(0.05, r.flight);
      // Straight after another pounce the pen is in a hurry: scribbled false starts round the path.
      if (this.trails.some((t) => t.age < 2.5)) this.frenzy(from, to, progress, tick);
      this.trajectory(from, to, bearing(from, to), 1, tick, progress);
      this.penHead({ x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress });
    });
  }

  /** The chained pounce: the plotter frantically sketching arcs, two or three wild tries at the path. */
  private frenzy(from: Spot, to: Spot, progress: number, tick: number) {
    const sh = this.sheet;
    const s = this.layout.s;
    const a = this.project(from);
    const b = this.project(to);
    for (let k = 0; k < 3; k++) {
      const bow = (((tick * 7 + k * 13) % 9) / 9 - 0.5) * 0.9;
      const mid = { x: (a.x + b.x) / 2 - (b.y - a.y) * bow, y: (a.y + b.y) / 2 + (b.x - a.x) * bow };
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i <= 16; i++) {
        const t = (i / 16) * Math.min(1, progress + 0.2 + k * 0.1);
        pts.push({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * mid.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * mid.y + t * t * b.y });
      }
      this.ctx.save();
      this.ctx.globalAlpha = 0.45;
      stroke(this.ctx, pts, penFor(sh, sh.rabbit, Math.max(1, s * 0.035), tick + k, 1.2));
      this.ctx.restore();
    }
  }

  /** The plotter's pen, where it is drawing now: a small ring with a cross. */
  private penHead(at: Spot) {
    const sh = this.sheet;
    const s = this.layout.s;
    const p = this.project(at);
    const pen = penFor(sh, sh.alarm, Math.max(1.2, s * 0.05), 0, 0);
    stroke(this.ctx, ellipsePts(p.x, p.y, s * 0.22, s * 0.22, 0, 20), pen, true);
    stroke(this.ctx, [{ x: p.x - s * 0.35, y: p.y }, { x: p.x + s * 0.35, y: p.y }], pen);
    stroke(this.ctx, [{ x: p.x, y: p.y - s * 0.35 }, { x: p.x, y: p.y + s * 0.35 }], pen);
  }

  /* ---------- Lifeline on the plan ---------- */

  /** Danger tiles hatched in the rabbit's pen, a different slant for each kind; the rope's cell boxed; the friend's next spots numbered. */
  private drawLifeline(view: LifelineView, kid: KidView | null, tick: number) {
    const ctx = this.ctx;
    const sh = this.sheet;
    const s = this.layout.s;
    const slant: Record<RabbitKind, number> = { hopper: 0.8, knight: -0.8, "long-ear": 0 };
    const square = (c: Spot, inset = 0.45) => {
      const p = this.project(c);
      return [
        { x: p.x - s * inset, y: p.y - s * inset },
        { x: p.x + s * inset, y: p.y - s * inset },
        { x: p.x + s * inset, y: p.y + s * inset },
        { x: p.x - s * inset, y: p.y + s * inset },
      ];
    };
    for (const d of view.danger) {
      const pen = penFor(sh, sh.rabbit, Math.max(1, s * 0.03), tick, 0);
      for (const c of d.cells) {
        hatch(ctx, square(c), s * 0.16, slant[d.kind], pen);
        stroke(ctx, square(c), { ...pen, width: pen.width * 1.4 }, true);
      }
      for (const c of d.nip) stroke(ctx, square(c, 0.38), pen, true, [s * 0.1, s * 0.08]);
    }
    for (const f of view.footprints) {
      const p = this.project(f.cell);
      ctx.save();
      ctx.globalAlpha = 0.4 + f.strength * 0.6;
      stroke(ctx, ellipsePts(p.x, p.y, s * 0.3, s * 0.3, 0, 24), penFor(sh, sh.ink, Math.max(1, s * 0.03), 0, 0), true, [s * 0.08, s * 0.06]);
      ctx.restore();
    }
    if (!view.rope.held && view.rope.raised < 0.5) {
      const box = square(view.rope.end, 0.5);
      const pen = penFor(sh, sh.ink, Math.max(1.4, s * 0.06), tick, 0.3);
      stroke(ctx, box, pen, true);
      stroke(ctx, square(view.rope.end, 0.4), { ...pen, width: pen.width * 0.5 }, true);
      ctx.save();
      ctx.font = `${Math.round(s * 0.38)}px ${MONO}`;
      ctx.fillStyle = sh.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("ROPE", box[0].x + s * 0.5, box[2].y + s * 0.12);
      ctx.restore();
    }
    // The rope: from the friend's hands down to its end, or to the kid holding on; up out of reach after a yank.
    const friend = this.friendSpot(view.rescuer.angle);
    const hands = this.project(friend, 1.2);
    const end = view.rope.held && kid ? this.project(kid.at, kid.lift + 1.4) : view.rope.raised > 0.5 ? this.project(friend, 0.3) : this.project(view.rope.end, view.rope.lift);
    stroke(ctx, [hands, { x: (hands.x + end.x) / 2, y: (hands.y + end.y) / 2 + s * (1 - view.rope.taut) * 0.6 }, end], penFor(sh, sh.note, Math.max(1.3, s * 0.05), tick, 0.6));
  }

  private friendSpot(angle: number): Spot {
    const r = (this.board?.radius ?? 5) + 1.25;
    return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
  }

  /** The friend on the rim, in blue pen like the kid but bareheaded, with "FRIEND" written by them. */
  private figureFriend(view: LifelineView["rescuer"], tick: number) {
    const ctx = this.ctx;
    const s = this.layout.s;
    const at = this.friendSpot(view.angle);
    const p = this.project(at);
    const pose: KidView["pose"] = view.pose === "walk" ? "run" : view.pose === "whoa" ? "cower" : view.pose === "yank" || view.pose === "relief" ? "cheer" : "stand";
    ctx.save();
    ctx.translate(p.x, p.y);
    sketchKid(ctx, this.sheet, { ...standingKid(at), pose, hat: false, facing: view.heading > 0 ? -1 : 1, mood: view.pose === "whoa" ? "shock" : view.pose === "relief" ? "joy" : "brave" }, s * 1.3, tick + 5);
    ctx.restore();
    ctx.save();
    ctx.font = `${Math.round(s * 0.36)}px ${MONO}`;
    ctx.fillStyle = this.sheet.note;
    ctx.textAlign = "left";
    ctx.fillText(view.pose === "whoa" ? "FRIEND  !!" : "FRIEND", p.x + s * 0.75, p.y - s * 1.2);
    ctx.restore();
  }

  /* ---------- The Arena on the plan ---------- */

  /** The shadow target as a plotted bullseye, with the leap to come dotted in; the dash's speed strokes; the near miss written in. */
  private drawArena(view: ArenaView, tick: number) {
    const ctx = this.ctx;
    const sh = this.sheet;
    const s = this.layout.s;
    if (view.target) {
      const t = view.target;
      if (t.fall === 0) this.trajectory(t.from, t.at, bearing(t.from, t.at), 0.5 + t.bloom * 0.5, tick, Math.min(1, t.bloom * 1.2));
      const p = this.project(t.at);
      const pen = penFor(sh, sh.alarm, Math.max(1.3, s * 0.06), tick, 0.3);
      const r = t.radius * s;
      stroke(ctx, ellipsePts(p.x, p.y, r, r, 0, 48), pen, true, t.fall > 0 ? [] : [s * 0.25, s * 0.12]);
      stroke(ctx, ellipsePts(p.x, p.y, r * (0.3 + t.bloom * 0.35), r * (0.3 + t.bloom * 0.35), 0, 32), { ...pen, width: pen.width * 0.6 }, true);
      if (t.bloom > 0.2) hatch(ctx, ellipsePts(p.x, p.y, r * 0.65 * t.bloom, r * 0.65 * t.bloom, 0, 32), s * 0.2, 0.7, { ...pen, width: pen.width * 0.4 });
      stroke(ctx, [{ x: p.x - r * 1.25, y: p.y }, { x: p.x + r * 1.25, y: p.y }], { ...pen, width: pen.width * 0.5 });
      stroke(ctx, [{ x: p.x, y: p.y - r * 1.25 }, { x: p.x, y: p.y + r * 1.25 }], { ...pen, width: pen.width * 0.5 });
    }
    if (view.dash && view.dash.strength > 0) {
      const a = this.project(view.dash.from);
      const b = this.project(view.dash.to);
      ctx.save();
      ctx.globalAlpha = view.dash.strength;
      for (const off of [-0.25, 0, 0.25]) stroke(ctx, [{ x: a.x, y: a.y + off * s }, { x: b.x - (b.x - a.x) * 0.2, y: b.y + off * s }], penFor(sh, sh.ink, Math.max(1, s * 0.035), tick, 0.4));
      ctx.restore();
    }
    if (view.whoosh) {
      const p = this.project(view.whoosh.at, 1);
      ctx.save();
      ctx.globalAlpha = 1 - view.whoosh.age;
      ctx.font = `700 ${Math.round(s * 0.5)}px ${MONO}`;
      ctx.fillStyle = sh.alarm;
      ctx.textAlign = "center";
      ctx.fillText("NEAR MISS", p.x, p.y - s * 0.8);
      ctx.restore();
    }
  }

  /* ---------- Small things ---------- */

  /** Hiding down a burrow: two dots of eyes in the hatched hole. */
  private peek(at: Spot, time: number) {
    const p = this.project(at);
    const s = this.layout.s;
    const open = Math.sin(time * 0.9) > -0.92;
    this.ctx.fillStyle = this.sheet.ink;
    for (const dx of [-0.1, 0.1]) {
      this.ctx.beginPath();
      this.ctx.ellipse(p.x + dx * s, p.y - s * 0.05, s * 0.05, open ? s * 0.05 : s * 0.01, 0, 0, TAU);
      this.ctx.fill();
    }
  }

  /** The kid's bobble hat in pen, knocked flying. */
  private hat(at: ScreenSpot, s: number, spin: number, tick: number) {
    const ctx = this.ctx;
    const pen = penFor(this.sheet, this.sheet.ink, Math.max(1.2, s * 0.05), tick);
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(spin);
    stroke(ctx, [{ x: -s * 0.35, y: 0 }, { x: -s * 0.25, y: -s * 0.3 }, { x: 0, y: -s * 0.4 }, { x: s * 0.25, y: -s * 0.3 }, { x: s * 0.35, y: 0 }], pen, true);
    stroke(ctx, ellipsePts(0, -s * 0.5, s * 0.1, s * 0.1), pen, true);
    ctx.restore();
  }

  private burp(at: Spot, age: number) {
    const p = this.project(at, 2);
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = Math.min(1, age * 3);
    ctx.font = `${Math.round(this.layout.s * 0.6)}px ${MONO}`;
    ctx.fillStyle = this.sheet.note;
    ctx.fillText("burp.", p.x + this.layout.s * 0.6, p.y - age * this.layout.s);
    ctx.restore();
  }

  /** Lifeline's dusk: the sheet greys over, as if the light in the room were going. */
  private dusk(amount: number) {
    this.ctx.fillStyle = this.sheet.night ? `rgb(0 0 0 / ${0.55 * amount})` : `rgb(60 50 80 / ${0.35 * amount})`;
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  /** Where something will land: a cross in a circle, closing as it comes down. */
  private target(at: Spot, closeness: number, tick: number) {
    const ctx = this.ctx;
    const sh = this.sheet;
    const s = this.layout.s;
    const p = this.project(at);
    const pen = penFor(sh, sh.alarm, Math.max(1.2, s * 0.06), tick, 0.3);
    const r = s * (1.1 - closeness * 0.45);
    stroke(ctx, ellipsePts(p.x, p.y, r, r, 0, 40), pen, true, [s * 0.2, s * 0.1]);
    stroke(ctx, [{ x: p.x - r * 1.3, y: p.y }, { x: p.x + r * 1.3, y: p.y }], { ...pen, width: pen.width * 0.6 });
    stroke(ctx, [{ x: p.x, y: p.y - r * 1.3 }, { x: p.x, y: p.y + r * 1.3 }], { ...pen, width: pen.width * 0.6 });
  }

  /* ---------- Figures ---------- */

  private figureKid(kid: KidView, tick: number) {
    const ctx = this.ctx;
    const s = this.layout.s;
    const feet = this.project(kid.at, 0);
    this.footprint(feet, s * 0.5);
    const p = this.project(kid.at, kid.lift);
    if (kid.lift > 0.1) this.dropLine(feet, p);
    ctx.save();
    ctx.translate(p.x, p.y);
    sketchKid(ctx, this.sheet, kid, s * KID_SIZE * kid.squash, tick);
    ctx.restore();
  }

  private figureRabbit(r: RabbitView, tick: number) {
    const ctx = this.ctx;
    const s = this.layout.s;
    const feet = this.project(r.at, 0);
    if (r.pose !== "flat") this.footprint(feet, s * (r.lift > 0.1 ? 0.35 : 0.6));
    const p = this.project(r.at, r.lift);
    if (r.lift > 0.1) this.dropLine(feet, p);
    ctx.save();
    ctx.translate(p.x, p.y);
    sketchRabbit(ctx, this.sheet, r, s * RABBIT_SIZE, tick);
    ctx.restore();
  }

  /** From something in the air straight down to its spot on the plan, dotted, as height is drawn on a plan. */
  private dropLine(ground: ScreenSpot, air: ScreenSpot) {
    const sh = this.sheet;
    stroke(this.ctx, [ground, air], penFor(sh, sh.note, 1, 1, 0), false, [2, 4]);
  }

  /** Where a figure stands: a small hatched ellipse on the plan. */
  private footprint(at: ScreenSpot, r: number) {
    const sh = this.sheet;
    const pen = penFor(sh, sh.note, 1, 1, 0);
    hatch(this.ctx, ellipsePts(at.x, at.y, r, r * 0.45), 4, 0.6, { ...pen, width: 0.8 });
  }

  /* ---------- Effects ---------- */

  private scribble(at: Spot, age: number, size: number, tick: number) {
    if (age <= 0 || age >= 1) return;
    const sh = this.sheet;
    const s = this.layout.s;
    const p = this.project(at);
    const pen = penFor(sh, sh.note, Math.max(1, s * 0.035), tick, 0.4);
    // Short strokes flying out of the spot, the way a cartoon draws a puff of dust.
    const r = s * size * (0.35 + age * 0.6);
    this.ctx.save();
    this.ctx.globalAlpha = 1 - age;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.3;
      stroke(this.ctx, [
        { x: p.x + Math.cos(a) * r * 0.55, y: p.y + Math.sin(a) * r * 0.25 },
        { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r * 0.45 },
      ], pen);
    }
    this.ctx.restore();
  }

  private asterisks(at: Spot, lift: number, time: number) {
    const ctx = this.ctx;
    const sh = this.sheet;
    const s = this.layout.s;
    const p = this.project(at, lift);
    ctx.save();
    ctx.font = `${Math.round(s * 0.7)}px ${MONO}`;
    ctx.fillStyle = sh.alarm;
    ctx.textAlign = "center";
    for (let i = 0; i < 3; i++) {
      const a = time * 2 + (i / 3) * TAU;
      ctx.fillText("*", p.x + Math.cos(a) * s * 0.7, p.y + Math.sin(a) * s * 0.25);
    }
    ctx.restore();
  }

  /** A shout, as a rubber stamp: capitals in a box, a little crooked. */
  private stamp(text: string, at: Spot, lift: number) {
    const ctx = this.ctx;
    const sh = this.sheet;
    const s = this.layout.s;
    const p = this.project(at, lift * 0.5);
    const word = text.replace(/!/g, "").toUpperCase();
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.08);
    ctx.font = `700 ${Math.round(s * 1.1)}px ${MONO}`;
    const w = ctx.measureText(word).width;
    ctx.strokeStyle = sh.alarm;
    ctx.lineWidth = Math.max(2, s * 0.1);
    if (sh.night) {
      ctx.shadowColor = sh.alarm;
      ctx.shadowBlur = 10;
    }
    ctx.strokeRect(-w / 2 - s * 0.4, -s * 0.85, w + s * 0.8, s * 1.5);
    ctx.fillStyle = sh.alarm;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(word, 0, -s * 0.08);
    ctx.restore();
  }

  /** The crunch: the paper tears across, or the screen splits, opening on the dark. */
  private tear(amount: number) {
    const ctx = this.ctx;
    const sh = this.sheet;
    const w = this.width;
    const h = this.height;
    const gap = amount * h * 0.12;
    const edge: { x: number; y: number }[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = (i / 40) * w;
      edge.push({ x, y: h * 0.3 + (x / w) * h * 0.4 + Math.sin(i * 2.7) * h * 0.012 + Math.sin(i * 7.1) * h * 0.006 });
    }
    ctx.save();
    ctx.fillStyle = sh.night ? "#000000" : "#1c1a18";
    ctx.beginPath();
    edge.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y - gap / 2) : ctx.moveTo(p.x, p.y - gap / 2)));
    for (let i = edge.length - 1; i >= 0; i--) ctx.lineTo(edge[i].x + gap * 0.3, edge[i].y + gap / 2);
    ctx.closePath();
    ctx.fill();
    // Torn fibres along both lips.
    ctx.strokeStyle = sh.night ? sh.ink : "#fbf6e6";
    ctx.lineWidth = 2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      edge.forEach((p, i) => (i ? ctx.lineTo(p.x + (side > 0 ? gap * 0.3 : 0), p.y + (side * gap) / 2) : ctx.moveTo(p.x, p.y + (side * gap) / 2)));
      ctx.stroke();
    }
    ctx.restore();
  }

  /** The squish's end page: a fresh sheet slides in over the plot with the news typed on it. */
  private newSheet(amount: number, title: string, line: string) {
    const ctx = this.ctx;
    const sh = this.sheet;
    const y = this.height * (1 - amount);
    ctx.save();
    ctx.fillStyle = sh.ground;
    ctx.fillRect(0, y, this.width, this.height);
    ctx.fillStyle = sh.ink;
    ctx.font = `700 ${Math.round(this.height * 0.07)}px ${MONO}`;
    ctx.textAlign = "center";
    ctx.fillText(title.toUpperCase(), this.width / 2, y + this.height * 0.4);
    ctx.font = `${Math.round(this.height * 0.03)}px ${MONO}`;
    ctx.fillText(line.toUpperCase(), this.width / 2, y + this.height * 0.5);
    ctx.restore();
  }

  /** Paper stays paper; the phosphor screen gets its scanlines and the dark at its curved edges. */
  private finish() {
    const ctx = this.ctx;
    if (!this.sheet.night) {
      const v = ctx.createRadialGradient(this.width / 2, this.height / 2, this.height * 0.4, this.width / 2, this.height / 2, Math.hypot(this.width, this.height) * 0.62);
      v.addColorStop(0, "rgb(120 90 40 / 0)");
      v.addColorStop(1, "rgb(120 90 40 / 0.18)");
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, this.width, this.height);
      return;
    }
    ctx.save();
    ctx.fillStyle = "rgb(0 0 0 / 0.22)";
    for (let y = 0; y < this.height; y += 3) ctx.fillRect(0, y, this.width, 1);
    const v = ctx.createRadialGradient(this.width / 2, this.height / 2, this.height * 0.35, this.width / 2, this.height / 2, Math.hypot(this.width, this.height) * 0.6);
    v.addColorStop(0, "rgb(0 0 0 / 0)");
    v.addColorStop(1, "rgb(0 0 0 / 0.7)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }
}

const pair = (c: Cell) => `(${String(c.x).padStart(3, " ")},${String(c.y).padStart(3, " ")})`;

/** The bearing from one spot to another, as the 1970s program counted angles: 0 east, 90 north, whole degrees. */
function bearing(from: Spot, to: Spot): number {
  const deg = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  return Math.round((deg + 360) % 360);
}
