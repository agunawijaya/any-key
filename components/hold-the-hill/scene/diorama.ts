import { css } from "@/components/over-short/scene/color";
import { context, dab, makeCanvas } from "@/components/over-short/scene/paint";
import { Bursts } from "./bursts";
import { FIGURE, GUN_DEPTH } from "./camp";
import { drawCompany, type CompanyState } from "./company";
import { groundAt, paintGround, plantTrees, type GroundField, type Tree } from "./ground";
import { muzzleOffset } from "./gun";
import { PALETTES, type Palette, type Theme } from "./palette";
import { drawClouds, makeClouds, paintBackdrop, type Cloud } from "./sky";
import { surfaceAt, type HillView } from "./view";

/*
 * The whole picture, back to front: the sky and the far ranges (painted
 * once), the drifting clouds, the hill (painted again only when a shell
 * changes it), the two companies, the smoke and fire, the shell and the
 * faint arc of the last shot. At night the fires and the bursts throw
 * their light over everything. A camera transform frames it: the sky and
 * the clouds move less than the hill, as far things do. The hill is
 * painted at up to twice the screen's resolution so it stays crisp when the
 * camera comes in close.
 */

/** A transform for the canvas, as setTransform takes it. */
export type Transform = [number, number, number, number, number, number];

/** How the camera frames the scene: a transform for each layer, and the field's y at the top of the frame. */
export type Lens = { world: Transform; sky: Transform; clouds: Transform; top: number };

/** The most pixels the painted hill may take: past this it is painted at less than twice the screen. */
const GROUND_PIXEL_BUDGET = 14_000_000;

export type ShellInFlight = { x: number; y: number; trail: { x: number; y: number }[] };

export type SceneFrame = {
  theme: Theme;
  /** Seconds on the scene's clock: it keeps the flags and smoke moving. */
  time: number;
  reduced: boolean;
  /** The ground as it stands; bump `version` whenever a crater changes it. */
  field: GroundField & { version: number };
  companies: [CompanyState, CompanyState];
  wind: number;
  shell: ShellInFlight | null;
  /** The last shot's arc, in columns and heights, drawn faintly as a guide. */
  guide: { x: number; y: number }[] | null;
  /** Every crater dug this battle, and when: each goes on smoking, less and less. */
  craters: Smoulder[];
};

export type Smoulder = { column: number; since: number };

export class Diorama {
  readonly bursts: Bursts;
  private backdrop: { key: string; canvas: HTMLCanvasElement } | null = null;
  private clouds: { key: string; list: Cloud[] } | null = null;
  private ground: { look: string; version: number; heights: Float64Array; canvas: HTMLCanvasElement } | null = null;
  private trees: Tree[] | null = null;
  private lastView: HillView | null = null;

  constructor(private readonly seed: string) {
    this.bursts = new Bursts(seed);
  }

  /** The gun fires: its flash is drawn by the gun, its smoke comes out of the muzzle here. */
  fireGun(side: 0 | 1, field: Pick<GroundField, "heights" | "original" | "bases">, aim: number) {
    const view = this.lastView;
    if (!view) return;
    const base = field.bases[side];
    const toward = side === 0 ? 1 : -1;
    const offset = muzzleOffset(view.sx * FIGURE, aim);
    const ground = groundAt(field, base, GUN_DEPTH) + GUN_DEPTH;
    const radians = (aim * Math.PI) / 180;
    this.bursts.muzzle(base + (toward * offset.x) / view.sx, ground - offset.y / view.sy, ground, toward > 0 ? radians : Math.PI - radians);
  }

  /** The field changed under us (a new battle): forget the trees and the painted ground. */
  newField() {
    this.trees = null;
    this.ground = null;
  }

