import { FONT_STACKS } from "../../fonts";
import { vec, type Camera } from "../../scene/camera";
import { facing, fillPoly, hash, inPlane, mixHex, offscreen, type Ctx } from "../paint";
import { CORK } from "./layout";
import type { RoomPalette } from "./palette";
import type { RoomMood } from "./room";

/*
 * The cork board the target hangs on, covered in a family's score sheets:
 * a league page with tallies, the house record on an index card, a chart of
 * bullseyes on graph paper, a calendar, a snapshot of last year's champions,
 * the house rules. Every word on them is ours.
 */

type SheetKind = "league" | "record" | "chart" | "calendar" | "photo" | "rules" | "ticket";
type Sheet = { kind: SheetKind; x: number; y: number; w: number; h: number; turn: number; paper: number; pin: number };

const SHEETS: Sheet[] = [
  { kind: "league", x: -1.16, y: 2.5, w: 0.44, h: 0.54, turn: -0.04, paper: 0, pin: 0 },
  { kind: "record", x: -1.19, y: 1.83, w: 0.4, h: 0.25, turn: 0.07, paper: 3, pin: 1 },
  { kind: "chart", x: -1.15, y: 1.3, w: 0.44, h: 0.42, turn: -0.025, paper: 2, pin: 3 },
  { kind: "calendar", x: 1.18, y: 2.53, w: 0.42, h: 0.5, turn: 0.035, paper: 0, pin: 2 },
  { kind: "photo", x: 1.12, y: 1.88, w: 0.3, h: 0.35, turn: -0.09, paper: 0, pin: 4 },
  { kind: "rules", x: 1.19, y: 1.29, w: 0.44, h: 0.45, turn: 0.04, paper: 1, pin: 0 },
  { kind: "ticket", x: 0.78, y: 1.07, w: 0.24, h: 0.1, turn: 0.22, paper: 3, pin: 1 },
];

