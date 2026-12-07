import type { CreatureId, ToolId } from "@/lib/mugwump-co/creature";
import type { Cell } from "@/lib/mugwump-co/grid";
import { loadWorldFonts, POND_FONTS } from "../../fonts";
import { artFor } from "../fieldGuide/art";
import { glow, rgba, scratchLayer, stamp, type Pt } from "../fieldGuide/ink";
import { layoutPage, type PageLayout } from "../fieldGuide/layout";
import { cardRect, drawNotes, tokenAt } from "../panel/notes";
import type { PanelTheme } from "../panel/theme";
import type { ProbeMark, Scene, World, WorldView } from "../world";
import { cellGround, cellPoint, cellQuad, cellUnder, pondCamera, project, scaleAt, squashAt, unproject, type PondCamera } from "./camera";
import { drawAtWaterline, drawPortrait } from "./creatures";
import { drawPondIcon } from "./icons";
import { GOLDEN, pondPalette, type PondPalette } from "./palette";
import { arrivesAt, FLIGHT, individualOf, LANTERN_SETTLE, PEBBLE_SETTLE, PLANT, STEPS_SETTLE, THERMOMETER_SETTLE, VANE_SETTLE, vaneWhile, WALK } from "../shared/motion";
import { drawLanternPlan, drawLiveLantern, drawOldLantern } from "./lantern";
import { drawFloat, drawLivePebble, drawOldPebble, drawStone, strokeGroundRing, type Box, type PondStage } from "./pebble";
import { drawLiveSteps, drawOldSteps } from "./steps";
import { drawCamp, drawLiveThermometer, drawOldThermometer } from "./thermometer";
import { drawLiveVane, drawOldVane } from "./vane";
import { paintAir, paintBank, paintGrid, paintLabels, paintProps } from "./props";
import { lay, paintShore, paintSky, type Brush } from "./sky";
import { paintWater, twinkle, type Water } from "./water";
import { drawHoverer, drawWanderers, type Flier } from "./wildlife";

/*
 * The Dusk Pond: the hunt on a wide pond at golden hour, seen from the near
 * bank, or by moonlight. Each frame copies the painted scene, sets the orb's
 * path glittering, lets a few dragonflies (fireflies at night) wander, then
 * draws what has settled (floats, quiet rings), the live effect, the
 * creatures that have surfaced, the cursor and the card of notes.
 */

const SETTLE: Partial<Record<ToolId, number>> = { pebble: PEBBLE_SETTLE, vane: VANE_SETTLE, lantern: LANTERN_SETTLE, thermometer: THERMOMETER_SETTLE, steps: STEPS_SETTLE };
/** When a find shows, after the tool that found it: once the pebble has landed, the post is in, the wade is done. */
const ARRIVAL: Partial<Record<ToolId, number>> = { pebble: FLIGHT + 0.15, vane: PLANT + 0.4, lantern: 0.3, thermometer: WALK + 0.2, steps: 0.2 };
const SKETCH_TIME = 4.2;

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** How far a creature sits in the water, in drawing units: the mugwump peeks out; the others wade with their legs under. */
const wadeOf = (creature: CreatureId) => (artFor(creature)?.peeks ? 0 : 14);
const easeOutBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

/** Each creature's colour on a safari's shared pond. */
function inkOf(pal: PondPalette, creature: CreatureId): string {
  const inks: Record<CreatureId, [string, string]> = {
    mugwump: [pal.rings[0], pal.rings[0]],
    hurkle: ["#1f7f86", "#6fe8e0"],
    snark: ["#9a6410", "#ffcf6e"],
    muffle: ["#b2471a", "#ffa45c"],
    rootle: ["#7a3f8c", "#d6a6ff"],
  };
  return inks[creature][pal.night ? 1 : 0];
}

type Backdrop = { key: string; canvas: HTMLCanvasElement; water: Water; card: HTMLCanvasElement | null; cardAt: Pt };

