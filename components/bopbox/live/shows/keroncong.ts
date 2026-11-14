import type { Role } from "@/lib/music/perform/cast";
import type { Performance, TrackCues } from "@/lib/music/perform/cues";
import { mix } from "@/lib/kit/color";
import type { Wardrobe } from "../looks";
import { ellipse, seededRandom, type Light, type Painter } from "../paint";
import type { FrameInfo, Theme } from "../stage";
import { BandStage, type Slot } from "./band";

/*
 * Keroncong: a small seated combo on a veranda, not a stage. The flute
 * carries the tune, the violin doubles it softly behind, the cuk picks its
 * arpeggio and the ukulele and pizzicato cello keep time underneath. Night
 * is a lamplit veranda strung with warm bulbs under a few stars; day is the
 * same spot, an afternoon rehearsal with the shutters open.
 */

const BAND: Wardrobe = {
  outfits: ["shirt", "vest", "jacket"],
  tops: ["#2a3a2e", "#5c4428", "#3a2a3a", "#8a3a2a"],
  trims: ["#e8d9a8", "#f2ead0"],
  bottoms: ["#2a2420", "#1f2a24"],
  shoes: ["#1a1410"],
  hair: ["short", "crop", "waves", "bun", "bald"],
  beard: 0.2,
  glasses: 0.25,
};

const STARS = 40;

type Palette = { sky: string; skyLow: string; deck: string; deckEdge: string; rail: string; lamp: string; dim: number };

const PALETTES: Record<Theme, Palette> = {
  // Night: a deep veranda blue, the lamps doing all the work.
  dark: { sky: "#070b16", skyLow: "#111c30", deck: "#2a2420", deckEdge: "#15110e", rail: "#1c1612", lamp: "#ffcf8a", dim: 0.6 },
  // An afternoon rehearsal: shutters open, soft daylight, the rail in plain wood.
  light: { sky: "#cfe4ea", skyLow: "#eef0df", deck: "#b89468", deckEdge: "#7a5e3c", rail: "#9c7a4e", lamp: "#fff3c8", dim: 1 },
};

export class KeroncongStage extends BandStage {
  readonly caption = "The keroncong combo: flute over violin, the cuk picking fast underneath. Tap a player to mute them.";
  protected readonly wardrobe = BAND;

  constructor(perf: Performance) {
    super(perf);
    this.book(perf);
  }

  /** Flute and violin lead at the front rail; the cuk, cello and ukulele sit on the step behind. */
  protected slot(cues: TrackCues, role: Role): Slot | undefined {
    if (cues.track.role === "melody") return { row: 0, order: 1 };
    if (role === "violin") return { row: 0, order: 0 };
    if (role === "plucked") return { row: 1, order: 0 };
    if (role === "cello" || role === "bass") return { row: 1, order: 1 };
    if (role === "guitar") return { row: 1, order: 2 };
    return undefined;
  }

  protected light(theme: Theme): Light {
    return theme === "dark"
      ? { dir: { x: -0.3, y: -0.9 }, shadow: "#0a1018", shadeAmount: 0.46, shadeDepth: 3, rim: { color: "#ffcf8a", width: 0.9, alpha: 0.85 }, ink: 0.78, inkTone: "#10141c" }
      : { dir: { x: 0.55, y: -0.78 }, shadow: "#5a5240", shadeAmount: 0.22, shadeDepth: 3, rim: { color: "#fff8e4", width: 0.6, alpha: 0.55 }, ink: 0.72, inkTone: "#3a342a" };
  }

  protected paintBackdrop(ctx: CanvasRenderingContext2D, theme: Theme) {
    const pal = PALETTES[theme];
    const v = this.camera.view;
    const sky = ctx.createLinearGradient(0, v.y0, 0, 0);
    sky.addColorStop(0, pal.sky);
    sky.addColorStop(1, pal.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    if (theme === "dark") this.stars(ctx, v); else this.shutters(ctx, v, pal);
    this.lanterns(ctx, pal);
    this.paintRiser(ctx, mix(pal.deck, "#ffffff", 0.08), mix(pal.deckEdge, "#000000", 0.1));
    // The veranda deck and its low rail along the front.
    ctx.fillStyle = pal.deck;
    ctx.fillRect(v.x0, -6, v.x1 - v.x0, 18);
    ctx.fillStyle = pal.rail;
    ctx.fillRect(v.x0, 8, v.x1 - v.x0, 2);
    for (let x = v.x0 + 2; x < v.x1; x += 10) ctx.fillRect(x, 4, 1.4, 6);
    ctx.fillStyle = pal.deckEdge;
    ctx.fillRect(v.x0, 11, v.x1 - v.x0, v.y1 - 11);
  }

  /** A scatter of stars above the veranda roofline, steady since there's no weather here. */
  private stars(ctx: CanvasRenderingContext2D, v: { x0: number; x1: number; y0: number; y1: number }) {
    const r = seededRandom(43);
    for (let i = 0; i < STARS; i++) {
      const x = v.x0 + r() * (v.x1 - v.x0);
      const y = v.y0 + r() * 70;
      ctx.globalAlpha = 0.4 + r() * 0.5;
      ctx.fillStyle = "#f4f2e8";
      ctx.fillRect(x, y, 0.8, 0.8);
    }
    ctx.globalAlpha = 1;
  }

  /** Open shutters either side, daylight falling across the deck. */
  private shutters(ctx: CanvasRenderingContext2D, v: { x0: number; x1: number; y0: number; y1: number }, pal: Palette) {
    for (const side of [-1, 1]) {
      const x = side * 190;
      ctx.fillStyle = mix(pal.rail, "#2a1c0e", 0.3);
      ctx.fillRect(x - 10, -120, 20, 120);
      ctx.fillStyle = "#e8e0c0";
      ctx.globalAlpha = 0.5;
      ctx.fillRect(x - 6, -112, 12, 96);
      ctx.globalAlpha = 1;
    }
  }

  /** Round paper lanterns hung along the eaves, lit at night, closed and plain by day. */
  private lanterns(ctx: CanvasRenderingContext2D, pal: Palette) {
    for (let i = 0; i <= 6; i++) {
      const x = -150 + (i / 6) * 300;
      const y = -94 + Math.sin((i / 6) * Math.PI) * -6;
      ctx.strokeStyle = pal.rail;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x, -104);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = pal.lamp;
      ctx.globalAlpha = pal.dim;
      ctx.fill(ellipse(x, y + 4, 4, 5));
      ctx.globalAlpha = 1;
    }
  }

  protected effects(p: Painter, frame: FrameInfo) {
    if (frame.theme !== "dark" || frame.reduced) return;
    const { ctx } = p;
    // Each lantern glows a little brighter and dimmer on its own slow pulse.
    const r = seededRandom(53);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i <= 6; i++) {
      const x = -150 + (i / 6) * 300;
      const y = -94 + Math.sin((i / 6) * Math.PI) * -6 + 4;
      const glow = 0.5 + 0.5 * Math.sin(frame.wall * (0.4 + r() * 0.3) + i * 2.1);
      const g = ctx.createRadialGradient(x, y, 0, x, y, 20);
      g.addColorStop(0, `rgba(255, 207, 138, ${0.35 + glow * 0.25})`);
      g.addColorStop(1, "rgba(255, 207, 138, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - 20, y - 20, 40, 40);
    }
    ctx.restore();
  }
}
