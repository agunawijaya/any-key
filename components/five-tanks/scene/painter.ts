import { createRng } from "@/lib/kit/rng";
import { CELL, FIELD_H, FIELD_W, tileAt, type Arena } from "@/lib/five-tanks/arenas";
import type { Side, World, WorldEvent } from "@/lib/five-tanks/world";
import { Effects, type Light } from "./effects";
import { crater, paintGround, ripples } from "./ground";
import { NIGHT, TABLE, type Theme } from "./palette";
import { drawShield, drawTank, drawWreck, HALF_WIDTH, TRACK_WIDTH, tankShadow } from "./tank";
import { paintBushes, paintWalls } from "./walls";

/*
 * The model on its table. The painter keeps the slow layers (ground, walls,
 * bushes, the track marks and scorches) as canvases of their own and puts
 * the frame together from them: the table, the board, the ground, the
 * marks, the walls, wrecks and tanks, shells, bushes over the tanks, the
 * smoke and flares. By night the room goes dark and only the headlamps, the
 * fires and the flashes light the board. Last comes the tilt-shift: the far
 * and near edges of the board go soft, the way a photograph of a model
 * does, which is what makes it look small.
 */

type Ctx = CanvasRenderingContext2D;

export type FrameOptions = {
  /** Sides a person drives: their tanks stay faintly visible inside a bush. */
  humans: Side[];
  reduced: boolean;
  miniature: boolean;
  shake: boolean;
};

type Rect = { x: number; y: number; w: number; h: number };

const TRACK_STAMP = 6;
const BOARD_LIP = 12;

const layer = (w: number, h: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return { canvas, ctx: canvas.getContext("2d")! };
};

export class Painter {
  readonly effects: Effects;
  private theme: Theme = "light";
  private arena: Arena;
  private width = 1;
  private height = 1;
  private ratio = 1;
  /** Pixels to one unit of the field, and where the field sits on the canvas, in canvas pixels. */
  private scale = 1;
  field: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private ground: HTMLCanvasElement | null = null;
  private walls: HTMLCanvasElement | null = null;
  private wallsFor = "";
  private bushes: HTMLCanvasElement | null = null;
  private tracks: ReturnType<typeof layer> | null = null;
  private scorch: ReturnType<typeof layer> | null = null;
  private table: HTMLCanvasElement | null = null;
  private dark: ReturnType<typeof layer> | null = null;
  private soft: ReturnType<typeof layer> | null = null;
  private lastStamp: [number | null, number | null] = [null, null];
  private shells = new Map<number, { x: number; y: number }[]>();
  private rolledIn: [number, number] = [-9, -9];
  private wreckMarks = new Set<number>();
  private shakeLeft = 0;
  private time = 0;
  private sinceFade = 0;
  private family = "system-ui";
  private canBlur = true;

  constructor(seed: string, arena: Arena) {
    this.arena = arena;
    this.effects = new Effects(seed);
  }

  /** A new field (or the same field again, for a rematch): fresh marks, fresh effects. */
  reset(arena: Arena) {
    this.arena = arena;
    this.ground = null;
    this.bushes = null;
    this.walls = null;
    this.wallsFor = "";
    this.effects.clear();
    this.shells.clear();
    this.wreckMarks.clear();
    this.lastStamp = [null, null];
    this.makeMarks();
  }

  setTheme(theme: Theme) {
    if (theme === this.theme) return;
    this.theme = theme;
    this.table = null;
  }

