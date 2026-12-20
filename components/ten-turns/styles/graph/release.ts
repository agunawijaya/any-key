/*
 * The 1970s Graph Paper's last page: "Fig. 2, release", a section through the
 * pit plotted as an engineering drawing. The ladder is drawn down the wall
 * as it unrolls, the kid's pen sketch climbs it and cheers on the rim, the
 * sun comes up as a hatched circle with its rays ruled in, and the rabbit
 * sulks at the bottom. Leader lines label everything; the teletype signs off.
 */

import { restingRabbit, standingKid } from "../../scene/view";
import type { ReleaseMoment } from "../style";
import { MONO, type Sheet } from "./look";
import { ellipsePts, hatch, penFor, sketchKid, sketchRabbit, stroke } from "./plotter";

export function drawGraphRelease(ctx: CanvasRenderingContext2D, sheet: Sheet, w: number, h: number, m: ReleaseMoment) {
  const tick = Math.floor(m.time * 4);
  ctx.fillStyle = sheet.ground;
  ctx.fillRect(0, 0, w, h);
  const cell = h / 22;
  // The grid.
  for (let x = 0, k = 0; x < w; x += cell, k++) {
    ctx.strokeStyle = k % 5 === 0 ? sheet.major : sheet.minor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0, k = 0; y < h; y += cell, k++) {
    ctx.strokeStyle = k % 5 === 0 ? sheet.major : sheet.minor;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  const pen = penFor(sheet, sheet.ink, Math.max(1.6, cell * 0.08), tick, 0.4);
  const thin = { ...pen, width: pen.width * 0.55 };

  // The section: ground line either side, the pit's walls sloping in to its floor.
  const ground = h * 0.42;
  const floorY = h * 0.84;
  const left = { rim: w * 0.2, foot: w * 0.28 };
  const right = { rim: w * 0.8, foot: w * 0.72 };
  stroke(ctx, [{ x: w * 0.04, y: ground }, { x: left.rim, y: ground }, { x: left.foot, y: floorY }, { x: right.foot, y: floorY }, { x: right.rim, y: ground }, { x: w * 0.96, y: ground }], pen);
  // Earth hatched below the section.
  hatch(ctx, [{ x: w * 0.04, y: ground }, { x: left.rim, y: ground }, { x: left.foot, y: floorY }, { x: right.foot, y: floorY }, { x: right.rim, y: ground }, { x: w * 0.96, y: ground }, { x: w * 0.96, y: h * 0.95 }, { x: w * 0.04, y: h * 0.95 }], cell * 0.45, 0.8, thin);

  // The sun (or moon), rising behind the far rim.
  const sun = { x: w * 0.5, y: ground - h * 0.06 - m.rise * h * 0.16, r: h * 0.07 };
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, ground);
  ctx.clip();
  const disc = ellipsePts(sun.x, sun.y, sun.r, sun.r, 0, 40);
  if (!sheet.night) hatch(ctx, disc, cell * 0.35, -0.5, { ...thin, color: sheet.rabbit });
  stroke(ctx, disc, { ...pen, color: sheet.rabbit }, true);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + m.time * 0.05;
    stroke(ctx, [{ x: sun.x + Math.cos(a) * sun.r * 1.25, y: sun.y + Math.sin(a) * sun.r * 1.25 }, { x: sun.x + Math.cos(a) * sun.r * 1.7, y: sun.y + Math.sin(a) * sun.r * 1.7 }], { ...thin, color: sheet.rabbit });
  }
  ctx.restore();

  // The ladder down the near wall, drawn as far as it has unrolled.
  const top = { x: right.rim - w * 0.02, y: ground };
  const foot = { x: right.foot - w * 0.01, y: floorY };
  const end = { x: top.x + (foot.x - top.x) * m.ladder, y: top.y + (foot.y - top.y) * m.ladder };
  const across = { x: cell * 0.6, y: 0 };
  stroke(ctx, [top, end], pen);
  stroke(ctx, [{ x: top.x + across.x, y: top.y }, { x: end.x + across.x, y: end.y }], pen);
  for (let t = 0.06; t < m.ladder; t += 0.09) {
    const p = { x: top.x + (foot.x - top.x) * t, y: top.y + (foot.y - top.y) * t };
    stroke(ctx, [p, { x: p.x + across.x, y: p.y }], thin);
  }

  // The kid, climbing, then on the rim with both arms up.
  const s = h * 0.1;
  const standing = m.cheer > 0;
  const climbAt = { x: foot.x + (top.x - foot.x) * m.climb + across.x / 2, y: foot.y + (top.y - foot.y) * m.climb };
  const kidAt = standing ? { x: top.x + w * 0.05 * m.cheer + across.x, y: ground } : climbAt;
  ctx.save();
  ctx.translate(kidAt.x, kidAt.y - (standing ? Math.abs(Math.sin(m.time * 5)) * s * 0.08 : 0));
  sketchKid(ctx, sheet, { ...standingKid({ x: 0, y: 0 }), pose: standing ? "cheer" : "step", mood: standing ? "joy" : "brave", hat: m.hat, facing: 1 }, s, tick);
  ctx.restore();

  // The rabbit at the bottom, sulking.
  const rabbitAt = { x: w * 0.4, y: floorY };
  ctx.save();
  ctx.translate(rabbitAt.x, rabbitAt.y);
  sketchRabbit(ctx, sheet, { ...restingRabbit({ x: 0, y: 0 }, "plain"), facing: -1, menace: 0.6, hat: !m.hat }, s * 0.9, tick);
  ctx.restore();

  // Leader lines and labels.
  ctx.save();
  ctx.font = `${Math.round(cell * 0.62)}px ${MONO}`;
  ctx.fillStyle = sheet.note;
  ctx.textBaseline = "middle";
  const label = (from: { x: number; y: number }, to: { x: number; y: number }, text: string, align: CanvasTextAlign = "left") => {
    stroke(ctx, [from, to], { ...thin, color: sheet.note, wobble: 0 });
    ctx.textAlign = align;
    ctx.fillText(text, to.x + (align === "left" ? 6 : -6), to.y);
  };
  label({ x: kidAt.x - s * 0.3, y: kidAt.y - s * 1.9 }, { x: kidAt.x - w * 0.08, y: kidAt.y - s * 2.8 }, standing ? "SUBJECT, FREE" : "SUBJECT, CLIMBING", "right");
  label({ x: rabbitAt.x + s * 0.4, y: rabbitAt.y - s * 1.2 }, { x: rabbitAt.x + w * 0.08, y: rabbitAt.y - s * 2.6 }, "RABBIT (SULKING)");
  label({ x: (top.x + end.x) / 2 + across.x, y: (top.y + end.y) / 2 }, { x: (top.x + end.x) / 2 + w * 0.1, y: (top.y + end.y) / 2 + cell * 2 }, "ROPE LADDER");
  label({ x: left.rim, y: ground }, { x: left.rim - w * 0.06, y: ground - cell * 2 }, "RIM", "right");
  // The dimension line for the depth.
  const dimX = left.foot + w * 0.03;
  stroke(ctx, [{ x: dimX, y: ground }, { x: dimX, y: floorY }], { ...thin, color: sheet.note, wobble: 0 });
  for (const y of [ground, floorY]) stroke(ctx, [{ x: dimX - cell * 0.4, y }, { x: dimX + cell * 0.4, y }], { ...thin, color: sheet.note, wobble: 0 });
  ctx.textAlign = "left";
  ctx.fillText("DEPTH 3.3", dimX + cell * 0.5, (ground + floorY) / 2);
  // The caption and the teletype's sign-off.
  ctx.font = `700 ${Math.round(cell * 0.9)}px ${MONO}`;
  ctx.textAlign = "left";
  ctx.fillStyle = sheet.ink;
  ctx.fillText("FIG. 2   RELEASE", w * 0.05, h * 0.08);
  ctx.font = `${Math.round(cell * 0.62)}px ${MONO}`;
  ctx.fillStyle = sheet.note;
  ctx.fillText(m.cheer > 0 ? "TURN 10 OF 10 SURVIVED.  RELEASED." : "TURN 10 OF 10 SURVIVED.  LADDER LOWERED.", w * 0.05, h * 0.13);
  if (m.cheer > 0 && Math.floor(m.time * 2) % 2 === 0) ctx.fillRect(w * 0.05, h * 0.155, cell * 0.4, cell * 0.6);
  ctx.restore();
}
