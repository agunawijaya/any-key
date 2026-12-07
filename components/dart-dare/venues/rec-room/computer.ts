import { vec, type Camera } from "../../scene/camera";
import { facing, fillPoly, glow, inPlane, level, mixHex, sideways, type Ctx } from "../paint";
import { forEachCell, textWidth } from "./blockLetters";
import { DESK } from "./layout";
import type { RoomPalette } from "./palette";
import type { RoomMood } from "./room";

/*
 * The home computer in the corner: a beige keyboard console of our own
 * design, a cassette deck for its programs, and a green-screen monitor
 * showing the 1978 game's title. A bullseye makes the tube flicker and
 * print a cheer; a win, the final score.
 */

export type ScreenMood = RoomMood & { sinceBullseye: number | null; winAge: number | null };

const MONITOR = { x0: -2.74, x1: -2.16, y0: 0.76, y1: 1.27, front: 3.68, back: 4.08 };
const SCREEN = { w: 0.42, h: 0.315, x: -2.45, y: 1.03 };
const COLS = 48;
const ROWS = 36;
const CELL = SCREEN.w / COLS;

type Line = { text: string; row: number; scale: number; dim?: boolean };
type ScreenState = { lines: Line[]; cursor: boolean; flicker: number };

const centred = (text: string, scale: number) => Math.round((COLS - textWidth(text) * scale) / 2);

/** What the tube shows now: the title, a cheer after a bullseye, the score after a win. */
function screenState(mood: ScreenMood): ScreenState {
  const blink = mood.reducedMotion || Math.floor(mood.time * 2) % 2 === 0;
  if (mood.winAge !== null) {
    return {
      lines: [
        { text: "200!", row: 4, scale: 2 },
        { text: "WINNER", row: 24, scale: 1, dim: !blink },
      ],
      cursor: false,
      flicker: 0,
    };
  }
  const t = mood.sinceBullseye;
  if (t !== null && t < 4.5) {
    // A jolt first, as if the cheer shook the tube; then the cheer types itself out.
    const typed = mood.reducedMotion ? 8 : Math.max(0, Math.floor((t - 0.45) * 16));
    return {
      lines: [
        { text: "WOW!", row: 4, scale: 2 },
        { text: "BULLSEYE".slice(0, typed), row: 24, scale: 1 },
      ],
      cursor: typed < 8 && blink,
      flicker: mood.reducedMotion ? 0 : Math.max(0, 1 - t / 0.45),
    };
  }
  return {
    lines: [
      { text: "DART", row: 5, scale: 1 },
      { text: "DARE", row: 14, scale: 1 },
      { text: "1978", row: 23, scale: 1, dim: true },
    ],
    cursor: blink,
    flicker: 0,
  };
}

export function paintComputer(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: ScreenMood) {
  paintDesk(ctx, camera, pal, mood);
  paintCassetteDeck(ctx, camera, pal);
  paintMonitor(ctx, camera, pal, mood);
  paintKeyboardUnit(ctx, camera, pal);
}

function paintDesk(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood) {
  const { x0, x1, top, front, back } = DESK;
  fillPoly(ctx, camera, sideways(front, 0, back, top, x1), mixHex(pal.cabinet, "#000000", 0.25));
  fillPoly(ctx, camera, level(x0, front, x1, back, top), mixHex(pal.cabinetTop, "#ffffff", mood.dark ? 0 : 0.08));
  fillPoly(ctx, camera, facing(x0, 0, x1, top, front), pal.cabinet);
  fillPoly(ctx, camera, facing(x1 - 0.5, 0.42, x1 - 0.04, top - 0.05, front - 0.003), mixHex(pal.cabinet, pal.cabinetTop, 0.5));
  const knob = camera.project(vec(x1 - 0.27, 0.6, front - 0.01));
  ctx.fillStyle = "#c59a3e";
  ctx.beginPath();
  ctx.arc(knob.x, knob.y, Math.max(1.5, knob.scale * 0.014), 0, Math.PI * 2);
  ctx.fill();
}