  /**
   * `inset` keeps strips of the table clear above and below the board, in CSS pixels, for the panels that sit there.
   * `fill` crops the board to cover the whole canvas instead, for a card too wide to show it all at a useful size.
   */
  resize(cssWidth: number, cssHeight: number, ratio: number, inset = { top: 0, bottom: 0 }, fill = false) {
    this.width = Math.max(1, Math.round(cssWidth * ratio));
    this.height = Math.max(1, Math.round(cssHeight * ratio));
    this.ratio = ratio;
    const room = fill ? 0 : BOARD_LIP * 2 * ratio + 8 * ratio;
    const top = inset.top * ratio;
    const bottom = inset.bottom * ratio;
    const fitWidth = (this.width - room) / FIELD_W;
    const fitHeight = (this.height - room - top - bottom) / FIELD_H;
    this.scale = Math.max(0.05, fill ? Math.max(fitWidth, fitHeight) : Math.min(fitWidth, fitHeight));
    const w = FIELD_W * this.scale;
    const h = FIELD_H * this.scale;
    this.field = { x: Math.round((this.width - w) / 2), y: Math.round(top + (this.height - top - bottom - h) / 2), w: Math.round(w), h: Math.round(h) };
    this.ground = null;
    this.bushes = null;
    this.walls = null;
    this.wallsFor = "";
    this.table = null;
    this.makeMarks();
    this.dark = layer(this.field.w / 2, this.field.h / 2);
    this.soft = layer(this.field.w / 4, this.field.h / 4);
    if (typeof document !== "undefined") {
      const style = getComputedStyle(document.documentElement);
      this.family = style.getPropertyValue("--font-bricolage").trim() || "system-ui";
      this.canBlur = "filter" in (this.soft.ctx as object);
    }
  }

  private makeMarks() {
    const w = FIELD_W * this.scale;
    const h = FIELD_H * this.scale;
    this.tracks = layer(w, h);
    this.scorch = layer(w, h);
    for (const marks of [this.tracks, this.scorch]) marks.ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
  }

  /** Where a point on the canvas (in CSS pixels) falls on the field, for touch controls. */
  toField(cssX: number, cssY: number) {
    return { x: ((cssX * this.ratio - this.field.x) / this.field.w) * FIELD_W, y: ((cssY * this.ratio - this.field.y) / this.field.h) * FIELD_H };
  }

  /* ---------- What happened ---------- */

  onEvents(events: readonly WorldEvent[], options: Pick<FrameOptions, "shake" | "reduced">) {
    for (const event of events) {
      this.effects.onEvent(event);
      if (event.kind === "destroyed") {
        this.scorchAt(event.x, event.y, 46);
        if (options.shake && !options.reduced) this.shakeLeft = 0.45;
      } else if (event.kind === "brick-break") this.rubble(event.col, event.row);
      else if (event.kind === "spent") this.scorchAt(event.x, event.y, 7);
      else if (event.kind === "roll-in") this.rolledIn[event.side] = this.time;
    }
  }

  private scorchAt(x: number, y: number, radius: number) {
    const ctx = this.scorch?.ctx;
    if (!ctx) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, "rgba(30, 22, 14, 0.55)");
    g.addColorStop(0.6, "rgba(50, 36, 20, 0.28)");
    g.addColorStop(1, "rgba(60, 40, 20, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    if (radius > 20) crater(ctx, createRng(`scorch/${Math.round(x)}/${Math.round(y)}`), x, y, radius * 0.32);
  }

  /** Where a block of brick fell: broken bricks scattered over the cell. */
  private rubble(col: number, row: number) {
    const ctx = this.scorch?.ctx;
    if (!ctx) return;
    const rng = createRng(`rubble/${col}/${row}`);
    const x = col * CELL;
    const y = row * CELL;
    ctx.fillStyle = "rgba(150, 90, 60, 0.35)";
    ctx.fillRect(x + 4, y + 4, CELL - 8, CELL - 8);
    for (let i = 0; i < 26; i++) {
      ctx.save();
      ctx.translate(x + rng.float() * CELL, y + rng.float() * CELL);
      ctx.rotate(rng.float() * Math.PI);
      const w = 4 + rng.float() * 9;
      ctx.fillStyle = "rgba(40, 20, 10, 0.35)";
      ctx.fillRect(-w / 2 + 1.2, -2 + 1.5, w, 4.4);
      ctx.fillStyle = ["#b3503a", "#9e432d", "#cf7458", "#d9c3a0"][i % 4];
      ctx.fillRect(-w / 2, -2, w, 4.4);
      ctx.restore();
    }
  }

