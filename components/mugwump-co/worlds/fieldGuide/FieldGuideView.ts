import { FIELD_FONTS } from "../../fonts";
import type { CreatureId } from "@/lib/mugwump-co/creature";
import type { Cell } from "@/lib/mugwump-co/grid";
import type { ProbeMark, Scene, World, WorldView } from "../world";
import { artFor } from "./art";
import { drawCreature } from "./creatures";
import { FieldPage } from "./FieldPage";
import { drawFindMoment, SKETCH_TIME } from "./findMoment";
import { arc, blob, glow, inkLine, rgba, scratchLayer, stamp, wash } from "./ink";
import { cellCentre, toPage, toScenery } from "./layout";
import { drawMargin, pouchPebble } from "./margin";
import { inPond } from "./marsh";
import { drawCandidateFlies, drawLivePebble, drawOldPebble, FLIGHT, PEBBLE_SETTLE } from "./pebble";
import { drawLanternPlan, drawLiveLantern, drawOldLantern, LANTERN_SETTLE } from "./lanternTool";
import { drawLiveSteps, drawOldSteps, STEPS_SETTLE } from "./stepsTool";
import { drawCampTent, drawLiveThermometer, drawOldThermometer, THERMOMETER_SETTLE, WALK } from "./thermometerTool";
import { drawLiveVane, drawOldVane, PLANT, VANE_SETTLE } from "./vane";

/*
 * The Naturalist's Field Guide world: the hunt drawn as a living page of an
 * explorer's sketchbook. Each frame copies the page backdrop, then a layer
 * of everything that has settled (old pebbles and rings, old vanes and the
 * faded ground, spent lanterns, frost, diamonds of footprints), cached until
 * the next use of a tool, then the live effect, the finds, the cursor, the
 * margin and, over it all, the journal when a find is being drawn. On a
 * safari several creatures share the map, so nothing is shaded or faded:
 * each tool's marks are drawn in its own creature's ink.
 */

const SETTLE: Record<string, number> = { pebble: PEBBLE_SETTLE, vane: VANE_SETTLE, lantern: LANTERN_SETTLE, thermometer: THERMOMETER_SETTLE, steps: STEPS_SETTLE };

/** When a find shows, after the tool that found it: once the pebble has landed, the vane is in, the walk is done. */
const ARRIVAL: Record<string, number> = { pebble: FLIGHT + 0.15, vane: PLANT + 0.4, lantern: 0.3, thermometer: WALK + 0.2, steps: 0.2 };

/** The kind of creature an individual is. */
export const kindOf = (scene: Scene, individual: number): CreatureId => scene.members?.[individual] ?? scene.creature;

/** The individual the vane speaks for: the hurkle. */
const hurkleOf = (scene: Scene) => (scene.members ? Math.max(0, scene.members.indexOf("hurkle")) : 0);

type Settled = { key: string; layer: CanvasRenderingContext2D | null };