/** Write at a size in metres: canvas fonts misbehave below a pixel, so letter a thousand times larger and scale down. */
function write(ctx: Ctx, text: string, x: number, y: number, size: number, font: string, colour: string, align: CanvasTextAlign = "left", weight = "") {
  ctx.save();
  ctx.scale(0.001, 0.001);
  ctx.font = `${weight} ${Math.round(size * 1000)}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = colour;
  ctx.fillText(text, x * 1000, y * 1000);
  ctx.restore();
}

const corkTiles = new Map<string, CanvasPattern>();

/** A tile of cork: crumbs of lighter and darker bark pressed together, 0.5 m square. */
function corkPattern(ctx: Ctx, pal: RoomPalette): CanvasPattern {
  const key = pal.cork + pal.corkSpeck;
  const cached = corkTiles.get(key);
  if (cached) return cached;
  const size = 420;
  const [tile, t] = offscreen(size, size);
  t.fillStyle = pal.cork;
  t.fillRect(0, 0, size, size);
  for (let i = 0; i < 5200; i++) {
    const x = hash(i * 1.37) * size;
    const y = hash(i * 2.91 + 4) * size;
    const r = 0.6 + hash(i * 0.71) * 2.2;
    const tone = hash(i * 5.3);
    t.fillStyle = tone < 0.55 ? mixHex(pal.cork, pal.corkSpeck, 0.4 + tone) : mixHex(pal.cork, "#fff2d8", (tone - 0.55) * 0.7);
    t.globalAlpha = 0.5 + hash(i * 3.3) * 0.5;
    t.beginPath();
    t.ellipse(x, y, r, r * (0.5 + hash(i * 8.1) * 0.6), hash(i * 6.6) * 3, 0, Math.PI * 2);
    t.fill();
  }
  const pattern = ctx.createPattern(tile, "repeat")!;
  pattern.setTransform(new DOMMatrix().scale(0.5 / size));
  corkTiles.set(key, pattern);
  return pattern;
}

export function paintCorkBoard(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood) {
  const { x0, x1, y0, y1, z } = CORK;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  // Its shadow on the panelling, cast down and to the right by the room light.
  inPlane(ctx, camera, mood.dpr, vec(cx + 0.03, cy - 0.04, z + 0.02), () => {
    ctx.fillStyle = mood.dark ? "rgba(0,0,0,0.45)" : "rgba(30,12,0,0.32)";
    ctx.fillRect(x0 - cx - 0.02, y0 - cy - 0.02, x1 - x0 + 0.04, y1 - y0 + 0.04);
  });
  inPlane(ctx, camera, mood.dpr, vec(cx, cy, z), () => {
    ctx.fillStyle = corkPattern(ctx, pal);
    ctx.fillRect(x0 - cx, cy - y1, x1 - x0, y1 - y0);
  });
  paintFrame(ctx, camera, pal);
  for (const sheet of SHEETS) paintSheet(ctx, camera, pal, mood, sheet);
  paintPennant(ctx, camera, pal, mood);
}

function paintFrame(ctx: Ctx, camera: Camera, pal: RoomPalette) {
  const { x0, x1, y0, y1, z, frame: f } = CORK;
  const bars = [
    { quad: [vec(x0 - f, y1 + f, z), vec(x1 + f, y1 + f, z), vec(x1, y1, z), vec(x0, y1, z)], light: 0.25 },
    { quad: [vec(x0 - f, y0 - f, z), vec(x1 + f, y0 - f, z), vec(x1, y0, z), vec(x0, y0, z)], light: -0.15 },
    { quad: [vec(x0 - f, y0 - f, z), vec(x0, y0, z), vec(x0, y1, z), vec(x0 - f, y1 + f, z)], light: 0.1 },
    { quad: [vec(x1 + f, y0 - f, z), vec(x1, y0, z), vec(x1, y1, z), vec(x1 + f, y1 + f, z)], light: -0.05 },
  ];
  for (const bar of bars) fillPoly(ctx, camera, bar.quad, bar.light > 0 ? mixHex(pal.frame, "#ffffff", bar.light * 0.5) : mixHex(pal.frame, pal.frameShade, -bar.light * 2));
  // The inner lip, in shadow.
  ctx.strokeStyle = pal.frameShade;
  ctx.lineWidth = Math.max(1, camera.project(vec(0, y0, z)).scale * 0.008);
  fillPoly(ctx, camera, facing(x0, y0, x1, y1, z), "rgba(0,0,0,0)");
  ctx.stroke();
}

function paintSheet(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood, s: Sheet) {
  inPlane(ctx, camera, mood.dpr, vec(s.x, s.y, CORK.z - 0.002), () => {
    ctx.rotate(s.turn);
    // A soft shadow, then the paper.
    ctx.fillStyle = mood.dark ? "rgba(0,0,0,0.4)" : "rgba(50,25,5,0.28)";
    ctx.fillRect(-s.w / 2 + 0.012, -s.h / 2 + 0.016, s.w, s.h);
    ctx.fillStyle = s.kind === "photo" ? mixHex(pal.paper[0], "#ffffff", 0.4) : pal.paper[s.paper];
    ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
    // Paper curls a little at the bottom corners, catching less light.
    const curl = ctx.createLinearGradient(0, -s.h / 2, 0, s.h / 2);
    curl.addColorStop(0.7, "rgba(0,0,0,0)");
    curl.addColorStop(1, "rgba(60,30,10,0.12)");
    ctx.fillStyle = curl;
    ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
    SHEET_PAINTERS[s.kind](ctx, s, pal);
    paintPin(ctx, 0, -s.h / 2 + 0.03, pal.pins[s.pin]);
  });
}

function paintPin(ctx: Ctx, x: number, y: number, colour: string) {
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(x + 0.008, y + 0.01, 0.016, 0.014, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x - 0.005, y - 0.006, 0.001, x, y, 0.017);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.3, colour);
  g.addColorStop(1, mixHex(colour, "#000000", 0.45));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 0.016, 0, Math.PI * 2);
  ctx.fill();
}

const ruled = (ctx: Ctx, s: Sheet, from: number, step: number, colour: string) => {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 0.0025;
  for (let y = -s.h / 2 + from; y < s.h / 2 - 0.02; y += step) {
    ctx.beginPath();
    ctx.moveTo(-s.w / 2, y);
    ctx.lineTo(s.w / 2, y);
    ctx.stroke();
  }
};

/** Tally marks: gates of four with a slash through, then the leftovers. */
function tally(ctx: Ctx, x: number, y: number, count: number, ink: string) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.004;
  ctx.lineCap = "round";
  let at = x;
  for (let done = 0; done < count; done += 5) {
    const strokes = Math.min(4, count - done);
    for (let i = 0; i < strokes; i++) {
      ctx.beginPath();
      ctx.moveTo(at + i * 0.011, y - 0.016);
      ctx.lineTo(at + i * 0.011 + 0.002, y + 0.016);
      ctx.stroke();
    }
    if (count - done >= 5) {
      ctx.beginPath();
      ctx.moveTo(at - 0.006, y + 0.012);
      ctx.lineTo(at + 0.04, y - 0.012);
      ctx.stroke();
    }
    at += 0.058;
  }
}

const SHEET_PAINTERS: Record<SheetKind, (ctx: Ctx, s: Sheet, pal: RoomPalette) => void> = {
  league(ctx, s, pal) {
    ruled(ctx, s, 0.12, 0.062, "rgba(70,120,200,0.35)");
    ctx.strokeStyle = "rgba(210,60,60,0.45)";
    ctx.lineWidth = 0.003;
    ctx.beginPath();
    ctx.moveTo(-s.w / 2 + 0.06, -s.h / 2);
    ctx.lineTo(-s.w / 2 + 0.06, s.h / 2);
    ctx.stroke();
    write(ctx, "Friday League", 0, -s.h / 2 + 0.075, 0.042, FONT_STACKS.sign, pal.ink, "center");
    const rows: [string, number, string][] = [
      ["JEN", 9, "186"],
      ["MARCUS", 11, "203"],
      ["DAD", 7, "171"],
      ["ROSA", 10, "198"],
      ["TEDDY", 6, "164"],
    ];
    rows.forEach(([name, marks, total], i) => {
      const y = -s.h / 2 + 0.15 + i * 0.062;
      write(ctx, name, -s.w / 2 + 0.075, y, 0.026, FONT_STACKS.round, pal.ink, "left", "600");
      tally(ctx, -0.04, y, marks, pal.ink);
      write(ctx, total, s.w / 2 - 0.03, y, 0.028, FONT_STACKS.round, total === "203" ? "#c0392b" : pal.ink, "right", "600");
    });
    // The winner circled in red.
    ctx.strokeStyle = "rgba(192,57,43,0.85)";
    ctx.lineWidth = 0.004;
    ctx.beginPath();
    ctx.ellipse(s.w / 2 - 0.058, -s.h / 2 + 0.212, 0.045, 0.026, -0.1, 0, Math.PI * 2);
    ctx.stroke();
  },
  record(ctx, s, pal) {
    ctx.strokeStyle = "rgba(200,60,60,0.5)";
    ctx.lineWidth = 0.003;
    ctx.beginPath();
    ctx.moveTo(-s.w / 2, -s.h / 2 + 0.055);
    ctx.lineTo(s.w / 2, -s.h / 2 + 0.055);
    ctx.stroke();
    ruled(ctx, s, 0.1, 0.045, "rgba(70,120,200,0.3)");
    write(ctx, "HOUSE RECORD", 0, -s.h / 2 + 0.032, 0.026, FONT_STACKS.round, "#b03a2e", "center", "600");
    write(ctx, "200 in 6 darts!", 0, 0.012, 0.04, FONT_STACKS.sign, pal.ink, "center");
    write(ctx, "Marcus, 4/22/78", 0.02, 0.075, 0.022, FONT_STACKS.round, pal.ink, "center", "500");
  },
  chart(ctx, s, pal) {
    // Graph paper.
    ctx.strokeStyle = "rgba(60,150,120,0.28)";
    ctx.lineWidth = 0.0018;
    for (let x = -s.w / 2; x <= s.w / 2; x += 0.02) {
      ctx.beginPath();
      ctx.moveTo(x, -s.h / 2);
      ctx.lineTo(x, s.h / 2);
      ctx.stroke();
    }
    for (let y = -s.h / 2; y <= s.h / 2; y += 0.02) {
      ctx.beginPath();
      ctx.moveTo(-s.w / 2, y);
      ctx.lineTo(s.w / 2, y);
      ctx.stroke();
    }
    write(ctx, "Bullseyes!", 0, -s.h / 2 + 0.05, 0.04, FONT_STACKS.sign, pal.ink, "center");
    const bars: [string, number, string][] = [
      ["J", 0.12, "#d9592b"],
      ["M", 0.2, "#2f6fb5"],
      ["D", 0.08, "#5f7a2e"],
      ["R", 0.16, "#c0392b"],
      ["T", 0.06, "#e0a020"],
    ];
    const base = s.h / 2 - 0.06;
    bars.forEach(([who, h, colour], i) => {
      const x = -s.w / 2 + 0.07 + i * 0.07;
      ctx.fillStyle = colour;
      ctx.globalAlpha = 0.82;
      ctx.fillRect(x - 0.022, base - h, 0.044, h);
      ctx.globalAlpha = 1;
      write(ctx, who, x, base + 0.025, 0.026, FONT_STACKS.round, pal.ink, "center", "600");
    });
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 0.003;
    ctx.beginPath();
    ctx.moveTo(-s.w / 2 + 0.03, base);
    ctx.lineTo(s.w / 2 - 0.03, base);
    ctx.stroke();
  },
  calendar(ctx, s, pal) {
    ctx.fillStyle = "#c0392b";
    ctx.fillRect(-s.w / 2, -s.h / 2, s.w, 0.08);
    write(ctx, "JUNE  1978", 0, -s.h / 2 + 0.042, 0.03, FONT_STACKS.round, "#fff6e8", "center", "600");
    const cell = (s.w - 0.04) / 7;
    for (let d = 1; d <= 30; d++) {
      const col = (d + 3) % 7;
      const row = Math.floor((d + 3) / 7);
      const x = -s.w / 2 + 0.02 + cell * (col + 0.5);
      const y = -s.h / 2 + 0.12 + row * 0.068;
      write(ctx, String(d), x, y, 0.022, FONT_STACKS.round, col === 0 ? "#b03a2e" : pal.ink, "center", "500");
      if (d === 16) {
        ctx.strokeStyle = "rgba(192,57,43,0.9)";
        ctx.lineWidth = 0.004;
        ctx.beginPath();
        ctx.arc(x, y, 0.024, 0, Math.PI * 2);
        ctx.stroke();
        write(ctx, "finals!", x + 0.012, y + 0.04, 0.024, FONT_STACKS.sign, "#b03a2e", "center");
      }
    }
  },
  photo(ctx, s) {
    // A square snapshot with a thick white bottom: four kids and a trophy against a sunset.
    const pic = { x: -s.w / 2 + 0.02, y: -s.h / 2 + 0.02, w: s.w - 0.04, h: s.w - 0.04 };
    const sky = ctx.createLinearGradient(0, pic.y, 0, pic.y + pic.h);
    sky.addColorStop(0, "#f2a541");
    sky.addColorStop(0.6, "#e8673a");
    sky.addColorStop(1, "#7a3a5a");
    ctx.fillStyle = sky;
    ctx.fillRect(pic.x, pic.y, pic.w, pic.h);
    ctx.fillStyle = "#3a1e2a";
    for (let i = 0; i < 4; i++) {
      const x = pic.x + 0.04 + i * 0.062;
      const tall = 0.09 + (i % 2) * 0.02;
      ctx.beginPath();
      ctx.arc(x, pic.y + pic.h - tall - 0.018, 0.017, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 0.019, pic.y + pic.h - tall, 0.038, tall);
    }
    // The trophy held high.
    ctx.fillStyle = "#ffd56a";
    const tx = pic.x + pic.w * 0.55;
    const ty = pic.y + 0.07;
    ctx.beginPath();
    ctx.moveTo(tx - 0.025, ty);
    ctx.lineTo(tx + 0.025, ty);
    ctx.quadraticCurveTo(tx + 0.022, ty + 0.04, tx, ty + 0.045);
    ctx.quadraticCurveTo(tx - 0.022, ty + 0.04, tx - 0.025, ty);
    ctx.fill();
    ctx.fillRect(tx - 0.004, ty + 0.045, 0.008, 0.02);
    ctx.fillRect(tx - 0.015, ty + 0.062, 0.03, 0.008);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(pic.x, pic.y, pic.w, pic.h * 0.4);
    write(ctx, "champs '77", 0, s.h / 2 - 0.035, 0.034, FONT_STACKS.sign, "#27325e", "center");
  },
  rules(ctx, s, pal) {
    ruled(ctx, s, 0.11, 0.07, "rgba(70,120,200,0.3)");
    write(ctx, "House Rules", 0, -s.h / 2 + 0.055, 0.044, FONT_STACKS.sign, "#b03a2e", "center");
    const lines = ["1. Toes behind the tape", "2. Bounce-outs score zero", "3. Loser flips the record", "4. Mind the lamp!"];
    lines.forEach((line, i) => write(ctx, line, -s.w / 2 + 0.03, -s.h / 2 + 0.135 + i * 0.07, 0.026, FONT_STACKS.round, pal.ink, "left", "500"));
  },
  ticket(ctx, s) {
    ctx.strokeStyle = "rgba(120,60,20,0.6)";
    ctx.setLineDash([0.006, 0.006]);
    ctx.lineWidth = 0.002;
    ctx.beginPath();
    ctx.moveTo(s.w / 2 - 0.05, -s.h / 2);
    ctx.lineTo(s.w / 2 - 0.05, s.h / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    write(ctx, "ADMIT ONE", -0.025, 0, 0.026, FONT_STACKS.round, "#8a3a1a", "center", "600");
  },
};

/** A felt pennant pinned at the top: the family team's name. */
function paintPennant(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood) {
  inPlane(ctx, camera, mood.dpr, vec(-0.98, 2.84, CORK.z - 0.003), () => {
    ctx.rotate(-0.06);
    ctx.fillStyle = mood.dark ? "rgba(0,0,0,0.4)" : "rgba(50,25,5,0.25)";
    ctx.beginPath();
    ctx.moveTo(-0.22, -0.07 + 0.015);
    ctx.lineTo(0.3, 0.015);
    ctx.lineTo(-0.22, 0.07 + 0.015);
    ctx.fill();
    ctx.fillStyle = "#2e6b4a";
    ctx.beginPath();
    ctx.moveTo(-0.22, -0.07);
    ctx.lineTo(0.3, 0);
    ctx.lineTo(-0.22, 0.07);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f2e6c8";
    ctx.fillRect(-0.24, -0.075, 0.035, 0.15);
    write(ctx, "BASEMENT ACES", 0.02, 0.002, 0.026, FONT_STACKS.round, "#f6e9c8", "center", "600");
    paintPin(ctx, -0.222, 0, pal.pins[1]);
  });
}