function createView(ctx: CanvasRenderingContext2D): WorldView {
  let layout: PageLayout = layoutPage(1, 1, 10);
  let cam: PondCamera = pondCamera(layout, 10, false);
  let pal: PondPalette = GOLDEN;
  let dpr = 1;
  let coordinates = true;
  let mapOnly = false;
  let fontsReady = false;
  let backdrop: Backdrop | null = null;
  const settled = { key: "", layer: null as CanvasRenderingContext2D | null, labels: null as CanvasRenderingContext2D | null, tags: [] as Box[] };
  void loadWorldFonts(POND_FONTS).then(() => (fontsReady = true));

  const stage = (): PondStage => ({ ctx, cam, pal, u: layout.unit, water: backdrop!.water, fonts: POND_FONTS });

  function ensureBackdrop(): Backdrop {
    const key = `${layout.width}x${layout.height}@${dpr}:${cam.size}:${coordinates}:${mapOnly}:${pal.night}:${fontsReady}`;
    if (backdrop?.key === key) return backdrop;
    const canvas = document.createElement("canvas");
    canvas.width = ctx.canvas.width;
    canvas.height = ctx.canvas.height;
    const bctx = canvas.getContext("2d")!;
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const b: Brush = { ctx: bctx, cam, pal, u: layout.unit, width: layout.width, height: layout.height, fonts: POND_FONTS };
    const stars = paintSky(b);
    const shore = paintShore(b);
    lay(bctx, shore);
    const water = paintWater(b, shore, stars);
    paintProps(b);
    paintGrid(b);
    paintBank(b);
    paintAir(b);
    paintLabels(b, coordinates);
    const card = mapOnly ? null : paintCard(canvas);
    const rect = cardRect(layout);
    backdrop = { key, canvas, water, card, cardAt: { x: rect.x - 40 * layout.unit, y: rect.y - 40 * layout.unit } };
    settled.key = "";
    return backdrop;
  }

  /** The frosted card for the notes: the scene behind it blurred, tinted, edged with light. */
  function paintCard(scene: HTMLCanvasElement): HTMLCanvasElement {
    const u = layout.unit;
    const r = cardRect(layout);
    const pad = 40 * u;
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil((r.w + pad * 2) * dpr);
    canvas.height = Math.ceil((r.h + pad * 2) * dpr);
    const c = canvas.getContext("2d")!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const radius = 26 * u;
    c.save();
    c.shadowColor = pal.night ? "rgba(0,0,10,0.55)" : "rgba(80,30,40,0.28)";
    c.shadowBlur = 30 * u;
    c.shadowOffsetY = 10 * u;
    c.fillStyle = pal.card;
    c.beginPath();
    c.roundRect(pad, pad, r.w, r.h, radius);
    c.fill();
    c.restore();
    c.save();
    c.beginPath();
    c.roundRect(pad, pad, r.w, r.h, radius);
    c.clip();
    c.filter = `blur(${Math.round(22 * u)}px)`;
    c.drawImage(scene, (r.x - pad) * dpr, (r.y - pad) * dpr, canvas.width, canvas.height, 0, 0, canvas.width / dpr, canvas.height / dpr);
    c.filter = "none";
    c.fillStyle = rgba(pal.card, pal.night ? 0.8 : 0.78);
    c.fillRect(pad, pad, r.w, r.h);
    const sheen = c.createLinearGradient(pad, pad, pad + r.w * 0.6, pad + r.h);
    sheen.addColorStop(0, rgba("#ffffff", pal.night ? 0.07 : 0.3));
    sheen.addColorStop(0.5, rgba("#ffffff", 0));
    c.fillStyle = sheen;
    c.fillRect(pad, pad, r.w, r.h);
    c.restore();
    c.strokeStyle = rgba(pal.cardEdge, pal.night ? 0.35 : 0.85);
    c.lineWidth = 1.5 * u;
    c.beginPath();
    c.roundRect(pad + 0.75 * u, pad + 0.75 * u, r.w - 1.5 * u, r.h - 1.5 * u, radius);
    c.stroke();
    return canvas;
  }

  const theme = (): PanelTheme => ({
    night: pal.night,
    fonts: POND_FONTS,
    paper: pal.card,
    text: pal.text,
    soft: pal.textSoft,
    accent: pal.accent,
    rule: rgba(pal.text, pal.night ? 0.22 : 0.16),
    halo: pal.night ? "#3f63c8" : null,
    rings: pal.rings,
    inkOf: (creature) => inkOf(pal, creature),
    icon: (c, tool, at, size, time) => drawPondIcon(c, pal, tool, at, size, time),
    portrait: (c, creature, at, scale, time, lit) => {
      if (lit <= 0) {
        drawPortrait(c, creature, pal, at, scale, dpr, 0);
        return;
      }
      // On the card a find sits in a little pool of the pond, lit from behind.
      glow(c, at.x, at.y - 46 * scale, 150 * scale, pal.night ? "#9fc4ff" : "#ffd27a", 0.6 * lit);
      const pool = c.createRadialGradient(at.x, at.y, 0, at.x, at.y, 150 * scale);
      pool.addColorStop(0, rgba(pal.night ? "#3a6aa8" : "#ffcf8a", 0.75));
      pool.addColorStop(0.55, rgba(pal.night ? "#16305e" : "#9d8fae", 0.6));
      pool.addColorStop(1, rgba(pal.night ? "#16305e" : "#9d8fae", 0));
      c.save();
      c.fillStyle = pool;
      c.beginPath();
      c.ellipse(at.x, at.y + 6 * scale, 150 * scale, 34 * scale, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
      const wave = Math.sin(time * 1.6) * 1.5 * scale;
      for (let k = 0; k < 3; k++) {
        const phase = (time * 0.35 + k / 3) % 1;
        c.save();
        c.strokeStyle = rgba(pal.crest, 0.7 * (1 - phase));
        c.lineWidth = 1.6 * layout.unit;
        c.beginPath();
        c.ellipse(at.x, at.y + 3 * scale, (70 + phase * 80) * scale, (12 + phase * 16) * scale, 0, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      drawAtWaterline(c, creature, pal, { x: at.x, y: at.y + wave * 0.2 }, scale, dpr, { squash: 0.3, sink: wadeOf(creature) * scale - wave, lit, mirror: 0.07 });
    },
    token: (c, at, size, spent) => {
      if (!spent) drawStone(c, pal, at, size / 22);
      else {
        c.save();
        c.strokeStyle = rgba(pal.textSoft, 0.55);
        c.lineWidth = 1.4 * layout.unit;
        c.beginPath();
        c.ellipse(at.x, at.y, size * 0.45, size * 0.33, -0.25, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    },
    settle: (tool) => SETTLE[tool] ?? PEBBLE_SETTLE,
    vaneWhile,
  });

  const kindOf = (scene: Scene, individual: number): CreatureId => scene.members?.[individual] ?? scene.creature;
  const ringColour = (scene: Scene) => (i: number) => (scene.members ? inkOf(pal, "mugwump") : pal.rings[i % pal.rings.length]);

  function paint(scene: Scene) {
    const b = ensureBackdrop();
    const u = layout.unit;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(b.canvas, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    twinkle(ctx, b.water, pal.glitter, pal.glitterCore, scene.now, scene.reduced);
    if (!scene.reduced) drawWanderers(ctx, pal, wanderSpots(), 19 * u, scene.now);

    ctx.save();
    clipToGround();
    paintSettled(scene);
    const latest = scene.probes[scene.probes.length - 1];
    if (latest) drawLive(latest, scene);
    scene.probes.slice(0, -1).forEach((p) => {
      if (p.tool === "pebble") drawFloat(stage(), p.at, p.number, scene.now, scene.reduced);
    });
    // Earlier readings' numbers go over whatever the latest one laid on the water.
    if (settled.labels) stamp(ctx, settled.labels);
    drawAssist(scene, latest);
    ctx.restore();
    if (scene.plan) drawLanternPlan(stage(), scene.plan, scene.now, scene.reduced);

    if (scene.sketch) findLight(scene);
    scene.reveal.forEach((cell, k) => drawReveal(scene, cell, k));
    scene.finds.forEach((find) => {
      const tool = scene.probes.find((p) => p.marks[find.individual]?.kind === "found")?.tool ?? scene.tool;
      const age = scene.now - find.time - (scene.reduced ? 0 : (ARRIVAL[tool] ?? 0.3));
      if (age > 0) drawFind(scene, find.at, age, find.individual);
    });
    if (!scene.dimmed) drawCursor(scene);
    if (scene.margin && b.card) {
      ctx.drawImage(b.card, b.cardAt.x, b.cardAt.y, b.card.width / dpr, b.card.height / dpr);
      drawNotes(ctx, layout, theme(), scene, scene.margin);
    }
    if (scene.dimmed) {
      ctx.fillStyle = pal.night ? "rgba(2,4,16,0.38)" : "rgba(50,20,36,0.22)";
      ctx.fillRect(0, 0, layout.width, layout.height);
    }
  }

  function drawLive(latest: ProbeMark, scene: Scene) {
    const live = { ...stage(), tags: [...settled.tags] };
    const hurkle = individualOf(scene, "hurkle");
    if (latest.tool === "pebble") drawLivePebble(live, latest, scene, pebbleFrom(scene, latest), ringColour(scene));
    if (latest.tool === "vane") drawLiveVane(live, latest, scene, scene.candidatesBefore[hurkle] ?? [], scene.candidates[hurkle] ?? [], inkOf(pal, "hurkle"));
    if (latest.tool === "lantern") drawLiveLantern(live, latest, scene);
    if (latest.tool === "thermometer") drawLiveThermometer(live, latest, scene);
    if (latest.tool === "steps") drawLiveSteps(live, latest, scene, inkOf(pal, "rootle"));
  }

  /** Effects stay on the hunting ground, with a little water to spare round it. */
  function clipToGround() {
    const spare = 0.35 * (10 / 10);
    const corners = [project(cam, -spare, -spare), project(cam, -spare, 10 + spare), project(cam, 10 + spare, 10 + spare), project(cam, 10 + spare, -spare)];
    ctx.beginPath();
    corners.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.clip();
  }

  /** Where the dragonflies of the pond wander when nothing calls them. */
  function wanderSpots(): Pt[] {
    const left = project(cam, -0.8, 7.5);
    const near = project(cam, 1.2, -0.6);
    const far = project(cam, 8.5, 10.6);
    return pal.night ? [left, near, far, project(cam, -1.1, 3), project(cam, 10.4, 6.5)] : [left, far];
  }

  function pebbleFrom(scene: Scene, latest: ProbeMark): Pt {
    if (scene.margin && !scene.members && !mapOnly) return tokenAt(layout, scene.margin.tries, latest.number - 1);
    return { x: cam.cx + cam.across * 2, y: layout.height + 20 * layout.unit };
  }

  /** Everything before the latest probe, drawn once per probe into a cached layer. */
  function paintSettled(scene: Scene) {
    const older = scene.probes.slice(0, -1);
    const key = `${ctx.canvas.width}x${ctx.canvas.height}:${pal.night}:${scene.size}:${scene.tool}:${scene.members?.join() ?? ""}:${older.length}:${backdrop?.key}`;
    if (settled.key !== key || !settled.layer) {
      const layer = scratchLayer("pond-settled", ctx);
      const labels = scratchLayer("pond-labels", ctx);
      const s = { ...stage(), ctx: layer, labels, tags: [] as Box[] };
      const camp = scene.tool === "thermometer" || !!scene.members?.includes("muffle");
      if (camp) drawCamp(s);
      older.forEach((probe, k) => {
        const quiet = scene.members ? older.slice(k + 1).some((p) => p.tool === probe.tool) : k < older.length - 1;
        if (probe.tool === "pebble") drawOldPebble(s, probe, quiet, scene, ringColour(scene));
        if (probe.tool === "vane") drawOldVane(s, probe, scene, inkOf(pal, "hurkle"));
        if (probe.tool === "lantern") drawOldLantern(s, probe, scene);
        if (probe.tool === "thermometer") drawOldThermometer(s, probe, scene);
        if (probe.tool === "steps") drawOldSteps(s, probe, scene, inkOf(pal, "rootle"));
      });
      settled.key = key;
      settled.layer = layer;
      settled.labels = labels;
      settled.tags = s.tags;
    }
    stamp(ctx, settled.layer);
  }

  /** The assist: dragonflies (fireflies at night) over every square a creature could still be in. */
  function drawAssist(scene: Scene, latest: ProbeMark | undefined) {
    if (!scene.assist || !latest) return;
    const u = layout.unit;
    const origin = cellPoint(cam, latest.at);
    const reach = 1.2 * Math.max(1, ...latest.marks.filter((m) => m.kind === "clue").map((m) => m.value as number));
    scene.candidates.forEach((cells, i) => {
      const kind = kindOf(scene, i);
      if (kind === "hurkle" && !scene.members) return;
      if (scene.finds.some((f) => f.individual === i) || cells.length === 0 || cells.length > 12) return;
      const mark = latest.marks[i];
      const d = mark?.kind === "clue" && latest.tool === "pebble" ? (mark.value as number) : 0;
      const delay = latest.tool === "pebble" ? FLIGHT + arrivesAt(reach, d) : (SETTLE[latest.tool] ?? 2) * 0.7;
      const colour = kind === "mugwump" ? ringColour(scene)(i) : inkOf(pal, kind);
      cells.forEach((cell: Cell, k) => {
        const home = cellPoint(cam, cell);
        const size = (pal.night ? 9 : 15) * u * (scaleAt(cam, cellGround(cam, cell).sy) / cam.across);
        const flier: Flier = { home, size, seed: 40 + i * 37 + k, colour, arrive: latest.time + delay, from: { x: (home.x + origin.x) / 2, y: (home.y + origin.y) / 2 - 40 * u } };
        drawHoverer(ctx, pal, flier, scene.reduced ? flier.arrive + 2 : scene.now, scene.reduced);
      });
    });
  }

  /** A found creature: it surfaces in a burst of rings, then floats, bobbing, with its reflection under it. */
  function drawFind(scene: Scene, at: Cell, age: number, individual: number) {
    const kind = kindOf(scene, individual);
    const art = artFor(kind);
    if (!art) return;
    const g = cellGround(cam, at);
    const px = scaleAt(cam, g.sy);
    const scale = px * 0.0068 * art.mapScale * Math.sqrt(10 / cam.size);
    const twins = scene.finds.filter((f) => f.at.x === at.x && f.at.y === at.y);
    const shift = twins.length > 1 ? (twins.findIndex((f) => f.individual === individual) - (twins.length - 1) / 2) * 50 * scale : 0;
    const base = project(cam, g.sx, g.sy);
    const rise = scene.reduced ? 1 : easeOutBack(clamp01(age / 0.7));
    const bob = scene.reduced ? 0 : Math.sin(scene.now * 1.6 + individual) * 2.2 * scale;
    const point = { x: base.x + shift, y: base.y };
    // The rings it pushes out as it comes up, and a slow one every few seconds after.
    if (!scene.reduced) {
      const cycle = age < 2.4 ? age : 2.4 + ((age - 2.4) % 3.2);
      const strength = age < 2.4 ? 1 : 0.45;
      for (let k = 0; k < 3; k++) {
        const t = cycle - k * 0.28;
        if (t <= 0 || t > 2.4) continue;
        const r = (0.12 + t * 0.32) * (10 / cam.size) * 0.9;
        ctx.save();
        strokeGroundRing(ctx, cam, g.sx + shift / px, g.sy, r, 2.2 * layout.unit, rgba(pal.crest, strength * 0.7 * (1 - t / 2.4)));
        ctx.restore();
      }
    }
    if (!scene.reduced && age < 2.6) burst(g, point, age, scale);
    drawAtWaterline(ctx, kind, pal, { x: point.x, y: point.y + bob * 0.3 }, scale, dpr, {
      sink: (1 - rise) * 90 * scale - bob + wadeOf(kind) * scale,
      flip: individual % 2 === 1,
      found: true,
      lit: scene.sketch?.individual === individual ? 1 : 0,
      squash: squashAt(cam, g.sy),
    });
  }

  /** The moment it comes up: rings of light thrown out across the water, and lit droplets. */
  function burst(g: { sx: number; sy: number }, at: Pt, age: number, scale: number) {
    const u = layout.unit;
    const gold = pal.night ? "#cfe2ff" : "#ffb53a";
    const hot = pal.night ? "#ffffff" : "#fff0b8";
    ctx.save();
    ctx.lineCap = "round";
    for (let k = 0; k < 4; k++) {
      const t = age - k * 0.2;
      if (t <= 0 || t > 2.2) continue;
      const r = (0.18 + t * 0.85) * (10 / cam.size);
      const strength = Math.pow(1 - t / 2.2, 1.3);
      if (pal.night) strokeGroundRing(ctx, cam, g.sx, g.sy, r, 16 * u, rgba(gold, 0.2 * strength));
      strokeGroundRing(ctx, cam, g.sx, g.sy, r, 6 * u, rgba(gold, 0.8 * strength));
      strokeGroundRing(ctx, cam, g.sx, g.sy, r, 2 * u, rgba(hot, strength));
    }
    ctx.restore();
    if (age < 0.4) glow(ctx, at.x, at.y - 20 * scale, 220 * scale, hot, 0.9 * (1 - age / 0.4));
    // Droplets thrown up and falling back, each catching the light.
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI / 2 + ((i / 15) - 0.5) * 2.2;
      const speed = (90 + (i * 37) % 70) * scale;
      const x = at.x + Math.cos(a) * speed * age;
      const y = at.y + Math.sin(a) * speed * age * 1.4 + 300 * scale * age * age;
      if (y > at.y || age > 1.2) continue;
      ctx.fillStyle = rgba(i % 2 ? hot : gold, 0.95 * (1 - age / 1.2));
      ctx.beginPath();
      ctx.arc(x, y, (2.2 + (i % 3)) * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** While a find is admired: a pool of light round it on the water, and the rest of the scene quietened. */
  function findLight(scene: Scene) {
    const sketch = scene.sketch!;
    const t = scene.now - sketch.time;
    const p = cellPoint(cam, sketch.at);
    const open = clamp01(t / 0.5);
    const breathe = scene.reduced ? 1 : 0.85 + 0.15 * Math.sin(t * 2.4);
    const reach = cam.across * 2.4;
    const hush = ctx.createRadialGradient(p.x, p.y - 20 * layout.unit, reach * 0.35, p.x, p.y, reach * 2.6);
    hush.addColorStop(0, "rgba(0,0,0,0)");
    hush.addColorStop(1, pal.night ? `rgba(2,4,18,${0.32 * open})` : `rgba(60,24,44,${0.15 * open})`);
    ctx.save();
    ctx.fillStyle = hush;
    ctx.fillRect(0, 0, layout.width, layout.height);
    ctx.globalCompositeOperation = "screen";
    glow(ctx, p.x, p.y - 16 * layout.unit, cam.across * 1.5, pal.night ? "#9fc4ff" : "#ffcf6e", 0.75 * open * breathe);
    ctx.restore();
  }

  function drawReveal(scene: Scene, cell: Cell, k: number) {
    const unfound = scene.members ? scene.members.filter((_, i) => !scene.finds.some((f) => f.individual === i)) : [];
    const kind = unfound[k] ?? scene.creature;
    const g = cellGround(cam, cell);
    const px = scaleAt(cam, g.sy);
    ctx.save();
    ctx.setLineDash([6 * layout.unit, 6 * layout.unit]);
    strokeGroundRing(ctx, cam, g.sx, g.sy, 0.42 * (10 / cam.size), 2.4 * layout.unit, pal.accent);
    ctx.restore();
    drawAtWaterline(ctx, kind, pal, project(cam, g.sx, g.sy), px * 0.0068 * (artFor(kind)?.mapScale ?? 1) * Math.sqrt(10 / cam.size), dpr, { squash: squashAt(cam, g.sy), alpha: 0.7 });
  }

  function drawCursor(scene: Scene) {
    const u = layout.unit;
    const box = (cell: Cell, colour: string, width: number, fill: number) => {
      const quad = cellQuad(cam, cell, 0.04 * (10 / cam.size));
      ctx.save();
      ctx.beginPath();
      quad.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.fillStyle = rgba(colour, fill);
      ctx.fill();
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.lineJoin = "round";
      if (pal.night) {
        ctx.shadowColor = rgba(colour, 0.9);
        ctx.shadowBlur = 8 * u;
      }
      ctx.stroke();
      ctx.restore();
    };
    const label = (cell: Cell, colour: string) => {
      const q = cellQuad(cam, cell);
      const p = { x: (q[1].x + q[2].x) / 2, y: q[1].y };
      ctx.save();
      ctx.font = `700 ${Math.round(17 * u)}px ${POND_FONTS.body}`;
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.strokeStyle = pal.night ? "rgba(4,8,24,0.85)" : "rgba(60,26,40,0.7)";
      ctx.lineWidth = 4 * u;
      const text = `(${cell.x}, ${cell.y})`;
      ctx.strokeText(text, p.x, p.y - 7 * u);
      ctx.fillStyle = colour;
      ctx.fillText(text, p.x, p.y - 7 * u);
      ctx.restore();
    };
    const light = pal.night ? "#dce8ff" : "#fff4e0";
    if (scene.hover && !(scene.cursor && scene.cursor.x === scene.hover.x && scene.cursor.y === scene.hover.y)) {
      box(scene.hover, light, 1.6 * u, 0.08);
      label(scene.hover, light);
    }
    if (scene.cursor) {
      const accent = pal.night ? "#ffcf6e" : "#fff0c8";
      box(scene.cursor, accent, 3 * u, 0.18);
      label(scene.cursor, accent);
    }
  }

  return {
    resize(width, height, ratio, size, coords, framing) {
      dpr = ratio;
      coordinates = coords;
      mapOnly = framing === "map";
      ctx.canvas.width = Math.round(width * dpr);
      ctx.canvas.height = Math.round(height * dpr);
      layout = layoutPage(width, height, size, mapOnly);
      cam = pondCamera(layout, size, mapOnly);
      backdrop = null;
    },
    setNight(night) {
      if (pal.night !== night) {
        pal = pondPalette(night);
        backdrop = null;
      }
    },
    cellAt: (x, y) => cellUnder(cam, x, y),
    reachFrom(cell, x, y) {
      const g = cellGround(cam, cell);
      const p = unproject(cam, x, y);
      return (Math.hypot(p.sx - g.sx, p.sy - g.sy) * cam.size) / 10;
    },
    centreOf(cell) {
      const p = cellPoint(cam, cell);
      return { x: p.x, y: p.y, side: scaleAt(cam, cellGround(cam, cell).sy) * (10 / cam.size) };
    },
    paint,
    settleTime: (tool) => SETTLE[tool] ?? PEBBLE_SETTLE,
    sketchTime: SKETCH_TIME,
  };
}

export const duskPondWorld: World = {
  id: "dusk-pond",
  name: "Dusk Pond",
  blurb: "A wide pond at golden hour, or by moonlight: ripples, lily pads and dragonflies.",
  place: "pond",
  ambience: "pond",
  create: createView,
};
