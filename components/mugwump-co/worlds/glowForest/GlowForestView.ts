import type { CreatureId, ToolId } from "@/lib/mugwump-co/creature";
import type { LanternAnswer } from "@/lib/mugwump-co/creatures/snark";
import type { Cell } from "@/lib/mugwump-co/grid";
import { FOREST_FONTS, loadWorldFonts } from "../../fonts";
import { artFor } from "../fieldGuide/art";
import { glow, rgba, scratchLayer, stamp, type Pt } from "../fieldGuide/ink";
import { layoutPage, type PageLayout } from "../fieldGuide/layout";
import { cardRect, drawNotes } from "../panel/notes";
import type { PanelTheme } from "../panel/theme";
import type { ProbeMark, Scene, World, WorldView } from "../world";
import { drawOnFloor } from "./creatures";
import { paintFloor, type Mushroom } from "./floor";
import { drawForestIcon } from "./icons";
import { drawFirefly, drawMist, drawMushroomLight, drawSearchedMoss, drawWanderers, mistTexture } from "./lights";
import { DAWN, forestPalette, type ForestPalette } from "./palette";
import { FLIGHT, individualOf, LANTERN_SETTLE, PEBBLE_SETTLE, PLANT, STEPS_SETTLE, THERMOMETER_SETTLE, VANE_SETTLE, vaneWhile, WALK } from "../shared/motion";
import { drawForestCamp, drawLiveFungus, drawOldFungus } from "./fungus";
import { drawLivePod, drawOldPod } from "./pod";
import { drawLivePulse, drawOldPulse } from "./pulse";
import { drawLiveRoots, drawOldRoots } from "./roots";
import type { ForestStage } from "./shade";
import { cellCentre, cellUnderFloor, drawRestingSwarm, drawSwarm, drawSwarmLight, drawSwarmPlan, lanternMark, lightAmount, squaresOnRing } from "./swarm";
import { tokenAt } from "../panel/notes";
import { drawGlowWave, drawKindling, waveBoost, waveRadius, WAVE_TIME } from "./wave";

/*
 * The Glow Forest: the hunt on a forest floor seen from above, at a misty
 * dawn or deep in a glowing night. Each frame copies the painted floor, lets
 * the mist drift, lights the moss where the player has searched and the
 * mushrooms as they breathe, then draws the tools' light, the creatures,
 * the wave of glow from a find, the cursor and the card of notes.
 */

const SETTLE: Partial<Record<ToolId, number>> = { pebble: PEBBLE_SETTLE, vane: VANE_SETTLE, lantern: LANTERN_SETTLE, thermometer: THERMOMETER_SETTLE, steps: STEPS_SETTLE };
/** When a find shows, after the tool that found it: once the seed has landed, the pod has dropped, the walk is done. */
const ARRIVAL: Partial<Record<ToolId, number>> = { pebble: FLIGHT + 0.15, vane: PLANT + 0.4, lantern: 0.3, thermometer: WALK + 0.2, steps: 0.2 };
const SKETCH_TIME = 4.2;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

function inkOf(pal: ForestPalette, creature: CreatureId): string {
  const inks: Record<CreatureId, [string, string]> = {
    mugwump: [pal.rings[0], pal.rings[0]],
    hurkle: ["#167a64", "#5dffc8"],
    snark: ["#8a5c12", "#ffd34a"],
    muffle: ["#b2471a", "#ff9a5c"],
    rootle: ["#6a3f9c", "#c98bff"],
  };
  return inks[creature][pal.night ? 1 : 0];
}

type Backdrop = { key: string; canvas: HTMLCanvasElement; mushrooms: Mushroom[]; mist: HTMLCanvasElement; card: HTMLCanvasElement | null; cardAt: Pt };

