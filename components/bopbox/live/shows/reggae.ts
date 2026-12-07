import { cast, type Role } from "@/lib/music/perform/cast";
import type { Performance, TrackCues } from "@/lib/music/perform/cues";
import { mix } from "@/lib/kit/color";
import type { Look } from "../figure";
import type { Wardrobe } from "../looks";
import { ellipse, poly, pt, seededRandom, type Light, type Painter } from "../paint";
import { playerFor } from "../roster";
import type { FrameInfo, Theme } from "../stage";
import { BandStage, type Booking, type Slot } from "./band";

/*
 * A reggae band on a porch, not a stage: three horns carry the tune in
 * unison and harmony, the organ bubbles and the skank guitar and bass sway
 * on the off-beat behind them. Day is a yard at golden hour, palm shade and
 * a washing line; night is the same yard after the sun's gone, string
 * lights strung between the posts. Red, gold and green run through the
 * band's clothes and the yard itself, the way a reggae stage always reads.
 */

const RED = "#c8102e";
const GOLD = "#f6c700";
const GREEN = "#009b3a";

const BAND: Wardrobe = {
  outfits: ["tee", "tank", "shirt", "vest"],
  tops: [GREEN, GOLD, RED, "#1c1a16", "#f2ead6"],
  trims: ["#f2ead6", "#1c1a16", GOLD],
  bottoms: ["#1c1a16", GREEN, "#3a2a1c", "#f2ead6"],
  shoes: ["#1c1a16", "#f2ead6"],
  hair: ["locs", "locs", "tam"],
  beard: 0.25,
  glasses: 0.15,
  shortSleeves: 0.7,
  patternChance: 0.5,
};

const PALM = "#1e4a2a";
const LIGHTS = [RED, GOLD, GREEN];
/** Seven players (three horns up front, four on the riser) read wider than the old five-piece band did. */
const POST_X = 230;
const LIGHT_COUNT = 18;

type Palette = { sky: string; skyLow: string; yard: string; yardEdge: string; posts: string; dim: number };

const PALETTES: Record<Theme, Palette> = {
  // Golden hour: the sun's gone low and orange behind the posts.
  light: { sky: "#f2b25a", skyLow: "#fde2a8", yard: "#8a6a3a", yardEdge: "#5c4524", posts: "#5c4328", dim: 1 },
  // Same yard once the sun's down: deep blue dusk, string lights doing the work.
  dark: { sky: "#0a1220", skyLow: "#16283a", yard: "#1c2418", yardEdge: "#0e1410", posts: "#120e0a", dim: 0.55 },
};

export class ReggaeStage extends BandStage {
  readonly caption = "The reggae band: the horns carry the tune, the organ bubbles and the skank and bass hold the one drop. Tap a player to mute them.";
  protected readonly wardrobe = BAND;

  constructor(perf: Performance) {
    super(perf);
    this.book(perf);
  }

  /** The horns lead out front, trumpet in the middle; the organ moves back now they carry the tune. */
  protected slot(cues: TrackCues, role: Role): Slot | undefined {
    if (role === "sax") return { row: 0, order: 0 };
    if (role === "trumpet") return { row: 0, order: 1 };
    if (role === "trombone") return { row: 0, order: 2 };
    if (role === "organ") return { row: 1, order: 0 };
    if (role === "guitar") return { row: 1, order: 1 };
    if (role === "bassGuitar" || role === "bass") return { row: 1, order: 2 };
    if (role === "drumkit") return { row: 1, order: 3 };
    return undefined;
  }

