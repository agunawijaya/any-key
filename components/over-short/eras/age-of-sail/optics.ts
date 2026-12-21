import { context, makeCanvas, type Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";

/*
 * How the gunners see the fall of shot: through a brass telescope, one
 * round field, dark at its rim, inside the polished tube's end. No scale in
 * the glass: a telescope of the day had none.
 */

let mask: HTMLCanvasElement | null = null;
let maskKey = "";

export function brassTelescope(ctx: Ctx, width: number, height: number, appearance: Appearance) {
  const key = `${Math.ceil(width)}x${Math.ceil(height)}/${appearance}`;
  if (!mask || maskKey !== key) {
    mask = makeCanvas(width, height);
    maskKey = key;
    paintMask(context(mask), width, height, appearance);
  }
  ctx.drawImage(mask, 0, 0, width, height);
}

function paintMask(m: Ctx, width: number, height: number, appearance: Appearance) {
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width * 0.46, height * 0.54);
  m.fillStyle = appearance === "day" ? "#0b0906" : "#040405";
  m.fillRect(0, 0, width, height);
  // The brass of the tube's end: a ring lit from the upper left.
  const ring = m.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  const lit = appearance === "day" ? 1 : 0.35;
  ring.addColorStop(0, `rgb(${236 * lit} ${196 * lit} ${118 * lit})`);
  ring.addColorStop(0.45, `rgb(${150 * lit} ${108 * lit} ${48 * lit})`);
  ring.addColorStop(1, `rgb(${70 * lit} ${48 * lit} ${22 * lit})`);
  m.strokeStyle = ring;
  m.lineWidth = radius * 0.07;
  m.beginPath();
  m.arc(cx, cy, radius * 1.035, 0, Math.PI * 2);
  m.stroke();
  m.globalCompositeOperation = "destination-out";
  const g = m.createRadialGradient(cx, cy, radius * 0.7, cx, cy, radius);
  g.addColorStop(0, "rgb(0 0 0 / 1)");
  g.addColorStop(0.8, "rgb(0 0 0 / 0.88)");
  g.addColorStop(1, "rgb(0 0 0 / 0)");
  m.fillStyle = g;
  m.beginPath();
  m.arc(cx, cy, radius, 0, Math.PI * 2);
  m.fill();
  m.globalCompositeOperation = "source-over";
  // A faint warm cast at the edge of the old glass.
  const tint = m.createRadialGradient(cx, cy, radius * 0.6, cx, cy, radius);
  tint.addColorStop(0, "rgb(255 220 160 / 0)");
  tint.addColorStop(1, `rgb(255 210 140 / ${appearance === "day" ? 0.12 : 0.05})`);
  m.fillStyle = tint;
  m.beginPath();
  m.arc(cx, cy, radius, 0, Math.PI * 2);
  m.fill();
}