function createView(ctx: CanvasRenderingContext2D): WorldView {
  const page = new FieldPage(ctx, FIELD_FONTS);
  let dpr = 1;
  const settled: Settled = { key: "", layer: null };

  function paint(scene: Scene) {
    page.begin();
    const latest = scene.probes[scene.probes.length - 1];
    paintSettled(scene);
    ctx.save();
    clipToMap();
    const from = scene.margin && !scene.members ? pouchPebble(page, scene.margin.tries, latest?.number ?? 1) : { x: page.layout.mapX + page.layout.mapSide * 1.2, y: page.layout.mapY + page.layout.mapSide * 0.3 };
    if (latest) drawLive(latest, scene, from);
    drawCandidateFlies(ctx, page, scene, latest, SETTLE[latest?.tool ?? ""] ?? 2);
    ctx.restore();
    if (scene.plan) drawLanternPlan(ctx, page, scene.plan, scene.now);
    scene.reveal.forEach((cell, k) => drawReveal(scene, cell, k));
    scene.finds.forEach((find) => {
      const tool = scene.probes.find((p) => p.marks[find.individual]?.kind === "found")?.tool ?? scene.tool;
      const age = scene.now - find.time - (scene.reduced ? 0 : (ARRIVAL[tool] ?? 0.3));
      if (age > 0) drawFind(scene, find.at, age, find.individual);
    });
    if (!scene.sketch && !scene.dimmed) drawCursor(scene);
    if (scene.margin) drawMargin(page, scene, scene.margin);
    if (scene.dimmed) page.dim(page.palette.night ? 0.35 : 0.22);
    drawFindMoment(page, scene);
  }

  function drawLive(latest: ProbeMark, scene: Scene, from: { x: number; y: number }) {
    const hurkle = hurkleOf(scene);
    if (latest.tool === "pebble") drawLivePebble(ctx, page, latest, scene, from);
    if (latest.tool === "vane") drawLiveVane(ctx, page, latest, scene, scene.candidatesBefore[hurkle] ?? [], scene.candidates[hurkle] ?? []);
    if (latest.tool === "lantern") drawLiveLantern(ctx, page, latest, scene);
    if (latest.tool === "thermometer") drawLiveThermometer(ctx, page, latest, scene);
    if (latest.tool === "steps") drawLiveSteps(ctx, page, latest, scene);
  }

  function clipToMap() {
    const { layout } = page;
    const pad = 9 * layout.unit;
    ctx.beginPath();
    ctx.rect(layout.mapX - pad, layout.mapY - pad, layout.mapSide + pad * 2, layout.mapSide + pad * 2);
    ctx.clip();
  }

  /** Everything before the latest probe, drawn once per probe into a cached layer. */
  function paintSettled(scene: Scene) {
    const older = scene.probes.slice(0, -1);
    const camp = scene.tool === "thermometer" || !!scene.members?.includes("muffle");
    const key = `${ctx.canvas.width}x${ctx.canvas.height}:${page.palette.night}:${scene.size}:${scene.tool}:${scene.members?.join() ?? ""}:${older.length}:${scene.reduced}`;
    if (settled.key !== key || !settled.layer) {
      const layer = scratchLayer("settled", ctx);
      layer.save();
      const { layout } = page;
      const pad = 9 * layout.unit;
      layer.beginPath();
      layer.rect(layout.mapX - pad, layout.mapY - pad, layout.mapSide + pad * 2, layout.mapSide + pad * 2);
      layer.clip();
      older.forEach((probe, k) => {
        const quiet = scene.members ? older.slice(k + 1).some((p) => p.tool === probe.tool) : k < older.length - 1;
        if (probe.tool === "pebble") drawOldPebble(layer, page, probe, quiet, scene);
        if (probe.tool === "vane") drawOldVane(layer, page, probe, hurkleOf(scene));
        if (probe.tool === "lantern") drawOldLantern(layer, page, probe, scene);
        if (probe.tool === "thermometer") drawOldThermometer(layer, page, probe, scene);
        if (probe.tool === "steps") drawOldSteps(layer, page, probe, scene);
      });
      layer.restore();
      if (camp) drawCampTent(layer, page);
      settled.key = key;
      settled.layer = layer;
    }
    if (older.length || camp) stamp(ctx, settled.layer);
  }

  /** A found creature, popping up where it was found. */
  function drawFind(scene: Scene, at: Cell, age: number, individual: number) {
    const art = artFor(kindOf(scene, individual));
    if (!art) return;
    const { layout, palette } = page;
    const scale = (layout.mapSide / 10) * 0.0062 * art.mapScale * Math.sqrt(10 / scene.size);
    const p = cellCentre(layout, at.x, at.y);
    const rise = scene.reduced ? 1 : easeOutBack(Math.min(1, Math.max(0, age) / 0.6));
    const wet = inPond(toScenery(layout, at.x + 0.5), toScenery(layout, at.y + 0.5));
    // Two found in one hole sit side by side.
    const twin = scene.finds.filter((f) => f.at.x === at.x && f.at.y === at.y);
    const shift = twin.length > 1 ? (twin.findIndex((f) => f.individual === individual) - (twin.length - 1) / 2) * 40 * scale : 0;
    if (!wet && art.burrow) drawBurrow(p.x + shift, p.y + 22 * scale, scale);
    const sink = (1 - rise) * 70 * scale;
    drawCreature(ctx, art.found ?? art.drawing, art.colours(palette), palette, {
      x: p.x + shift,
      y: p.y + (art.peeks ? 22 * scale : 18 * scale) + sink,
      scale,
      peeking: art.peeks || sink > 0,
      halo: palette.night ? 0.7 : 0.35,
      flip: individual % 2 === 1,
    });
    if (wet) inkLine(ctx, arc(p.x + shift, p.y + 24 * scale, 70 * scale, 12 * scale, Math.PI * 0.05, Math.PI * 0.95, 20), { color: palette.night ? palette.ink : palette.waterDeep, width: 1.6 * layout.unit, wobble: 0.4, seed: 980 + individual, taper: true });
  }

  function drawBurrow(x: number, y: number, scale: number) {
    const { palette, layout } = page;
    const hole = blob(x, y, 60 * scale, 16 * scale, 990, 0.12, 24);
    wash(ctx, blob(x, y + 4 * scale, 82 * scale, 24 * scale, 991, 0.2, 24), palette.meadowDry, { alpha: 0.9, bleed: 1.5 * layout.unit, seed: 992, coats: 2, rim: 0.4 });
    wash(ctx, hole, palette.night ? "#05081a" : "#3b2a1e", { alpha: 0.85, bleed: 1 * layout.unit, seed: 993, coats: 2, rim: 0.2 });
    inkLine(ctx, hole, { color: palette.ink, width: 1.4 * layout.unit, wobble: 0.4, seed: 994 });
  }

  /** After a lost hunt: where an unfound one was, faint, with a dashed ring round it. */
  function drawReveal(scene: Scene, cell: Cell, k: number) {
    const unfound = scene.members ? scene.members.filter((_, i) => !scene.finds.some((f) => f.individual === i)) : [];
    const art = artFor(unfound[k] ?? scene.creature);
    const { layout, palette } = page;
    const u = layout.unit;
    const p = cellCentre(layout, cell.x, cell.y);
    const r = Math.max(layout.cell * 0.6, 26 * u);
    for (let a = 0; a < 16; a += 2) {
      inkLine(ctx, arc(p.x, p.y, r, r, (a / 16) * Math.PI * 2, ((a + 1) / 16) * Math.PI * 2, 6), { color: palette.accent, width: 2.4 * u, wobble: 0.3, seed: 1100 + k * 16 + a, taper: true });
    }
    if (!art) return;
    const scale = (layout.mapSide / 10) * 0.0062 * art.mapScale * Math.sqrt(10 / scene.size);
    ctx.save();
    ctx.globalAlpha = 0.75;
    drawCreature(ctx, art.drawing, art.colours(palette), palette, { x: p.x, y: p.y + 20 * scale, scale, peeking: art.peeks });
    ctx.restore();
  }

  function drawCursor(scene: Scene) {
    const { layout, palette, fonts } = page;
    const u = layout.unit;
    const box = (cell: Cell, colour: string, width: number, seed: number) => {
      const a = toPage(layout, cell.x, cell.y + 1);
      const s = layout.cell;
      const inset = 3 * u;
      const corners = [
        { x: a.x + inset, y: a.y + inset },
        { x: a.x + s - inset, y: a.y + inset },
        { x: a.x + s - inset, y: a.y + s - inset },
        { x: a.x + inset, y: a.y + s - inset },
        { x: a.x + inset, y: a.y + inset },
      ];
      ctx.save();
      ctx.fillStyle = rgba(colour, palette.night ? 0.16 : 0.1);
      ctx.fillRect(a.x + inset, a.y + inset, s - inset * 2, s - inset * 2);
      ctx.restore();
      inkLine(ctx, corners, { color: colour, width, wobble: 0.6 * u, seed });
    };
    const label = (cell: Cell, colour: string) => {
      const p = toPage(layout, cell.x + 0.5, cell.y + 1);
      ctx.save();
      ctx.font = `${Math.round(26 * u)}px ${fonts.hand}`;
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.strokeStyle = rgba(palette.paper, 0.9);
      ctx.lineWidth = 6 * u;
      const y = Math.max(layout.mapY + 22 * u, p.y - 8 * u);
      ctx.strokeText(`(${cell.x}, ${cell.y})`, p.x, y);
      ctx.fillStyle = colour;
      ctx.fillText(`(${cell.x}, ${cell.y})`, p.x, y);
      ctx.restore();
    };
    if (scene.hover && !(scene.cursor && scene.cursor.x === scene.hover.x && scene.cursor.y === scene.hover.y)) {
      box(scene.hover, palette.inkSoft, 1.6 * u, 1201);
      label(scene.hover, palette.inkSoft);
    }
    if (scene.cursor) {
      if (palette.night) glow(ctx, cellCentre(layout, scene.cursor.x, scene.cursor.y).x, cellCentre(layout, scene.cursor.x, scene.cursor.y).y, layout.cell, palette.accent, 0.35);
      box(scene.cursor, palette.accent, 3 * u, 1202);
      label(scene.cursor, palette.accent);
    }
  }

  return {
    resize(width, height, ratio, size, coordinates, framing) {
      dpr = ratio;
      page.resize(width, height, dpr, size, coordinates, framing === "map");
      settled.key = "";
    },
    setNight(night) {
      page.setNight(night);
    },
    cellAt(x, y) {
      const { layout } = page;
      const gx = Math.floor((x - layout.mapX) / layout.cell);
      const gy = layout.size - 1 - Math.floor((y - layout.mapY) / layout.cell);
      if (gx < 0 || gy < 0 || gx >= layout.size || gy >= layout.size) return null;
      return { x: gx, y: gy };
    },
    centreOf(cell) {
      const p = cellCentre(page.layout, cell.x, cell.y);
      return { x: p.x, y: p.y, side: page.layout.cell };
    },
    paint,
    settleTime: (tool) => SETTLE[tool] ?? PEBBLE_SETTLE,
    sketchTime: SKETCH_TIME,
  };
}

const easeOutBack = (t: number) => {
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

export const fieldGuideWorld: World = {
  id: "field-guide",
  name: "Naturalist's Field Guide",
  blurb: "A marsh in an explorer's sketchbook: ink, watercolour and fireflies.",
  place: "marsh",
  ambience: "marsh",
  create: createView,
};
