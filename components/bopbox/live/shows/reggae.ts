import type { Role } from "@/lib/music/perform/cast";
import type { Performance, TrackCues } from "@/lib/music/perform/cues";
import { mix } from "@/lib/kit/color";
import type { Wardrobe } from "../looks";
import { ellipse, poly, pt, seededRandom, type Light, type Painter } from "../paint";
import type { FrameInfo, Theme } from "../stage";
import { BandStage, type Slot } from "./band";

/*
 * A reggae band on a porch, not a stage: the flute leads, the organ bubbles
 * underneath, the skank guitar and bass sway on the off-beat behind. Day is
 * a yard at golden hour, palm shade and a washing line; night is the same
 * yard after the sun's gone, string lights strung between the posts.
 */

const BAND: Wardrobe = {
  outfits: ["tee", "tank", "shirt", "vest"],
  tops: ["#2e7d4f", "#d9a23b", "#c23b3b", "#3b5bc2", "#f2ead6"],
  trims: ["#f2ead6", "#1c1a16"],
  bottoms: ["#d9a23b", "#2e5c3a", "#3a2a1c", "#f2ead6"],
  shoes: ["#1c1a16", "#f2ead6"],
  hair: ["short", "afro", "braids", "curly", "crop", "beanie"],
  beard: 0.25,
  glasses: 0.15,
  shortSleeves: 0.7,
};

const PALM = "#1e4a2a";
const LIGHTS = ["#ffd23d", "#ff8a3d", "#5cff9d", "#ff5aa5"];

type Palette = { sky: string; skyLow: string; yard: string; yardEdge: string; posts: string; dim: number };

const PALETTES: Record<Theme, Palette> = {
  // Golden hour: the sun's gone low and orange behind the posts.
  light: { sky: "#f2b25a", skyLow: "#fde2a8", yard: "#8a6a3a", yardEdge: "#5c4524", posts: "#5c4328", dim: 1 },
  // Same yard once the sun's down: deep blue dusk, string lights doing the work.
  dark: { sky: "#0a1220", skyLow: "#16283a", yard: "#1c2418", yardEdge: "#0e1410", posts: "#120e0a", dim: 0.55 },
};

export class ReggaeStage extends BandStage {
  readonly caption = "The reggae band: flute and organ out front, the skank and bass holding the one drop. Tap a player to mute them.";
  protected readonly wardrobe = BAND;

  constructor(perf: Performance) {
    super(perf);
    this.book(perf);
  }

  /** Flute and organ lead out front; the skank, bass and kit settle in behind them. */
  protected slot(cues: TrackCues, role: Role): Slot | undefined {
    if (cues.track.role === "melody") return { row: 0, order: 0 };
    if (role === "organ") return { row: 0, order: 1 };
    if (role === "guitar") return { row: 1, order: 0 };
    if (role === "bassGuitar" || role === "bass") return { row: 1, order: 1 };
    if (role === "drumkit") return { row: 1, order: 2 };
    return undefined;
  }

  protected light(theme: Theme): Light {
    return theme === "dark"
      ? { dir: { x: 0.3, y: -0.9 }, shadow: "#0a1418", shadeAmount: 0.42, shadeDepth: 3, rim: { color: "#ffd23d", width: 0.8, alpha: 0.8 }, ink: 0.75, inkTone: "#0e1a14" }
      : { dir: { x: -0.65, y: -0.72 }, shadow: "#6a4a2a", shadeAmount: 0.24, shadeDepth: 3, rim: { color: "#ffe8b0", width: 0.7, alpha: 0.7 }, ink: 0.7, inkTone: "#3a2a18" };
  }

  protected paintBackdrop(ctx: CanvasRenderingContext2D, theme: Theme) {
    const pal = PALETTES[theme];
    const v = this.camera.view;
    const sky = ctx.createLinearGradient(0, v.y0, 0, 0);
    sky.addColorStop(0, pal.sky);
    sky.addColorStop(1, pal.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    if (theme === "light") this.sun(ctx, v);
    this.posts(ctx, pal);
    this.palms(ctx, v, theme);
    this.paintRiser(ctx, mix(pal.yard, "#ffffff", 0.1), mix(pal.yardEdge, "#000000", 0.15));
    // The yard: packed earth, a worn path down the middle.
    ctx.fillStyle = pal.yard;
    ctx.fillRect(v.x0, -6, v.x1 - v.x0, 18);
    ctx.fillStyle = mix(pal.yard, "#ffffff", 0.12);
    ctx.fill(ellipse(0, 4, 90, 6));
    ctx.fillStyle = pal.yardEdge;
    ctx.fillRect(v.x0, v.y1 - 4, v.x1 - v.x0, 4);
  }

  /** A low sun behind the posts, lighting the haze gold. */
  private sun(ctx: CanvasRenderingContext2D, v: { x0: number; x1: number; y0: number; y1: number }) {
    const g = ctx.createRadialGradient(0, -34, 0, 0, -34, 90);
    g.addColorStop(0, "rgba(255, 232, 176, 0.9)");
    g.addColorStop(1, "rgba(255, 232, 176, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, 110);
    ctx.fillStyle = "#fff3cf";
    ctx.beginPath();
    ctx.arc(0, -34, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Two posts holding up the porch roofline, with the string of lights slung between them. */
  private posts(ctx: CanvasRenderingContext2D, pal: Palette) {
    for (const x of [-150, 150]) {
      ctx.fillStyle = pal.posts;
      ctx.fillRect(x - 4, -118, 8, 118);
    }
    ctx.strokeStyle = pal.posts;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-150, -100);
    ctx.quadraticCurveTo(0, -118, 150, -100);
    ctx.stroke();
    const r = seededRandom(29);
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const x = -150 + t * 300;
      const y = -100 + Math.sin(t * Math.PI) * -18;
      ctx.fillStyle = LIGHTS[i % LIGHTS.length];
      ctx.globalAlpha = r() < 0.4 ? 0.6 : 1;
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** Palm fronds leaning in from both sides, casting shade over the yard. */
  private palms(ctx: CanvasRenderingContext2D, v: { x0: number; x1: number; y0: number; y1: number }, theme: Theme) {
    const r = seededRandom(7);
    const shade = theme === "dark" ? PALM : mix(PALM, "#000000", 0.1);
    for (const side of [-1, 1]) {
      const bx = side * 198;
      ctx.fillStyle = theme === "dark" ? "#0a1410" : "#3a2a18";
      ctx.fillRect(bx - 3, -70, 6, 70);
      for (let i = 0; i < 6; i++) {
        const spread = (i - 2.5) * 0.3 * side;
        ctx.fillStyle = shade;
        ctx.fill(poly([pt(bx, -70), pt(bx + side * (36 + r() * 10) * Math.cos(spread), -70 + Math.sin(spread) * 10 - 20 - r() * 8), pt(bx + side * 8, -78)]));
      }
    }
  }

  protected effects(p: Painter, frame: FrameInfo) {
    if (frame.theme !== "dark" || frame.reduced) return;
    const { ctx } = p;
    // The string lights flicker softly, each on its own slow beat.
    const r = seededRandom(31);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const x = -150 + t * 300;
      const y = -100 + Math.sin(t * Math.PI) * -18;
      const twinkle = 0.5 + 0.5 * Math.sin(frame.wall * (0.6 + r() * 0.5) + i * 1.7);
      ctx.globalAlpha = 0.15 + twinkle * 0.25;
      ctx.fillStyle = LIGHTS[i % LIGHTS.length];
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