  /** Lays tread marks behind each tank that has moved far enough since the last ones. */
  private stampTracks(world: World) {
    const ctx = this.tracks?.ctx;
    if (!ctx) return;
    for (const side of [0, 1] as const) {
      const tank = world.tanks[side];
      if (!tank) {
        this.lastStamp[side] = null;
        continue;
      }
      const last = this.lastStamp[side];
      if (last !== null && tank.odometer - last < TRACK_STAMP) continue;
      this.lastStamp[side] = tank.odometer;
      if (last === null) continue;
      ctx.save();
      ctx.translate(tank.x, tank.y);
      ctx.rotate(tank.heading);
      ctx.fillStyle = "rgba(70, 52, 30, 0.2)";
      for (const s of [-1, 1]) ctx.fillRect(-26, s * (HALF_WIDTH - TRACK_WIDTH / 2) - TRACK_WIDTH / 2 + 1, 3, TRACK_WIDTH - 2);
      ctx.restore();
      if (tank.moving && (tank.odometer | 0) % 3 === 0) this.effects.kick(tank.x - Math.cos(tank.heading) * 30, tank.y - Math.sin(tank.heading) * 30);
    }
  }

  /* ---------- The frame ---------- */

  frame(ctx: Ctx, world: World, dt: number, options: FrameOptions) {
    this.time += dt;
    this.effects.step(dt);
    this.stampTracks(world);
    this.fadeTracks(dt);
    for (const wreck of world.wrecks) if (wreck.burning > 0) this.effects.burn(wreck.x, wreck.y, Math.min(1, wreck.burning / 4), dt);
    this.markBurntOut(world);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.drawTable(ctx);
    const shake = this.shakeOffset(dt);
    ctx.save();
    ctx.translate(this.field.x + shake.x, this.field.y + shake.y);
    this.drawBoardEdge(ctx);
    ctx.beginPath();
    ctx.rect(0, 0, this.field.w, this.field.h);
    ctx.clip();
    ctx.scale(this.scale, this.scale);
    this.drawField(ctx, world, options);
    ctx.restore();

    if (this.theme === "dark") this.drawNight(ctx, world, shake);
    if (options.miniature && this.canBlur) this.tiltShift(ctx);
    this.vignette(ctx);
    ctx.save();
    ctx.translate(this.field.x + shake.x, this.field.y + shake.y);
    ctx.scale(this.scale, this.scale);
    this.effects.drawBanners(ctx, options.reduced, this.family);
    ctx.restore();
  }

  private shakeOffset(dt: number) {
    if (this.shakeLeft <= 0) return { x: 0, y: 0 };
    this.shakeLeft = Math.max(0, this.shakeLeft - dt);
    const amount = this.shakeLeft * 18 * this.ratio;
    return { x: Math.sin(this.time * 91) * amount, y: Math.cos(this.time * 77) * amount };
  }