function paintCassetteDeck(ctx: Ctx, camera: Camera, pal: RoomPalette) {
  const y = DESK.top;
  fillPoly(ctx, camera, sideways(3.42, y, 3.74, y + 0.07, -2.84), "#1a1a1c");
  fillPoly(ctx, camera, level(-3.04, 3.42, -2.84, 3.74, y + 0.07), "#2a2a2e");
  fillPoly(ctx, camera, facing(-3.04, y, -2.84, y + 0.07, 3.42), "#222226");
  fillPoly(ctx, camera, facing(-3.0, y + 0.015, -2.88, y + 0.055, 3.418), mixHex(pal.machineShade, "#000000", 0.4));
}

function paintKeyboardUnit(ctx: Ctx, camera: Camera, pal: RoomPalette) {
  const y = DESK.top;
  const [x0, x1, z0, z1] = [-2.8, -2.1, 3.26, 3.62];
  const frontH = 0.035;
  const backH = 0.11;
  // The wedge: front face, the right flank, the sloping keyboard deck.
  fillPoly(ctx, camera, facing(x0, y, x1, y + frontH, z0), pal.machineShade);
  fillPoly(ctx, camera, [vec(x1, y, z0), vec(x1, y, z1), vec(x1, y + backH, z1), vec(x1, y + frontH, z0)], mixHex(pal.machineShade, "#000000", 0.15));
  const deck = [vec(x0, y + frontH, z0), vec(x1, y + frontH, z0), vec(x1, y + backH, z1), vec(x0, y + backH, z1)];
  fillPoly(ctx, camera, deck, pal.machine);
  // A stripe of our own across the back of the deck.
  const along = (u: number, v: number) => vec(x0 + (x1 - x0) * u, y + frontH + (backH - frontH) * v, z0 + (z1 - z0) * v);
  fillPoly(ctx, camera, [along(0.04, 0.86), along(0.96, 0.86), along(0.96, 0.93), along(0.04, 0.93)], "#d9592b");
  fillPoly(ctx, camera, [along(0.04, 0.8), along(0.96, 0.8), along(0.96, 0.84), along(0.04, 0.84)], "#f2b33d");
  // Four rows of dark keys.
  ctx.fillStyle = "#2a2620";
  for (let row = 0; row < 4; row++) {
    const v0 = 0.12 + row * 0.16;
    const keys = 13 - (row === 3 ? 4 : 0);
    for (let k = 0; k < keys; k++) {
      const u0 = 0.06 + (row % 2) * 0.02 + k * 0.067 + (row === 3 ? 0.12 : 0);
      const wide = row === 3 && k === 4 ? 0.3 : 0.055;
      if (row === 3 && k > 4) continue;
      fillPoly(ctx, camera, [along(u0, v0), along(u0 + wide, v0), along(u0 + wide, v0 + 0.12), along(u0, v0 + 0.12)], "#2e2a24");
    }
  }
}