  draw(ctx: CanvasRenderingContext2D, view: HillView, ratio: number, frame: SceneFrame, lens: Lens) {
    const palette = PALETTES[frame.theme];
    const size = `${Math.round(view.width * ratio)}x${Math.round(view.height * ratio)}`;
    const look = `${size}/${frame.theme}`;
    this.lastView = view;
    this.trees ??= plantTrees(frame.field, this.seed);

    if (this.backdrop?.key !== look) {
      const canvas = makeCanvas(view.width * ratio, view.height * ratio);
      paintBackdrop(context(canvas), view, palette, this.seed, ratio);
      this.backdrop = { key: look, canvas };
    }
    if (this.clouds?.key !== look) this.clouds = { key: look, list: makeClouds(view, palette, this.seed, ratio) };
    const detail = Math.max(ratio, Math.min(ratio * 2, Math.sqrt(GROUND_PIXEL_BUDGET / (view.width * view.height))));
    this.paintGroundFor(view, detail, palette, frame.field, look);
    const ground = this.ground!;

    ctx.save();
    ctx.setTransform(...lens.sky);
    ctx.drawImage(this.backdrop.canvas, 0, 0, view.width, view.height);
    ctx.setTransform(...lens.clouds);
    drawClouds(ctx, view, this.clouds.list, frame.wind, frame.time, palette.night);
    ctx.setTransform(...lens.world);
    ctx.drawImage(ground.canvas, 0, 0, view.width, view.height);

    drawSmoulders(ctx, view, frame, palette.night);
    for (const company of frame.companies) drawCompany(ctx, view, palette, frame.field, company, frame.time, frame.reduced);
    this.bursts.wind = frame.wind;
    this.bursts.draw(ctx, view, palette.night);
    if (frame.guide) drawGuide(ctx, view, frame.guide, palette.night);
    if (frame.shell) drawShell(ctx, view, frame.shell, palette.night, lens.top);
    if (palette.night) this.throwLight(ctx, view);
    ctx.restore();
  }

  /**
   * Keeps the painted hill in step with the field. A new size, theme or
   * battle paints it all; a crater paints again only the strip of columns
   * whose heights changed, with room for its lip and any tree beside it.
   */
  private paintGroundFor(view: HillView, ratio: number, palette: Palette, field: SceneFrame["field"], look: string) {
    const known = this.ground;
    if (known && known.look === look && known.version === field.version) return;
    const heights = Float64Array.from(field.heights as ArrayLike<number>);
    if (known && known.look === look) {
      let first = -1;
      let last = -1;
      for (let i = 1; i < heights.length; i++) {
        if (heights[i] !== known.heights[i]) {
          if (first < 0) first = i;
          last = i;
        }
      }
      if (first > 0) paintGround(context(known.canvas), view, ratio, palette, field, this.trees!, this.seed, [first - 18, last + 18]);
      this.ground = { ...known, version: field.version, heights };
      return;
    }
    const canvas = known?.canvas.width === Math.round(view.width * ratio) && known.canvas.height === Math.round(view.height * ratio) ? known.canvas : makeCanvas(view.width * ratio, view.height * ratio);
    paintGround(context(canvas), view, ratio, palette, field, this.trees!, this.seed);
    this.ground = { look, version: field.version, heights, canvas };
  }

  /** At night every fire and flash lights the hill around it. */
  private throwLight(ctx: CanvasRenderingContext2D, view: HillView) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const light of this.bursts.lights(view)) {
      const r = Math.max(8, light.radius * 1.6);
      const g = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, r);
      g.addColorStop(0, css(light.color, Math.min(0.6, 0.4 * light.intensity)));
      g.addColorStop(1, css(light.color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(light.x - r, light.y - r, r * 2, r * 2);
    }
    ctx.restore();
  }
}

/**
 * The craters keep smoking: a thin thread of smoke from each, leaning
 * downwind, thick for the first minute and then a wisp that lasts the
 * battle. At night the scorched floor of each crater glows a little.
 */
