import type { Performance } from "@/lib/music/perform/cues";
import { GrandPianist } from "../instruments/keyboards";
import { castLook, type Wardrobe } from "../looks";
import { ellipse, hash, poly, pt, roundRect, type Light, type Painter } from "../paint";
import { drawSeated, type Player } from "../players";
import { Scene, type FrameInfo, type Region, type Theme, type World } from "../stage";

/*
 * The Notebook pieces in the Original Score: one harpsichordist in a
 * music room of the 1720s, the left hand on the bass, the right on the tune.
 * By day the room is pale panelling, a tall window and a parquet floor; by
 * night a candelabra lights the keys and the painted lid.
 */

const PERIOD: Wardrobe = {
  outfits: ["jacket", "gown", "vest"],
  tops: ["#6a2430", "#2f4a3a", "#3a3058", "#7a5a2a"],
  trims: ["#f4ead6", "#e8d29a"],
  bottoms: ["#2a2230", "#3a2a22"],
  shoes: ["#1a1410"],
  hair: ["ponytail", "bun", "waves", "curly"],
  skirtChance: 0.5,
  glasses: 0,
};

/** True when every track is a harpsichord: the room for the Notebook pieces. */
export const harpsichordOnly = (perf: Performance) => perf.tracks.length > 0 && perf.tracks.every((c) => !c.track.patch.drums && c.track.patch.program === 6);

export class MusicRoom extends Scene {
  readonly caption = "One harpsichordist, two voices: the left hand plays the bass, the right hand the tune, note for note as the 1725 Notebook has them.";
  private player: Player;

  constructor(perf: Performance) {
    super(perf);
    const look = castLook(hash(`${perf.arrangement.songId}/harpsichord`), PERIOD);
    this.player = new GrandPianist(perf.tracks, look, { x: -30, y: 0, scale: 0.95, face: 0.6, phase: 0.4 }, "harpsichord");
  }

  protected world(): World {
    // Room above the player's head, so a short laptop view never crops it.
    return { x0: -84, x1: 84, y0: -126, y1: 12 };
  }

  protected light(theme: Theme): Light {
    return theme === "dark"
      ? { dir: { x: 0.6, y: -0.8 }, shadow: "#1a0e08", shadeAmount: 0.5, shadeDepth: 3.2, rim: { color: "#ffd59a", width: 1, alpha: 0.95 }, ink: 0.8, inkTone: "#1a0e08" }
      : { dir: { x: -0.75, y: -0.66 }, shadow: "#5a4a3a", shadeAmount: 0.24, shadeDepth: 3, rim: { color: "#fffaf0", width: 0.8, alpha: 0.65 }, ink: 0.75, inkTone: "#3a2a1e" };
  }

