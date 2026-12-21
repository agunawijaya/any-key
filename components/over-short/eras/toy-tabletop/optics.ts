import { context, makeCanvas, type Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";

/*
 * How the lookout sees the fall of shot: down a cardboard tube, the middle
 * of a roll of wrapping paper. One round field with a soft dark rim, the
 * tube's end a ring of brown card with its spiral seam, a strip of sticky
 * tape and a star drawn on in crayon.
 */

let mask: HTMLCanvasElement | null = null;
let maskKey = "";

export function cardboardTube(ctx: Ctx, width: number, height: number, appearance: Appearance) {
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
  const lit = appearance === "day" ? 1 : 0.4;
  const card = (k: number) => `rgb(${186 * lit * k} ${142 * lit * k} ${96 * lit * k})`;
  // The inside of the tube round the field: card in shadow.
  m.fillStyle = appearance === "day" ? "#2a1c12" : "#0c0810";
  m.fillRect(0, 0, width, height);
  // The cut end of the tube: a ring of card, lit from the upper left, with the seam winding round it.
  const ring = m.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  ring.addColorStop(0, card(1.2));
  ring.addColorStop(0.5, card(0.9));
  ring.addColorStop(1, card(0.55));
  m.strokeStyle = ring;
  m.lineWidth = radius * 0.09;
  m.beginPath();
  m.arc(cx, cy, radius * 1.045, 0, Math.PI * 2);
  m.stroke();
  m.strokeStyle = card(0.6);
  m.lineWidth = Math.max(1, radius * 0.008);
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2 + 0.2;
    m.beginPath();
    m.moveTo(cx + Math.cos(a) * radius * 1.002, cy + Math.sin(a) * radius * 1.002);
    m.lineTo(cx + Math.cos(a + 0.09) * radius * 1.088, cy + Math.sin(a + 0.09) * radius * 1.088);
    m.stroke();
  }
  // A strip of tape across the rim.
  m.save();
  m.translate(cx + Math.cos(-0.7) * radius * 1.05, cy + Math.sin(-0.7) * radius * 1.05);
  m.rotate(-0.7 + Math.PI / 2);
  m.fillStyle = `rgb(${250 * lit} ${240 * lit} ${200 * lit} / 0.75)`;
  m.fillRect(-radius * 0.11, -radius * 0.05, radius * 0.22, radius * 0.1);
  m.restore();
  m.globalCompositeOperation = "destination-out";
  const g = m.createRadialGradient(cx, cy, radius * 0.72, cx, cy, radius);
  g.addColorStop(0, "rgb(0 0 0 / 1)");
  g.addColorStop(0.82, "rgb(0 0 0 / 0.9)");
  g.addColorStop(1, "rgb(0 0 0 / 0)");
  m.fillStyle = g;
  m.beginPath();
  m.arc(cx, cy, radius, 0, Math.PI * 2);
  m.fill();
  m.globalCompositeOperation = "source-over";
}