function drawSmoulders(ctx: CanvasRenderingContext2D, view: HillView, frame: SceneFrame, night: number) {
  const unit = Math.min(view.sx, view.sy);
  const lean = Math.max(-1.4, Math.min(1.4, frame.wind / 30));
  for (const crater of frame.craters) {
    const age = frame.time - crater.since;
    if (age < 0) continue;
    const strength = 0.25 + 0.75 * Math.exp(-age / 50);
    const x = view.x(crater.column);
    const y = view.y(surfaceAt(frame.field.heights, crater.column));
    if (night) {
      // At night the crater burns: an ember glow on its floor, low flames for the first minute or so.
      const flicker = frame.reduced ? 0.9 : 0.8 + 0.2 * Math.sin(frame.time * 11 + crater.column) * Math.sin(frame.time * 6.3);
      dab(ctx, x, y - unit * 0.3, unit * 9, [255, 120, 50], 0.3 * strength * flicker);
      const flames = Math.exp(-age / 40);
      for (let i = 0; i < 5 && flames > 0.08; i++) {
        const tall = unit * (1.6 + 1.2 * Math.abs(Math.sin(frame.time * (7 + i * 2.3) + i + crater.column))) * flames;
        dab(ctx, x + (i - 2) * unit * 0.8, y - tall * 0.5, unit * 0.8, [255, 140 + i * 18, 50], 0.9 * flicker * flames, 2);
        dab(ctx, x + (i - 2) * unit * 0.8, y - tall * 0.35, unit * 0.35, [255, 235, 180], 0.8 * flicker * flames, 1.6);
      }
    }
    const puffs = 7;
    for (let i = 0; i < puffs; i++) {
      const phase = frame.reduced ? i / puffs : (frame.time * 0.16 + i / puffs + crater.column * 0.013) % 1;
      const rise = phase * unit * 26;
      const drift = lean * rise * 0.9 + Math.sin(phase * 5 + crater.column) * unit * 0.8;
      const grey = night ? ([70, 70, 80] as const) : ([120, 112, 108] as const);
      dab(ctx, x + drift, y - unit - rise, unit * (0.8 + phase * 3.2), [grey[0], grey[1], grey[2]], 0.2 * strength * (1 - phase) * Math.min(1, phase * 6));
    }
  }
}

/** The shell: an iron ball with a glint and a thin trail of smoke, or a marker at the top edge while it is out of sight above. */
function drawShell(ctx: CanvasRenderingContext2D, view: HillView, shell: ShellInFlight, night: number, top: number) {
  const unit = Math.min(view.sx, view.sy);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // The trail twice over: a soft dark edge so it shows against bright cloud, then the pale smoke itself.
  const passes = [
    { width: 1.1, color: night ? "rgb(10 12 24 / 0.35)" : "rgb(70 50 60 / 0.28)" },
    { width: 0.55, color: night ? "rgb(225 215 200 / 0.7)" : "rgb(255 250 240 / 0.85)" },
  ];
  for (const pass of passes) {
    for (let i = 1; i < shell.trail.length; i++) {
      const from = shell.trail[i - 1];
      const to = shell.trail[i];
      const t = i / shell.trail.length;
      ctx.globalAlpha = t;
      ctx.strokeStyle = pass.color;
      ctx.lineWidth = unit * pass.width * (0.4 + t * 0.8);
      ctx.beginPath();
      ctx.moveTo(view.x(from.x), view.y(from.y));
      ctx.lineTo(view.x(to.x), view.y(to.y));
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  const x = view.x(shell.x);
  const y = view.y(shell.y);
  if (y < top + 4) {
    // Above the top of the picture: a small chevron says where it will come down from.
    ctx.fillStyle = night ? "rgb(240 220 170)" : "rgb(40 30 30 / 0.8)";
    ctx.beginPath();
    ctx.moveTo(x, top + 4);
    ctx.lineTo(x - unit, top + 4 + unit * 1.4);
    ctx.lineTo(x + unit, top + 4 + unit * 1.4);
    ctx.fill();
  } else {
    dab(ctx, x, y, unit * 3, night ? [255, 190, 110] : [255, 245, 220], night ? 0.55 : 0.5);
    ctx.fillStyle = "rgb(30 26 26)";
    ctx.beginPath();
    ctx.arc(x, y, unit * 1.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night ? "rgb(255 210 150 / 0.85)" : "rgb(255 236 200 / 0.9)";
    ctx.beginPath();
    ctx.arc(x - unit * 0.32, y - unit * 0.32, unit * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The last shot's arc as a faint dotted line, so a player can see what to change. */
function drawGuide(ctx: CanvasRenderingContext2D, view: HillView, points: { x: number; y: number }[], night: number) {
  ctx.save();
  ctx.strokeStyle = night ? "rgb(220 225 255 / 0.32)" : "rgb(255 250 235 / 0.55)";
  ctx.lineWidth = Math.max(1, view.sx * 0.28);
  ctx.setLineDash([view.sx * 0.6, view.sx * 1.4]);
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(view.x(p.x), view.y(p.y)) : ctx.lineTo(view.x(p.x), view.y(p.y))));
  ctx.stroke();
  ctx.restore();
}