  protected paintBackdrop(ctx: CanvasRenderingContext2D, theme: Theme) {
    const v = this.camera.view;
    const dark = theme === "dark";
    // Panelled walls: pale green and cream by day, deep green by candlelight.
    ctx.fillStyle = dark ? "#141b18" : "#dfe4d2";
    ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    ctx.strokeStyle = dark ? "rgba(216, 180, 90, 0.22)" : "rgba(170, 140, 80, 0.55)";
    ctx.lineWidth = 0.7;
    for (let x = Math.floor(v.x0 / 34) * 34; x < v.x1; x += 34) {
      ctx.strokeRect(x + 4, -96, 26, 54);
      ctx.strokeRect(x + 4, -34, 26, 26);
    }
    ctx.fillStyle = dark ? "#1c2420" : "#e8ead9";
    ctx.fillRect(v.x0, -40, v.x1 - v.x0, 3);
    // A tall window on the left: daylight by day, a dark pane with the moon by night.
    ctx.fillStyle = dark ? "#0c1424" : "#cfe4f2";
    ctx.beginPath();
    ctx.moveTo(-74, -42);
    ctx.lineTo(-74, -86);
    ctx.arc(-62, -86, 12, Math.PI, 0);
    ctx.lineTo(-50, -42);
    ctx.fill();
    ctx.strokeStyle = dark ? "#3a3428" : "#b89a6a";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(-62, -98);
    ctx.lineTo(-62, -42);
    ctx.moveTo(-74, -66);
    ctx.lineTo(-50, -66);
    ctx.stroke();
    if (dark) {
      ctx.fillStyle = "#e8e2c8";
      ctx.beginPath();
      ctx.arc(-56, -84, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // A gilt-framed painting on the right: a quiet landscape in a few strokes.
    ctx.fillStyle = dark ? "#5a4620" : "#c9a656";
    ctx.fillRect(40, -88, 34, 26);
    ctx.fillStyle = dark ? "#263a40" : "#9fc0cc";
    ctx.fillRect(42.5, -85.5, 29, 21);
    ctx.fillStyle = dark ? "#2e3a22" : "#7f9a5e";
    ctx.beginPath();
    ctx.moveTo(42.5, -68);
    ctx.quadraticCurveTo(52, -76, 60, -70);
    ctx.quadraticCurveTo(66, -74, 71.5, -69);
    ctx.lineTo(71.5, -64.5);
    ctx.lineTo(42.5, -64.5);
    ctx.fill();
    // The parquet floor, its herringbone just suggested.
    ctx.fillStyle = dark ? "#2a1a10" : "#b98a58";
    ctx.fillRect(v.x0, -4, v.x1 - v.x0, v.y1 + 4);
    ctx.strokeStyle = dark ? "rgba(255, 220, 160, 0.06)" : "rgba(90, 60, 30, 0.22)";
    ctx.lineWidth = 0.4;
    for (let x = Math.floor(v.x0 / 8) * 8; x < v.x1; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, -4);
      ctx.lineTo(x + 6, v.y1);
      ctx.moveTo(x + 8, -4);
      ctx.lineTo(x + 2, v.y1);
      ctx.stroke();
    }
    if (dark) {
      // The candles' warm pool on the floor and the wall behind the player.
      const glow = ctx.createRadialGradient(20, -40, 2, 20, -40, 90);
      glow.addColorStop(0, "rgba(255, 196, 110, 0.32)");
      glow.addColorStop(1, "rgba(255, 196, 110, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    } else {
      ctx.fillStyle = "rgba(255, 250, 230, 0.45)";
      ctx.fill(poly([pt(-74, -2), pt(-50, -2), pt(-30, 12), pt(-62, 12)]));
    }
  }

  protected paintScene(p: Painter, frame: FrameInfo) {
    const dark = frame.theme === "dark";
    const muted = this.player.ids.every((id) => frame.muted.has(id));
    p.contactShadow(this.player.seat.x + 34, 1, 56, 4, "#000000", dark ? 0.45 : 0.22);
    const before = p.ctx.globalAlpha;
    if (muted) p.ctx.globalAlpha = 0.45;
    drawSeated(p, this.player, frame, muted, this.player.floor);
    p.ctx.globalAlpha = before;
    this.candelabra(p, frame);
  }

  /** A brass candelabra on a slim stand beside the instrument; its flames waver unless motion is reduced. */
  private candelabra(p: Painter, frame: FrameInfo) {
    const dark = frame.theme === "dark";
    const brass = dark ? "#b08a3a" : "#a8843e";
    p.part(roundRect(62, -46, 2, 46, 0.6), brass, { rim: false });
    p.part(ellipse(63, -1, 6, 1.6), brass, { rim: false });
    p.line(poly([pt(55, -50), pt(63, -46), pt(71, -50)]), brass, 1.1);
    for (const x of [55, 63, 71]) {
      const top = x === 63 ? -58 : -55;
      p.part(roundRect(x - 0.9, top, 1.8, x === 63 ? 10 : 6, 0.4), "#f4ecd8", { rim: false, inkScale: 0.5 });
      const sway = frame.reduced ? 0 : Math.sin(frame.wall * 7 + x) * 0.25;
      p.flat(ellipse(x + sway, top - 1.6, 0.9, 1.7), "#ffcf6a", dark ? 1 : 0.85);
      p.flat(ellipse(x + sway * 0.6, top - 1.2, 0.4, 0.8), "#fff6d8", 1);
    }
  }

  regions(): Region[] {
    const { seat, box, floor, ids, label } = this.player;
    return [this.region(ids, label, seat.x + box.x0 * seat.scale, seat.y + (box.y0 - floor) * seat.scale, seat.x + (box.x1 + 8) * seat.scale, seat.y + (box.y1 - floor) * seat.scale)];
  }
}
