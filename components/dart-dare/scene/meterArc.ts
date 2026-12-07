import { PRO_ACCURACY_MARK, PRO_POWER_MARK, type MeterCalibration } from "@/lib/dart-dare/meter";
import { FONT_STACKS } from "../fonts";
import type { BoardSkin } from "../venues/venue";
import { withAlpha } from "./board";

/*
 * The meter is the arm's swing: an arc around the shoulder, the hand riding
 * on it. The scoring zones are painted on the arc in the board's own colours,
 * so a glance tells you what stopping there is worth. Arc units run from -1
 * (the left end) to 1 (the right end); 0 is the top, where a one-click aim is.
 */

export type ArcGeometry = { cx: number; cy: number; radius: number; span: number; thickness: number };

export function arcGeometry(width: number, height: number): ArcGeometry {
  return {
    cx: width / 2 + Math.min(height * 0.4, width * 0.24),
    cy: height * 1.16,
    radius: height * 0.46,
    span: (112 * Math.PI) / 180,
    thickness: Math.max(10, height * 0.026),
  };
}

/** The angle of a point on the arc, measured like canvas (0 is to the right, -π/2 is up). */
export const arcAngle = (g: ArcGeometry, u: number) => -Math.PI / 2 + (u * g.span) / 2;

export const arcPoint = (g: ArcGeometry, u: number, inset = 0) => {
  const a = arcAngle(g, u);
  return { x: g.cx + Math.cos(a) * (g.radius - inset), y: g.cy + Math.sin(a) * (g.radius - inset) };
};

export type MeterView = {
  calibration: MeterCalibration;
  /** Where the needle is, in arc units. */
  needle: number;
  /** Pro: the power already set, as a needle position, to leave a marker there. */
  powerStop: number | null;
  /** Which mark the Pro needle is heading for now. */
  proStage: "power" | "accuracy" | null;
  opacity: number;
  dark: boolean;
};

/** Ring zones around a mark, as [from, to, colour] in arc units, the miss left as the bare track. */
function zones(calibration: MeterCalibration, mark: number, skin: BoardSkin): [number, number, string][] {
  const out: [number, number, string][] = [];
  let inner = 0;
  for (let ring = 0; ring < 4; ring++) {
    const outer = Math.min(calibration.edges[ring], 2);
    if (outer > inner) {
      out.push([mark + inner, mark + outer, skin.rings[ring]]);
      out.push([mark - outer, mark - inner, skin.rings[ring]]);
      inner = outer;
    }
  }
  return out;
}

export function paintMeter(ctx: CanvasRenderingContext2D, g: ArcGeometry, view: MeterView, skin: BoardSkin) {
  if (view.opacity <= 0) return;
  ctx.save();
  ctx.globalAlpha = view.opacity;
  ctx.lineCap = "butt";

  const from = arcAngle(g, -1);
  const to = arcAngle(g, 1);
  // The track: a dark groove with a pale lip, readable on day and night scenes alike.
  ctx.strokeStyle = view.dark ? "rgba(8,6,16,0.72)" : "rgba(28,22,36,0.55)";
  ctx.lineWidth = g.thickness + 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.radius, from, to);
  ctx.stroke();
  ctx.lineCap = "butt";

  const marks = view.calibration.type === "one-click" ? [0] : [PRO_POWER_MARK, PRO_ACCURACY_MARK];
  marks.forEach((mark, i) => {
    const dim = view.proStage !== null && ((view.proStage === "power" && i === 1) || (view.proStage === "accuracy" && i === 0));
    for (const [a, b, colour] of zones(view.calibration, mark, skin)) {
      const lo = Math.max(-1, Math.min(a, b));
      const hi = Math.min(1, Math.max(a, b));
      if (hi <= lo) continue;
      ctx.strokeStyle = dim ? withAlpha(colour, 0.35) : colour;
      ctx.lineWidth = g.thickness;
      ctx.beginPath();
      ctx.arc(g.cx, g.cy, g.radius, arcAngle(g, lo), arcAngle(g, hi));
      ctx.stroke();
    }
    // The gold can be thinner than a pixel on the steady throw; give it a visible tick.
    const goldEdge = view.calibration.edges[0];
    const goldPx = goldEdge * (g.span / 2) * g.radius * 2;
    if (goldPx < 3) {
      ctx.strokeStyle = skin.rings[0];
      ctx.lineWidth = g.thickness + 6;
      const half = 1.6 / g.radius;
      ctx.beginPath();
      ctx.arc(g.cx, g.cy, g.radius, arcAngle(g, mark) - half, arcAngle(g, mark) + half);
      ctx.stroke();
    }
  });

  // Tick marks every tenth of the arc.
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  for (let i = -10; i <= 10; i++) {
    const a = arcAngle(g, i / 10);
    const r0 = g.radius + g.thickness / 2 + 3;
    const r1 = r0 + (i % 5 === 0 ? 8 : 4);
    ctx.beginPath();
    ctx.moveTo(g.cx + Math.cos(a) * r0, g.cy + Math.sin(a) * r0);
    ctx.lineTo(g.cx + Math.cos(a) * r1, g.cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  if (view.proStage) paintProLabels(ctx, g, view);
  if (view.powerStop !== null) paintStop(ctx, g, view.powerStop, "#ffffff");
  paintNeedle(ctx, g, view.needle);
  ctx.restore();
}

function paintStop(ctx: CanvasRenderingContext2D, g: ArcGeometry, u: number, colour: string) {
  const a = arcAngle(g, u);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(g.cx + Math.cos(a) * (g.radius - g.thickness), g.cy + Math.sin(a) * (g.radius - g.thickness));
  ctx.lineTo(g.cx + Math.cos(a) * (g.radius + g.thickness), g.cy + Math.sin(a) * (g.radius + g.thickness));
  ctx.stroke();
}

function paintNeedle(ctx: CanvasRenderingContext2D, g: ArcGeometry, u: number) {
  const p = arcPoint(g, u);
  const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, g.thickness * 1.6);
  glow.addColorStop(0, "rgba(255,255,255,0.95)");
  glow.addColorStop(0.35, "rgba(255,244,214,0.6)");
  glow.addColorStop(1, "rgba(255,244,214,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, g.thickness * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "rgba(20,14,30,0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, g.thickness * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function paintProLabels(ctx: CanvasRenderingContext2D, g: ArcGeometry, view: MeterView) {
  ctx.font = `600 ${Math.round(g.thickness * 0.95)}px ${FONT_STACKS.round}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = (u: number, text: string, active: boolean) => {
    const p = arcPoint(g, u, -g.thickness * 1.9);
    ctx.fillStyle = active ? "#ffffff" : "rgba(255,255,255,0.5)";
    ctx.strokeStyle = "rgba(10,8,20,0.7)";
    ctx.lineWidth = 3;
    ctx.strokeText(text, p.x, p.y);
    ctx.fillText(text, p.x, p.y);
  };
  label(PRO_POWER_MARK, "POWER", view.proStage === "power");
  label(PRO_ACCURACY_MARK, "AIM", view.proStage === "accuracy");
}
