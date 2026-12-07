import { vec, type Camera } from "../../scene/camera";
import { glow, inPlane, type Ctx } from "../paint";
import { CONSOLE } from "./layout";
import type { RoomMood } from "./room";

/*
 * A lava lamp at the end of the console: copper base and cap, a tapered
 * glass, and blobs of wax that rise, stretch and sink on slow clocks of
 * their own. By night it is one of the room's three lights. After a win it
 * gets excited too, and the wax hurries.
 */

export const LAVA_LAMP = vec(1.32, CONSOLE.top, 4.12);

const BASE = 0.16;
const GLASS = 0.38;
/** The glass's half-width up its height, from the base (0) to the cap (1). */
const profile = (t: number) => 0.042 + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.25)) - 0.022 * t;

type Blob = { rise: number; phase: number; size: number; drift: number };

const BLOBS: Blob[] = [
  { rise: 0.045, phase: 0.2, size: 0.028, drift: 0.4 },
  { rise: 0.031, phase: 2.1, size: 0.022, drift: 1.3 },
  { rise: 0.038, phase: 4.0, size: 0.032, drift: 2.2 },
  { rise: 0.026, phase: 5.3, size: 0.018, drift: 0.9 },
];

export type LavaMood = RoomMood & { winAge: number | null };

/** The lamp's own clock: after a win, the wax runs at three times the pace. */
const lavaClock = (mood: LavaMood) => (mood.reducedMotion ? 0 : mood.time + (mood.winAge !== null ? mood.winAge * 2.2 : 0));

function glassPath(ctx: Ctx) {
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    ctx.lineTo(profile(t), -BASE - t * GLASS);
  }
  for (let i = 20; i >= 0; i--) {
    const t = i / 20;
    ctx.lineTo(-profile(t), -BASE - t * GLASS);
  }
  ctx.closePath();
}

export function paintLavaLamp(ctx: Ctx, camera: Camera, mood: LavaMood) {
  const clock = lavaClock(mood);
  inPlane(ctx, camera, mood.dpr, LAVA_LAMP, () => {
    // Base: a copper cone with a seam of light down one side.
    const copper = ctx.createLinearGradient(-0.07, 0, 0.07, 0);
    copper.addColorStop(0, mood.dark ? "#3a2210" : "#7a4a1e");
    copper.addColorStop(0.35, mood.dark ? "#8a5a2a" : "#e8a85a");
    copper.addColorStop(0.6, mood.dark ? "#5a3818" : "#b8763a");
    copper.addColorStop(1, mood.dark ? "#2a160a" : "#5a3214");
    ctx.fillStyle = copper;
    ctx.beginPath();
    ctx.moveTo(-0.07, 0);
    ctx.lineTo(0.07, 0);
    ctx.lineTo(profile(0) + 0.004, -BASE);
    ctx.lineTo(-profile(0) - 0.004, -BASE);
    ctx.closePath();
    ctx.fill();
    // The glass and what floats in it.
    ctx.save();
    glassPath(ctx);
    ctx.clip();
    const liquid = ctx.createLinearGradient(0, -BASE, 0, -BASE - GLASS);
    liquid.addColorStop(0, mood.dark ? "#ff8a2a" : "#f7a24a");
    liquid.addColorStop(1, mood.dark ? "#b8341c" : "#e8743a");
    ctx.fillStyle = liquid;
    ctx.fillRect(-0.1, -BASE - GLASS - 0.01, 0.2, GLASS + 0.02);
    paintWax(ctx, clock, mood.dark);
    // Rounded glass: dark at the edges, a bright stripe of reflection.
    const round = ctx.createLinearGradient(-0.08, 0, 0.08, 0);
    round.addColorStop(0, "rgba(60,10,0,0.45)");
    round.addColorStop(0.3, "rgba(255,255,255,0)");
    round.addColorStop(0.38, "rgba(255,255,240,0.45)");
    round.addColorStop(0.46, "rgba(255,255,255,0)");
    round.addColorStop(1, "rgba(60,10,0,0.5)");
    ctx.fillStyle = round;
    ctx.fillRect(-0.1, -BASE - GLASS - 0.01, 0.2, GLASS + 0.02);
    ctx.restore();
    // The cap.
    const top = -BASE - GLASS;
    ctx.fillStyle = copper;
    ctx.beginPath();
    ctx.moveTo(-profile(1) - 0.003, top + 0.002);
    ctx.lineTo(profile(1) + 0.003, top + 0.002);
    ctx.lineTo(0.012, top - 0.05);
    ctx.lineTo(-0.012, top - 0.05);
    ctx.closePath();
    ctx.fill();
  });
  if (mood.dark) {
    const p = camera.project(vec(LAVA_LAMP.x, LAVA_LAMP.y + BASE + GLASS * 0.5, LAVA_LAMP.z));
    glow(ctx, p.x, p.y, 0.55 * p.scale, "255,120,40", 0.34);
    glow(ctx, p.x, p.y, 0.18 * p.scale, "255,170,80", 0.4);
  }
}

/** Each blob climbs and sinks on its own slow sine; moving fast it stretches, and a pool always lies at the bottom. */
function paintWax(ctx: Ctx, clock: number, dark: boolean) {
  ctx.fillStyle = dark ? "#ffd04a" : "#d8361e";
  ctx.beginPath();
  ctx.ellipse(0, -BASE + 0.004, 0.06, 0.026, 0, 0, Math.PI * 2);
  ctx.ellipse(0, -BASE - GLASS + 0.004, 0.03, 0.012, 0, 0, Math.PI * 2);
  for (const b of BLOBS) {
    const wave = Math.sin(clock * b.rise * 2 * Math.PI + b.phase);
    const speed = Math.cos(clock * b.rise * 2 * Math.PI + b.phase);
    const t = 0.5 + wave * 0.42;
    const y = -BASE - t * GLASS;
    const x = Math.sin(clock * 0.07 + b.drift) * profile(t) * 0.35;
    const stretch = 1 + Math.abs(speed) * 0.45;
    const r = Math.min(b.size, profile(t) * 0.85);
    ctx.moveTo(x + r / stretch, y);
    ctx.ellipse(x, y, r / stretch, r * stretch, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  if (dark) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "rgba(255,200,90,0.25)";
    ctx.fill();
    ctx.restore();
  }
}