function paintMonitor(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: ScreenMood) {
  const { x0, x1, y0, y1, front, back } = MONITOR;
  const caseColour = mixHex(pal.machineShade, "#3a3a40", 0.55);
  fillPoly(ctx, camera, sideways(front, y0, back, y1 - 0.04, x1), mixHex(caseColour, "#000000", 0.3));
  fillPoly(ctx, camera, level(x0, front, x1, back - 0.06, y1), mixHex(caseColour, "#ffffff", 0.12));
  fillPoly(ctx, camera, facing(x0, y0, x1, y1, front), caseColour);
  // Vents along the top of the side.
  ctx.strokeStyle = "rgba(0,0,0,0.4)";
  ctx.lineWidth = 1;
  for (let z = front + 0.06; z < back - 0.04; z += 0.03) {
    const a = camera.project(vec(x1, y1 - 0.08, z));
    const b = camera.project(vec(x1, y1 - 0.14, z));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  inPlane(ctx, camera, mood.dpr, vec(SCREEN.x, SCREEN.y, front - 0.004), () => paintTube(ctx, mood));
  // The power lamp.
  const lamp = camera.project(vec(x1 - 0.05, y0 + 0.04, front - 0.005));
  ctx.fillStyle = "#ff5a3a";
  ctx.beginPath();
  ctx.arc(lamp.x, lamp.y, Math.max(1.2, lamp.scale * 0.007), 0, Math.PI * 2);
  ctx.fill();
  const c = camera.project(vec(SCREEN.x, SCREEN.y, front));
  // The tube lights its corner: the desk, the wall, the keyboard.
  glow(ctx, c.x, c.y, (mood.dark ? 1.0 : 0.45) * c.scale, "80,255,120", mood.dark ? 0.34 : 0.08);
}

/** The tube itself, in the monitor's plane: bezel, phosphor, scanlines, curved glass. */
function paintTube(ctx: Ctx, mood: ScreenMood) {
  const { w, h } = SCREEN;
  const state = screenState(mood);
  // The rounded bezel, darker towards the glass.
  ctx.fillStyle = "#16181a";
  roundRect(ctx, -w / 2 - 0.02, -h / 2 - 0.02, w + 0.04, h + 0.04, 0.035);
  ctx.fill();
  const tube = ctx.createRadialGradient(0, 0, 0.02, 0, 0, w * 0.7);
  tube.addColorStop(0, mood.dark ? "#0c2412" : "#12301a");
  tube.addColorStop(1, "#030a05");
  ctx.fillStyle = tube;
  roundRect(ctx, -w / 2, -h / 2, w, h, 0.03);
  ctx.fill();
  ctx.save();
  roundRect(ctx, -w / 2, -h / 2, w, h, 0.03);
  ctx.clip();
  const jitter = state.flicker > 0 ? Math.sin(mood.time * 91) * 0.006 * state.flicker : 0;
  const brightness = 1 - state.flicker * 0.5 * (0.5 + 0.5 * Math.sin(mood.time * 63));
  const origin = { x: -w / 2 + jitter, y: -h / 2 };
  const cells = (dim: boolean) => {
    ctx.beginPath();
    for (const line of state.lines)
      if (!!line.dim === dim)
        forEachCell(line.text, centred(line.text, line.scale), line.row, line.scale, (col, row) => ctx.rect(origin.x + col * CELL, origin.y + row * CELL, CELL * 0.86, CELL * 0.86));
  };
  ctx.globalCompositeOperation = "lighter";
  for (const dim of [false, true]) {
    cells(dim);
    ctx.globalAlpha = brightness * (dim ? 0.55 : 1);
    ctx.fillStyle = "#58ff7a";
    ctx.fill();
    // Phosphor bloom around every lit cell.
    ctx.globalAlpha = brightness * (dim ? 0.12 : 0.22);
    ctx.lineWidth = CELL * 0.9;
    ctx.strokeStyle = "#2aff60";
    ctx.stroke();
  }
  if (state.cursor) {
    ctx.globalAlpha = brightness;
    ctx.fillStyle = "#58ff7a";
    ctx.fillRect(origin.x + 2 * CELL, origin.y + 32 * CELL, CELL * 5, CELL * 1.6);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  // Scanlines, and a rolling bar while the tube is shaken.
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  for (let r = 0; r < ROWS; r++) ctx.fillRect(-w / 2, -h / 2 + r * CELL + CELL * 0.82, w, CELL * 0.18);
  if (state.flicker > 0) {
    const y = -h / 2 + ((mood.time * 1.7) % 1) * h;
    ctx.fillStyle = `rgba(160,255,180,${0.18 * state.flicker})`;
    ctx.fillRect(-w / 2, y, w, h * 0.18);
  }
  // Curved glass: dark corners, a soft reflection of the room at the top left.
  const corners = ctx.createRadialGradient(0, 0, w * 0.3, 0, 0, w * 0.72);
  corners.addColorStop(0, "rgba(0,0,0,0)");
  corners.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = corners;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  const reflection = ctx.createLinearGradient(-w / 2, -h / 2, -w / 4, 0);
  reflection.addColorStop(0, mood.dark ? "rgba(255,230,200,0.08)" : "rgba(255,250,235,0.2)");
  reflection.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = reflection;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