  /**
   * A seven-piece band needs its own widths: the stock widths for a horn
   * (54) and this back line (54-84) put the skank guitarist almost exactly
   * behind the sax player, a near-total overlap on every song. Spreading
   * the horns out to 70 each clears every back-row player by 45 units or
   * more, whichever order the back line falls in, without changing how any
   * other show (which never books all seven of these roles at once) lays
   * its own players out.
   */
  protected special(perf: Performance, look: (id: string) => Look) {
    const widths: Partial<Record<Role, number>> = { sax: 70, trumpet: 70, trombone: 70, organ: 54, guitar: 54, bassGuitar: 54, drumkit: 54 };
    const bookings: Booking[] = [];
    const claimed = new Set<string>();
    for (const cues of perf.tracks) {
      const role = cast(cues.track).role;
      const slot = this.slot(cues, role);
      if (!slot) continue;
      claimed.add(cues.track.id);
      const width = widths[role] ?? 54;
      bookings.push({ slot, width, make: (seat) => playerFor([cues], look(cues.track.id), seat, { kind: "band" }) });
    }
    return { bookings, claimed };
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
    this.riserBands(ctx);
    this.amps(ctx, theme);
    // The yard: packed earth, a worn path down the middle.
    ctx.fillStyle = pal.yard;
    ctx.fillRect(v.x0, -6, v.x1 - v.x0, 18);
    ctx.fillStyle = mix(pal.yard, "#ffffff", 0.12);
    ctx.fill(ellipse(0, 4, 90, 6));
    ctx.fillStyle = pal.yardEdge;
    ctx.fillRect(v.x0, v.y1 - 4, v.x1 - v.x0, 4);
  }

  /** A red-gold-green banner slung between the posts, behind the band; plain bands of colour, no emblem. */
  private flag(ctx: CanvasRenderingContext2D, breeze: number) {
    const bands = [RED, GOLD, GREEN];
    const sag = 10 + breeze * 4;
    const y0 = -108;
    const h = 16 / bands.length;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-POST_X + 6, y0);
    ctx.quadraticCurveTo(0, y0 + sag, POST_X - 6, y0);
    ctx.lineTo(POST_X - 6, y0 + 16);
    ctx.quadraticCurveTo(0, y0 + sag + 16, -POST_X + 6, y0 + 16);
    ctx.closePath();
    ctx.clip();
    bands.forEach((band, i) => {
      ctx.fillStyle = band;
      ctx.fillRect(-POST_X, y0 - 2 + i * h, POST_X * 2, h + sag + 2);
    });
    ctx.restore();
  }

  /** The riser's front edge in the same three colours, so the colour runs through the back line too. */
  private riserBands(ctx: CanvasRenderingContext2D) {
    const back = this.players.filter((pl) => pl.seat.y < 0).map((pl) => pl.seat.x);
    if (!back.length) return;
    const x0 = Math.min(...back) - 50;
    const x1 = Math.max(...back) + 50;
    const bands = [RED, GOLD, GREEN];
    const h = 2.4;
    bands.forEach((band, i) => {
      ctx.fillStyle = band;
      ctx.fillRect(x0, -46 + i * h, x1 - x0, h);
    });
  }

  /** A bass amp and a guitar amp behind the riser, one grille cloth in each of the three colours. */
  private amps(ctx: CanvasRenderingContext2D, theme: Theme) {
    const cab = theme === "dark" ? "#17140f" : "#2a2218";
    for (const [x, grille] of [
      [-30, GOLD],
      [30, GREEN],
    ] as const) {
      ctx.fillStyle = cab;
      ctx.fillRect(x - 11, -58, 22, 24);
      ctx.fillStyle = grille;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x - 8, -55, 16, 18);
      ctx.globalAlpha = 1;
    }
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
    for (const x of [-POST_X, POST_X]) {
      ctx.fillStyle = pal.posts;
      ctx.fillRect(x - 4, -118, 8, 118);
    }
    ctx.strokeStyle = pal.posts;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-POST_X, -100);
    ctx.quadraticCurveTo(0, -118, POST_X, -100);
    ctx.stroke();
    const r = seededRandom(29);
    for (let i = 0; i <= LIGHT_COUNT; i++) {
      const t = i / LIGHT_COUNT;
      const x = -POST_X + t * POST_X * 2;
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
      const bx = side * (POST_X + 48);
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
    const { ctx } = p;
    this.flag(ctx, frame.reduced ? 0 : Math.sin(frame.wall * 0.5) * 3);
    if (frame.theme !== "dark" || frame.reduced) return;
    // The string lights flicker softly, each on its own slow beat.
    const r = seededRandom(31);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i <= LIGHT_COUNT; i++) {
      const t = i / LIGHT_COUNT;
      const x = -POST_X + t * POST_X * 2;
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