function createView(ctx: CanvasRenderingContext2D): WorldView {
  let layout: PageLayout = layoutPage(1, 1, 10);
  let pal: ForestPalette = DAWN;
  let dpr = 1;
  let coordinates = true;
  let mapOnly = false;
  let fontsReady = false;
  let backdrop: Backdrop | null = null;
  const settled = { key: "", layer: null as CanvasRenderingContext2D | null, marks: null as CanvasRenderingContext2D | null, labels: null as CanvasRenderingContext2D | null, tags: [] as { x: number; y: number; w: number; h: number }[] };
  void loadWorldFonts(FOREST_FONTS).then(() => (fontsReady = true));

  const swarmStage = (): ForestStage => ({ ctx, layout, pal, u: layout.unit, dpr, font: FOREST_FONTS.body });

  function ensureBackdrop(): Backdrop {
    const key = `${layout.width}x${layout.height}@${dpr}:${layout.size}:${coordinates}:${mapOnly}:${pal.night}:${fontsReady}`;
    if (backdrop?.key === key) return backdrop;
    const canvas = document.createElement("canvas");
    canvas.width = ctx.canvas.width;
    canvas.height = ctx.canvas.height;
    const bctx = canvas.getContext("2d")!;
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mushrooms = paintFloor({ ctx: bctx, layout, pal, u: layout.unit, width: layout.width, height: layout.height, fonts: FOREST_FONTS }, coordinates, mapOnly);
    const rect = cardRect(layout);
    backdrop = { key, canvas, mushrooms, mist: mistTexture(layout, pal), card: mapOnly ? null : paintCard(canvas), cardAt: { x: rect.x - 40 * layout.unit, y: rect.y - 40 * layout.unit } };
    settled.key = "";
    return backdrop;
  }

  /** The card for the notes: misty glass by day, dark glass with a neon edge by night. */
  function paintCard(floor: HTMLCanvasElement): HTMLCanvasElement {
    const u = layout.unit;
    const r = cardRect(layout);
    const pad = 40 * u;
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil((r.w + pad * 2) * dpr);
    canvas.height = Math.ceil((r.h + pad * 2) * dpr);
    const c = canvas.getContext("2d")!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const radius = 24 * u;
    c.save();
    c.shadowColor = pal.night ? "rgba(0,0,0,0.7)" : "rgba(30,60,40,0.25)";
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
    c.drawImage(floor, (r.x - pad) * dpr, (r.y - pad) * dpr, canvas.width, canvas.height, 0, 0, canvas.width / dpr, canvas.height / dpr);
    c.filter = "none";
    c.fillStyle = rgba(pal.card, pal.night ? 0.8 : 0.8);
    c.fillRect(pad, pad, r.w, r.h);
    const sheen = c.createLinearGradient(pad, pad, pad + r.w, pad + r.h * 0.7);
    sheen.addColorStop(0, rgba(pal.night ? pal.accent : "#ffffff", pal.night ? 0.06 : 0.35));
    sheen.addColorStop(0.6, rgba("#ffffff", 0));
    c.fillStyle = sheen;
    c.fillRect(pad, pad, r.w, r.h);
    c.restore();
    c.save();
    if (pal.night) {
      c.shadowColor = rgba(pal.cardEdge, 0.8);
      c.shadowBlur = 12 * u;
    }
    c.strokeStyle = rgba(pal.cardEdge, pal.night ? 0.55 : 0.9);
    c.lineWidth = 1.5 * u;
    c.beginPath();
    c.roundRect(pad + 0.75 * u, pad + 0.75 * u, r.w - 1.5 * u, r.h - 1.5 * u, radius);
    c.stroke();
    c.restore();
    return canvas;
  }

  const theme = (): PanelTheme => ({
    night: pal.night,
    fonts: FOREST_FONTS,
    paper: pal.card,
    text: pal.text,
    soft: pal.textSoft,
    accent: pal.accent,
    rule: rgba(pal.text, pal.night ? 0.2 : 0.14),
    halo: pal.night ? "#1fbf8f" : null,
    rings: pal.rings,
    inkOf: (creature) => inkOf(pal, creature),
    icon: (c, tool, at, size, time) => drawForestIcon(c, pal, tool, at, size, time),
    portrait: (c, creature, at, scale, time, lit) => {
      if (lit > 0) {
        c.save();
        c.globalCompositeOperation = pal.night ? "lighter" : "source-over";
        glow(c, at.x, at.y - 46 * scale, 150 * scale, pal.wave, (pal.night ? 0.45 : 0.6) * lit);
        c.restore();
        // A ring of fireflies round the portrait, slowly turning.
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2 + time * 0.3;
          drawFirefly(c, { x: at.x + Math.cos(a) * 130 * scale, y: at.y - 40 * scale + Math.sin(a) * 52 * scale }, 18 * layout.unit, pal.firefly, pal.fireflyCore, 0.55 + 0.4 * Math.sin(time * 2 + i), dpr);
        }
      }
      drawOnFloor(c, creature, pal, at, scale, dpr, { lit: pal.night ? lit : 0 });
    },
    token: (c, at, size, spent) => {
      if (spent) {
        c.save();
        c.strokeStyle = rgba(pal.textSoft, 0.55);
        c.lineWidth = 1.4 * layout.unit;
        c.beginPath();
        c.arc(at.x, at.y, size * 0.35, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      } else drawForestIcon(c, pal, "pebble", at, size * 1.6);
    },
    settle: (tool) => SETTLE[tool] ?? 2,
    vaneWhile,
  });

  const kindOf = (scene: Scene, individual: number): CreatureId => scene.members?.[individual] ?? scene.creature;

  function paint(scene: Scene) {
    const b = ensureBackdrop();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(b.canvas, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const clock = scene.reduced ? 0 : scene.now;
    drawMist(ctx, b.mist, layout, pal, clock);

    // The find's wave, if one is running, lights everything it passes.
    const wave = latestWave(scene);
    const boost = (at: Pt) => (wave ? waveBoost(layout, wave.at, wave.age, at) : 0);
    drawSearchedMoss(
      ctx,
      pal,
      layout,
      scene.probes.map((p) => ({ at: p.at, time: p.time })),
      scene.now,
      scene.reduced,
      dpr,
    );
    drawMushroomLight(ctx, pal, b.mushrooms, clock, scene.reduced, boost, dpr);
    if (!scene.reduced) drawWanderers(ctx, pal, layout, scene.now, dpr);

    ctx.save();
    clipToMap();
    paintSettled(scene, wave);
    const latest = scene.probes[scene.probes.length - 1];
    if (latest) drawLive(latest, scene);
    scene.probes.slice(0, -1).forEach((p) => {
      if (p.tool === "lantern") drawRestingSwarm(swarmStage(), cellCentre(layout, p.at), (p.reach ?? 0) * (layout.mapSide / layout.size), clock, p.number);
    });
    // Earlier readings' numbers go over whatever the latest one laid on the floor.
    if (settled.labels) stamp(ctx, settled.labels);
    drawAssist(scene, latest);
    ctx.restore();
    if (scene.plan) drawSwarmPlan(swarmStage(), scene.plan.at, scene.plan.reach, scene.now, scene.reduced);
    // The wave of light runs over everything on the floor, veils included.
    if (wave && !scene.reduced) drawGlowWave(ctx, layout, pal, wave.at, wave.age, dpr);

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
      ctx.fillStyle = pal.night ? "rgba(0,4,3,0.42)" : "rgba(30,50,36,0.2)";
      ctx.fillRect(0, 0, layout.width, layout.height);
    }
  }

  function clipToMap() {
    const pad = 9 * layout.unit;
    ctx.beginPath();
    ctx.rect(layout.mapX - pad, layout.mapY - pad, layout.mapSide + pad * 2, layout.mapSide + pad * 2);
    ctx.clip();
  }

  /** The newest find still sending its wave out, if any. */
  function latestWave(scene: Scene): { at: Pt; age: number } | null {
    let best: { at: Pt; age: number } | null = null;
    scene.finds.forEach((find) => {
      const tool = scene.probes.find((p) => p.marks[find.individual]?.kind === "found")?.tool ?? scene.tool;
      const age = scene.now - find.time - (ARRIVAL[tool] ?? 0.3) - 0.25;
      if (age > 0 && age < WAVE_TIME && (!best || age < best.age)) best = { at: cellCentre(layout, find.at), age };
    });
    return best;
  }

  /**
   * Everything before the latest reading, drawn once per reading into two
   * cached layers: the shade earlier readings left, and their marks (seeds,
   * pods, fungi, roots, camp). Once everything is found, the find's wave
   * lifts the shade; the marks stay.
   */
  function paintSettled(scene: Scene, wave: { at: Pt; age: number } | null) {
    const older = scene.probes.slice(0, -1);
    const key = `${ctx.canvas.width}x${ctx.canvas.height}:${pal.night}:${scene.size}:${scene.tool}:${scene.members?.join() ?? ""}:${older.length}:${backdrop?.key}`;
    if (settled.key !== key || !settled.layer || !settled.marks) {
      const shade = scratchLayer("forest-shade", ctx);
      const marks = scratchLayer("forest-marks", ctx);
      const labels = scratchLayer("forest-labels", ctx);
      const under = { ...swarmStage(), ctx: shade, labels };
      const over = { ...swarmStage(), ctx: marks, labels };
      settled.tags = [];
      if (scene.tool === "thermometer" || scene.members?.includes("muffle")) drawForestCamp(over);
      older.forEach((probe, k) => {
        const quiet = scene.members ? older.slice(k + 1).some((p) => p.tool === probe.tool) : k < older.length - 1;
        if (probe.tool === "lantern") {
          const mark = lanternMark(probe, scene);
          if (mark?.kind === "clue" && (probe.reach ?? 0) > 0) drawSwarmLight(under, cellCentre(layout, probe.at), (probe.reach ?? 0) * (layout.mapSide / layout.size), mark.value as LanternAnswer, 0.75, [], !!scene.members);
        }
        if (probe.tool === "pebble") drawOldPulse(over, probe, quiet, scene, ringColour(scene), settled.tags);
        if (probe.tool === "vane") drawOldPod(over, probe, scene, inkOf(pal, "hurkle"));
        if (probe.tool === "thermometer") {
          drawOldFungus(under, probe, scene, "shade");
          drawOldFungus(over, probe, scene, "marks");
        }
        if (probe.tool === "steps") drawOldRoots(over, probe, scene, inkOf(pal, "rootle"));
      });
      settled.key = key;
      settled.layer = shade;
      settled.marks = marks;
      settled.labels = labels;
    }
    const allFound = scene.finds.length === scene.individuals;
    if (older.length) {
      if (!allFound) stamp(ctx, settled.layer);
      else if (wave && !scene.reduced) stamp(ctx, liftedBehind(settled.layer, wave));
    }
    stamp(ctx, settled.marks);
  }

  function drawLive(latest: ProbeMark, scene: Scene) {
    const stage = swarmStage();
    const hurkle = individualOf(scene, "hurkle");
    if (latest.tool === "pebble") drawLivePulse(stage, latest, scene, seedFrom(scene, latest), ringColour(scene), [...settled.tags]);
    if (latest.tool === "vane") drawLivePod(stage, latest, scene, scene.candidatesBefore[hurkle] ?? [], scene.candidates[hurkle] ?? [], inkOf(pal, "hurkle"));
    if (latest.tool === "lantern") drawLiveSwarm(latest, scene);
    if (latest.tool === "thermometer") drawLiveFungus(stage, latest, scene);
    if (latest.tool === "steps") drawLiveRoots(stage, latest, scene, inkOf(pal, "rootle"));
  }

  const ringColour = (scene: Scene) => (i: number) => (scene.members ? inkOf(pal, "mugwump") : pal.rings[i % pal.rings.length]);

  /** Where a seed leaves from: the pouch on the card in a hunt, from off the map otherwise. */
  function seedFrom(scene: Scene, latest: ProbeMark): Pt {
    if (scene.margin && !scene.members && !mapOnly) return tokenAt(layout, scene.margin.tries, latest.number - 1);
    return { x: layout.mapX + layout.mapSide * 1.2, y: layout.mapY - 30 * layout.unit };
  }

  /** A veil layer with the ground the wave has already crossed cut away, soft at the front. */
  function liftedBehind(veil: CanvasRenderingContext2D, wave: { at: Pt; age: number }): CanvasRenderingContext2D {
    const layer = scratchLayer("forest-lift", ctx);
    stamp(layer, veil);
    const r = waveRadius(layout, wave.age);
    const soft = (layout.mapSide / 10) * 0.8;
    const g = layer.createRadialGradient(wave.at.x, wave.at.y, Math.max(0, r - soft), wave.at.x, wave.at.y, r + soft * 0.2);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    layer.globalCompositeOperation = "destination-out";
    layer.fillStyle = g;
    layer.fillRect(0, 0, layout.width, layout.height);
    layer.globalCompositeOperation = "source-over";
    return layer;
  }

  function drawLiveSwarm(probe: ProbeMark, scene: Scene) {
    const age = scene.reduced ? 99 : scene.now - probe.time;
    const mark = lanternMark(probe, scene);
    const centre = cellCentre(layout, probe.at);
    const radius = (probe.reach ?? 0) * (layout.mapSide / layout.size);
    const answer = mark?.kind === "clue" ? (mark.value as LanternAnswer) : null;
    if (answer && radius > 0) drawSwarmLight(swarmStage(), centre, radius, answer, scene.reduced ? clamp01((scene.now - probe.time) / 0.4) : lightAmount(age), answer === "on" ? squaresOnRing(layout, probe.at, probe.reach ?? 0) : [], !!scene.members);
    if (mark?.kind === "found") return;
    drawSwarm(swarmStage(), centre, radius, age, scene.reduced ? 0 : scene.now, 600 + probe.number * 13, answer, scene.reduced);
  }

  /** The assist: motes of each creature's colour over every square it could still be in. */
  function drawAssist(scene: Scene, latest: ProbeMark | undefined) {
    if (!scene.assist || !latest) return;
    const u = layout.unit;
    const settle = SETTLE[latest.tool] ?? 2;
    const age = scene.reduced ? 2 : scene.now - latest.time - settle * 0.7;
    if (age <= 0) return;
    scene.candidates.forEach((cells, i) => {
      const kind = kindOf(scene, i);
      if (kind === "hurkle" && !scene.members) return;
      if (scene.finds.some((f) => f.individual === i) || cells.length === 0 || cells.length > 12) return;
      const colour = kind === "mugwump" ? pal.rings[i % 4] : inkOf(pal, kind);
      cells.forEach((cell: Cell, k) => {
        const c = cellCentre(layout, cell);
        for (let m = 0; m < 4; m++) {
          const a = (scene.reduced ? 0 : scene.now) * (0.8 + m * 0.2) + m * 1.6 + k;
          const r = (layout.mapSide / layout.size) * 0.22;
          drawFirefly(ctx, { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a * 1.2) * r * 0.7 }, 20 * u, colour, "#ffffff", Math.min(1, age / 0.8) * 0.9, dpr);
        }
      });
    });
  }

  function drawFind(scene: Scene, at: Cell, age: number, individual: number) {
    const kind = kindOf(scene, individual);
    const art = artFor(kind);
    if (!art) return;
    const scale = (layout.mapSide / 10) * 0.0064 * art.mapScale * Math.sqrt(10 / layout.size);
    const c = cellCentre(layout, at);
    const twins = scene.finds.filter((f) => f.at.x === at.x && f.at.y === at.y);
    const shift = twins.length > 1 ? (twins.findIndex((f) => f.individual === individual) - (twins.length - 1) / 2) * 40 * scale : 0;
    const foot = { x: c.x + shift, y: c.y + 20 * scale };
    const rise = scene.reduced ? 1 : 1 - Math.pow(1 - clamp01(age / 0.6), 3);
    const admired = scene.sketch?.individual === individual;
    const lit = admired || age < WAVE_TIME ? 1 : 0.5;
    if (!scene.reduced) drawKindling(ctx, layout, pal, foot, age);
    drawOnFloor(ctx, kind, pal, foot, scale, dpr, { found: true, lit: pal.night ? lit : 0, rise, flip: individual % 2 === 1 });
    if (!pal.night && lit > 0.5) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      glow(ctx, foot.x, foot.y - 40 * scale, 170 * scale, pal.wave, 0.8);
      ctx.restore();
    }
  }

  function drawReveal(scene: Scene, cell: Cell, k: number) {
    const unfound = scene.members ? scene.members.filter((_, i) => !scene.finds.some((f) => f.individual === i)) : [];
    const kind = unfound[k] ?? scene.creature;
    const art = artFor(kind);
    const c = cellCentre(layout, cell);
    const u = layout.unit;
    ctx.save();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.4 * u;
    ctx.setLineDash([6 * u, 6 * u]);
    ctx.beginPath();
    ctx.arc(c.x, c.y, Math.max((layout.mapSide / layout.size) * 0.6, 26 * u), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    if (art) drawOnFloor(ctx, kind, pal, { x: c.x, y: c.y + 20 * u }, (layout.mapSide / 10) * 0.0064 * art.mapScale * Math.sqrt(10 / layout.size), dpr, { alpha: 0.7 });
  }

  function drawCursor(scene: Scene) {
    const u = layout.unit;
    const cell = layout.mapSide / layout.size;
    const box = (at: Cell, colour: string, width: number, fill: number) => {
      const x = layout.mapX + at.x * cell;
      const y = layout.mapY + (layout.size - 1 - at.y) * cell;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + 3 * u, y + 3 * u, cell - 6 * u, cell - 6 * u, 6 * u);
      ctx.fillStyle = rgba(colour, fill);
      ctx.fill();
      if (pal.night) {
        ctx.shadowColor = rgba(colour, 0.9);
        ctx.shadowBlur = 10 * u;
      }
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.font = `700 ${Math.round(17 * u)}px ${FOREST_FONTS.body}`;
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.strokeStyle = pal.night ? "rgba(0,8,6,0.9)" : "rgba(244,248,238,0.92)";
      ctx.lineWidth = 4 * u;
      const ty = Math.max(layout.mapY + 20 * u, y - 7 * u);
      ctx.strokeText(`(${at.x}, ${at.y})`, x + cell / 2, ty);
      ctx.fillStyle = colour;
      ctx.fillText(`(${at.x}, ${at.y})`, x + cell / 2, ty);
      ctx.restore();
    };
    if (scene.hover && !(scene.cursor && scene.cursor.x === scene.hover.x && scene.cursor.y === scene.hover.y)) box(scene.hover, pal.textSoft, 1.6 * u, 0.08);
    if (scene.cursor) box(scene.cursor, pal.accent, 3 * u, 0.16);
  }

  return {
    resize(width, height, ratio, size, coords, framing) {
      dpr = ratio;
      coordinates = coords;
      mapOnly = framing === "map";
      ctx.canvas.width = Math.round(width * dpr);
      ctx.canvas.height = Math.round(height * dpr);
      layout = layoutPage(width, height, size, mapOnly);
      backdrop = null;
    },
    setNight(night) {
      if (pal.night !== night) {
        pal = forestPalette(night);
        backdrop = null;
      }
    },
    cellAt: (x, y) => cellUnderFloor(layout, x, y),
    centreOf(cell) {
      const p = cellCentre(layout, cell);
      return { x: p.x, y: p.y, side: layout.mapSide / layout.size };
    },
    paint,
    settleTime: (tool) => SETTLE[tool] ?? 2,
    sketchTime: SKETCH_TIME,
  };
}

export const glowForestWorld: World = {
  id: "glow-forest",
  name: "Glow Forest",
  blurb: "A forest floor in dawn mist, or glowing in the dark: moss, mushrooms and fireflies.",
  place: "forest",
  ambience: "forest",
  create: createView,
};