  private fadeTracks(dt: number) {
    this.sinceFade += dt;
    if (this.sinceFade < 0.5 || !this.tracks) return;
    this.sinceFade = 0;
    const ctx = this.tracks.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,0.03)";
    ctx.fillRect(0, 0, this.tracks.canvas.width, this.tracks.canvas.height);
    ctx.restore();
  }

  /** A wreck that has burnt out leaves its dark outline on the sand and goes. */
  private markBurntOut(world: World) {
    world.wrecks.forEach((wreck, index) => {
      if (wreck.burning > 0 || this.wreckMarks.has(index) || !this.scorch) return;
      this.wreckMarks.add(index);
      const ctx = this.scorch.ctx;
      ctx.save();
      ctx.globalAlpha = 0.3;
      drawWreck(ctx, wreck.x, wreck.y, wreck.heading, 0.6, 0);
      ctx.restore();
    });
  }

  private drawTable(ctx: Ctx) {
    if (!this.table || this.table.width !== this.width || this.table.height !== this.height) this.table = this.paintTable();
    ctx.drawImage(this.table, 0, 0);
  }

  private paintTable() {
    const { canvas, ctx } = layer(this.width, this.height);
    const paint = TABLE[this.theme];
    ctx.fillStyle = paint.wood;
    ctx.fillRect(0, 0, this.width, this.height);
    const rng = createRng("five-tanks/table");
    ctx.strokeStyle = paint.grain;
    for (let i = 0; i < 70; i++) {
      const y = rng.float() * this.height;
      ctx.globalAlpha = 0.25 + rng.float() * 0.35;
      ctx.lineWidth = (1 + rng.float() * 3) * this.ratio;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= this.width; x += 60) ctx.lineTo(x, y + Math.sin(x * 0.004 + i) * 6 * this.ratio);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // The board's own shadow on the table.
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 30 * this.ratio;
    ctx.shadowOffsetY = 12 * this.ratio;
    ctx.fillStyle = paint.edge;
    const lip = BOARD_LIP * this.ratio;
    ctx.fillRect(this.field.x - lip, this.field.y - lip, this.field.w + lip * 2, this.field.h + lip * 2);
    ctx.restore();
    return canvas;
  }

  /** The painted wooden rim of the model's base. */
  private drawBoardEdge(ctx: Ctx) {
    const paint = TABLE[this.theme];
    const lip = BOARD_LIP * this.ratio;
    const g = ctx.createLinearGradient(0, -lip, 0, this.field.h + lip);
    g.addColorStop(0, paint.lip);
    g.addColorStop(1, paint.edge);
    ctx.fillStyle = g;
    ctx.fillRect(-lip, -lip, this.field.w + lip * 2, this.field.h + lip * 2);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(-2 * this.ratio, -2 * this.ratio, this.field.w + 4 * this.ratio, this.field.h + 4 * this.ratio);
  }

  private drawField(ctx: Ctx, world: World, options: FrameOptions) {
    this.ground ??= paintGround(this.arena, this.scale);
    this.bushes ??= paintBushes(this.arena, this.scale);
    const wallsKey = world.bricks.join("");
    if (!this.walls || this.wallsFor !== wallsKey) {
      this.walls = paintWalls(this.arena, world.bricks, this.scale);
      this.wallsFor = wallsKey;
    }
    ctx.drawImage(this.ground, 0, 0, FIELD_W, FIELD_H);
    if (!options.reduced) ripples(ctx, this.arena, this.time);
    if (this.scorch) ctx.drawImage(this.scorch.canvas, 0, 0, FIELD_W, FIELD_H);
    if (this.tracks) ctx.drawImage(this.tracks.canvas, 0, 0, FIELD_W, FIELD_H);
    ctx.drawImage(this.walls, 0, 0, FIELD_W, FIELD_H);

    world.wrecks.forEach((wreck, i) => {
      if (wreck.burning <= 0) return;
      ctx.save();
      ctx.globalAlpha = Math.min(1, wreck.burning / 1);
      tankShadow(ctx, wreck);
      drawWreck(ctx, wreck.x, wreck.y, wreck.heading, 0.4 + (i % 3) * 0.5, wreck.burning);
      ctx.restore();
    });

    for (const side of [0, 1] as const) {
      const tank = world.tanks[side];
      if (!tank) continue;
      const since = this.time - this.rolledIn[side];
      const drop = options.reduced ? 0 : Math.max(0, 1 - since / 0.45);
      ctx.save();
      // A new tank is set down on the table from above: bigger at first, its shadow farther off.
      if (drop > 0) {
        ctx.translate(tank.x, tank.y);
        const s = 1 + 0.35 * drop * drop;
        ctx.scale(s, s);
        ctx.translate(-tank.x, -tank.y);
      }
      tankShadow(ctx, { x: tank.x + drop * 10, y: tank.y + drop * 14, heading: tank.heading });
      drawTank(ctx, side, tank);
      ctx.restore();
    }

    this.drawShells(ctx, world);
    ctx.drawImage(this.bushes, 0, 0, FIELD_W, FIELD_H);

    for (const side of [0, 1] as const) {
      const tank = world.tanks[side];
      if (!tank) continue;
      const hidden = tileAt(this.arena, Math.floor(tank.x / CELL), Math.floor(tank.y / CELL)) === "bush";
      if (hidden && options.humans.includes(side)) {
        ctx.save();
        ctx.globalAlpha = 0.38;
        drawTank(ctx, side, tank);
        ctx.restore();
      }
      if (tank.shield > 0) drawShield(ctx, tank.x, tank.y, tank.shield, this.time);
    }
    this.effects.draw(ctx);
  }

  private drawShells(ctx: Ctx, world: World) {
    const live = new Set<number>();
    for (const shell of world.shells) {
      live.add(shell.id);
      const trail = this.shells.get(shell.id) ?? [];
      trail.push({ x: shell.x, y: shell.y });
      if (trail.length > 9) trail.shift();
      this.shells.set(shell.id, trail);
      ctx.lineCap = "round";
      for (let i = 1; i < trail.length; i++) {
        const jump = Math.hypot(trail[i].x - trail[i - 1].x, trail[i].y - trail[i - 1].y);
        if (jump > 60) continue;
        ctx.strokeStyle = `rgba(255, 236, 170, ${(i / trail.length) * 0.55})`;
        ctx.lineWidth = 1 + (i / trail.length) * 3;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
      ctx.save();
      ctx.shadowColor = "#ffd56a";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "#fff6d0";
      ctx.beginPath();
      ctx.arc(shell.x, shell.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const id of this.shells.keys()) if (!live.has(id)) this.shells.delete(id);
  }

  /* ---------- Night ---------- */

  private lightsOf(world: World): Light[] {
    const lights = this.effects.lights();
    const flicker = 0.85 + 0.15 * Math.sin(this.time * 13) * Math.sin(this.time * 7.3);
    for (const wreck of world.wrecks) if (wreck.burning > 0) lights.push({ x: wreck.x, y: wreck.y, radius: 150, strength: Math.min(1, wreck.burning / 3) * flicker, warm: true });
    for (const shell of world.shells) lights.push({ x: shell.x, y: shell.y, radius: 46, strength: 0.8, warm: true });
    for (const tank of world.tanks) if (tank) lights.push({ x: tank.x, y: tank.y, radius: 58, strength: 0.55, warm: false });
    return lights;
  }

  private drawNight(ctx: Ctx, world: World, shake: { x: number; y: number }) {
    const dark = this.dark;
    if (!dark) return;
    const d = dark.ctx;
    const k = dark.canvas.width / FIELD_W;
    d.setTransform(1, 0, 0, 1, 0, 0);
    d.globalCompositeOperation = "source-over";
    d.clearRect(0, 0, dark.canvas.width, dark.canvas.height);
    d.fillStyle = NIGHT.dark;
    d.fillRect(0, 0, dark.canvas.width, dark.canvas.height);
    d.setTransform(k, 0, 0, k, 0, 0);
    d.globalCompositeOperation = "destination-out";
    const lights = this.lightsOf(world);
    for (const light of lights) {
      const g = d.createRadialGradient(light.x, light.y, 0, light.x, light.y, light.radius);
      g.addColorStop(0, `rgba(0,0,0,${Math.min(1, light.strength)})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      d.fillStyle = g;
      d.fillRect(light.x - light.radius, light.y - light.radius, light.radius * 2, light.radius * 2);
    }
    // The beams are cut out softly: a lamp's edge is never a sharp line.
    d.filter = "blur(5px)";
    for (const tank of world.tanks) if (tank) this.headlamp(d, tank.x, tank.y, tank.heading, 1);
    d.filter = "none";
    d.globalCompositeOperation = "source-over";

    ctx.save();
    ctx.translate(this.field.x + shake.x, this.field.y + shake.y);
    ctx.drawImage(dark.canvas, 0, 0, this.field.w, this.field.h);
    // The warm spill of the fires and the faint haze in the lamp beams.
    ctx.scale(this.scale, this.scale);
    ctx.globalCompositeOperation = "lighter";
    for (const light of lights) {
      if (!light.warm) continue;
      const g = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, light.radius * 0.9);
      g.addColorStop(0, `rgba(255, 150, 60, ${0.28 * light.strength})`);
      g.addColorStop(1, "rgba(255, 120, 40, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(light.x - light.radius, light.y - light.radius, light.radius * 2, light.radius * 2);
    }
    for (const tank of world.tanks) if (tank) this.headlamp(ctx, tank.x, tank.y, tank.heading, 0.12);
    ctx.restore();
  }

  /** The beam of the tank's lamps: a cone ahead of it, fading with distance. */
  private headlamp(ctx: Ctx, x: number, y: number, heading: number, strength: number) {
    const fx = x + Math.cos(heading) * 28;
    const fy = y + Math.sin(heading) * 28;
    const reach = 330;
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, reach);
    g.addColorStop(0, strength >= 1 ? "rgba(0,0,0,0.92)" : `rgba(255, 244, 210, ${strength})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(fx + Math.cos(heading + Math.PI / 2) * 12, fy + Math.sin(heading + Math.PI / 2) * 12);
    ctx.lineTo(fx + Math.cos(heading + 0.36) * reach, fy + Math.sin(heading + 0.36) * reach);
    ctx.lineTo(fx + Math.cos(heading - 0.36) * reach, fy + Math.sin(heading - 0.36) * reach);
    ctx.lineTo(fx + Math.cos(heading - Math.PI / 2) * 12, fy + Math.sin(heading - Math.PI / 2) * 12);
    ctx.closePath();
    ctx.fill();
  }

  /* ---------- The camera ---------- */

  /** Softens the far and near edges of the board, the way a close photograph of a model does. */
  private tiltShift(ctx: Ctx) {
    const soft = this.soft;
    if (!soft) return;
    const s = soft.ctx;
    const { w, h } = { w: soft.canvas.width, h: soft.canvas.height };
    s.globalCompositeOperation = "source-over";
    s.clearRect(0, 0, w, h);
    s.filter = `blur(${Math.max(1.5, 2.2 * this.ratio)}px)`;
    s.drawImage(ctx.canvas, this.field.x, this.field.y, this.field.w, this.field.h, 0, 0, w, h);
    s.filter = "none";
    s.globalCompositeOperation = "destination-in";
    const band = s.createLinearGradient(0, 0, 0, h);
    band.addColorStop(0, "rgba(0,0,0,1)");
    band.addColorStop(0.2, "rgba(0,0,0,0)");
    band.addColorStop(0.8, "rgba(0,0,0,0)");
    band.addColorStop(1, "rgba(0,0,0,1)");
    s.fillStyle = band;
    s.fillRect(0, 0, w, h);
    s.globalCompositeOperation = "source-over";
    ctx.drawImage(soft.canvas, this.field.x, this.field.y, this.field.w, this.field.h);
  }

  private vignette(ctx: Ctx) {
    const { x, y, w, h } = this.field;
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.45, x + w / 2, y + h / 2, Math.max(w, h) * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, this.theme === "dark" ? "rgba(0,0,10,0.35)" : "rgba(60,35,10,0.18)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }
}
