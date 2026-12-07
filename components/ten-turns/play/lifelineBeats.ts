/*
 * Lifeline's turns on screen. The rules (lib/ten-turns/lifeline.ts) have
 * already played the whole turn and listed what happened; these beats show
 * it in order: your step, each rabbit's crouch and hop (a landing, a bonk off
 * the hat, or the catch), your friend's walk, yank or stumble, and the ends
 * of a pit: the haul, the catch and dusk. Nothing here decides rules.
 */

import { type Cell, kingDistance, same } from "@/lib/ten-turns/geometry";
import type { LifelineEvent, LifelineState } from "@/lib/ten-turns/lifeline";
import { noEffects, noMarks, type LifelineView, standingKid } from "../scene/view";
import { pitShape, wallRadius } from "../styles/storybook/pit";
import { RIM_PATH } from "../styles/storybook/tiles";
import { type Choreo, crunchBeats, type Scene } from "./choreography";
import { type Beat, ease, lerp } from "./director";
import { lifelineBoard, lifelineRabbit, lifelineView, rimAngle } from "./lifelineScene";

export type LifelineScene = Scene & { lifeline: LifelineView };

export type LifelineChoreo = Omit<Choreo, "scene"> & { scene: LifelineScene };

const puff = (scene: Scene, at: { x: number; y: number }, size: number) => scene.effects.dust.push({ at: { ...at }, age: 0, size });

const facingTo = (from: { x: number }, to: { x: number }, fallback: 1 | -1): 1 | -1 => (to.x > from.x + 0.01 ? 1 : to.x < from.x - 0.01 ? -1 : fallback);

/** The short way round from angle `a` to angle `b`. */
const turnTo = (a: number, b: number) => ((((b - a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;

export function lifelineFreshScene(state: LifelineState): LifelineScene {
  return {
    board: lifelineBoard(state),
    kid: standingKid(state.player),
    rabbits: [],
    marks: noMarks(),
    effects: noEffects(),
    zoom: { factor: 1, focus: { x: 0, y: 0 } },
    page: "pit",
    release: { time: 0, ladder: 0, climb: 0, cheer: 0, rise: 0, hat: true },
    lifeline: lifelineView(state),
  };
}

/**
 * Puts everyone where the rules have them, at rest: the start of a turn, or after a step is taken back
 * (`fresh`), when whatever was still in the air from the abandoned turn is cleared away too.
 */
export function settleScene(scene: LifelineScene, state: LifelineState, fresh = false) {
  if (fresh) scene.effects = { ...scene.effects, dust: [], landing: [], flying: [], shout: null, blackout: 0, dusk: 0 };
  scene.rabbits = state.rabbits.map((_, i) => ({ ...lifelineRabbit(state, i), facing: scene.rabbits[i]?.facing ?? 1 }));
  const kid = scene.kid ?? standingKid(state.player);
  const nearest = state.rabbits.reduce((a, b) => (kingDistance(b.at, state.player) < kingDistance(a.at, state.player) ? b : a));
  const close = kingDistance(nearest.at, state.player) <= 2;
  scene.kid = { ...kid, at: { ...state.player }, lift: 0, pose: close ? "cower" : "stand", mood: close ? "scared" : "brave", hat: state.hat, squash: 1, facing: facingTo(state.player, nearest.at, kid.facing), look: { x: Math.sign(nearest.at.x - state.player.x) * 0.6, y: nearest.at.y > state.player.y ? -0.4 : 0.3 } };
  const view = lifelineView(state);
  scene.lifeline = { ...view, rescuer: { ...view.rescuer, age: state.rescuer.whoa ? 0 : scene.lifeline.rescuer.age } };
  scene.effects.stars = [];
}

/** All of one turn, from the events the rules listed. */
export function turnBeats(c: LifelineChoreo, before: LifelineState, after: LifelineState, events: LifelineEvent[]): Beat[] {
  const beats: Beat[] = [];
  let hopsStarted = false;
  for (const e of events) {
    switch (e.kind) {
      case "step":
        beats.push(stepBeat(c, e.from, e.to));
        break;
      case "grab":
        beats.push(grabBeat(c));
        break;
      case "hop":
        if (!hopsStarted) {
          hopsStarted = true;
          beats.push({ duration: 0, start: () => (c.scene.lifeline.danger = []) });
        }
        beats.push(...hopBeats(c, before, e));
        break;
      case "crouch":
        beats.push(crouchBeat(c, e.rabbit));
        break;
      case "yank":
        beats.push(...yankBeats(c, before, e.from, e.to, e.dropped));
        break;
      case "walk":
        beats.push(walkBeat(c, before, e.from, e.to, e.dropped));
        break;
      case "haul":
        beats.push(...haulBeats(c, before, after, e.at));
        break;
      case "stumble":
        beats.push({ duration: 0, start: () => c.cue({ kind: "sound", name: "whoa" }) });
        break;
      case "dusk":
        beats.push(...duskBeats(c, before));
        break;
    }
  }
  if (!after.outcome) beats.push(settleBeat(c, after));
  return beats;
}

/* ---------- You ---------- */

function stepBeat(c: LifelineChoreo, from: Cell, to: Cell): Beat {
  const { scene } = c;
  const stay = same(from, to);
  return {
    duration: stay ? 0.22 : 0.26,
    start: () => {
      const kid = scene.kid!;
      kid.pose = stay ? "stand" : "step";
      kid.facing = facingTo(from, to, kid.facing);
      c.cue({ kind: "sound", name: "step" });
    },
    update: (k) => {
      const kid = scene.kid!;
      const e = ease.inOut(k);
      kid.at = { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e) };
      // Staying put is a little bounce on the spot.
      kid.lift = c.reduced ? 0 : (stay ? 0.12 : 0.22) * Math.sin(Math.PI * k);
    },
    end: () => {
      const kid = scene.kid!;
      kid.lift = 0;
      kid.at = { ...to };
      kid.pose = "stand";
    },
  };
}

/** Both hands on the rope: the end comes up to the kid's mittens. */
function grabBeat(c: LifelineChoreo): Beat {
  const { scene } = c;
  return {
    duration: c.reduced ? 0.1 : 0.22,
    start: () => {
      scene.kid!.pose = "hauled";
      scene.kid!.mood = "brave";
      scene.lifeline.rope = { ...scene.lifeline.rope, held: true, taut: 0.4 };
      c.cue({ kind: "sound", name: "creak" });
    },
    update: (k) => {
      scene.kid!.squash = 1 + 0.06 * Math.sin(Math.PI * k);
    },
  };
}

/* ---------- The rabbits ---------- */

function hopBeats(c: LifelineChoreo, before: LifelineState, hop: Extract<LifelineEvent, { kind: "hop" }>): Beat[] {
  const { scene } = c;
  const rabbit = () => scene.rabbits[hop.rabbit];
  const beats: Beat[] = [];
  const reach = Math.max(1, kingDistance(hop.from, hop.to));
  const bonk = hop.result === "bonk";
  // A bonk only reaches the hat and springs back; everything else lands where the rules put it.
  const end = bonk ? { x: lerp(hop.from.x, hop.to.x, 0.82), y: lerp(hop.from.y, hop.to.y, 0.82) } : hop.to;

  if (!c.reduced) {
    beats.push({
      duration: 0.2,
      start: () => {
        c.cue({ kind: "sound", name: "sting" });
        const r = rabbit();
        r.pose = "crouch";
        r.facing = facingTo(hop.from, hop.to, r.facing);
      },
      update: (k) => {
        const r = rabbit();
        r.squash = lerp(1, 0.78, ease.out(k));
        r.menace = Math.max(r.menace, ease.out(k));
        r.earsBack = 0.7 * k;
        r.mouth = 0.3 * k;
      },
    });
  }
  const arc = c.reduced ? 0 : 0.5 + 0.22 * reach;
  beats.push({
    duration: c.reduced ? 0.14 : 0.3 + 0.05 * reach,
    start: () => {
      const r = rabbit();
      r.pose = "leap";
      r.facing = facingTo(hop.from, hop.to, r.facing);
      r.mouth = 0.95;
      r.earsBack = 1;
    },
    update: (k) => {
      const r = rabbit();
      const e = c.reduced ? k : ease.inOut(k);
      r.at = { x: lerp(hop.from.x, end.x, e), y: lerp(hop.from.y, end.y, e) };
      r.lift = arc * Math.sin(Math.PI * k);
      r.flight = k;
      if (!c.reduced) scene.effects.landing = [{ at: end, closeness: ease.in(k), size: 1.2 }];
    },
    end: () => {
      scene.effects.landing = [];
      const r = rabbit();
      r.lift = 0;
      r.flight = 0;
      r.at = { ...end };
    },
  });

  if (hop.result === "caught") {
    beats.push(...crunchBeats(c, hop.rabbit));
    return beats;
  }
  if (bonk) {
    beats.push({
      duration: c.reduced ? 0.25 : 0.6,
      start: () => {
        const r = rabbit();
        r.pose = "stunned";
        r.mouth = 0;
        c.cue({ kind: "sound", name: "bonk" });
        const kid = scene.kid!;
        kid.hat = false;
        kid.mood = "shock";
        kid.pose = "cower";
        scene.effects.shout = { text: "Bonk!", at: { ...hop.to }, lift: 2.4, age: 0, size: 0.45 };
        scene.effects.stars.push({ at: { ...hop.from }, lift: 1.1, size: 0.4 });
      },
      update: (k) => {
        const r = rabbit();
        // The rabbit springs back where it came from; the hat sails off out of the pit.
        r.at = { x: lerp(end.x, hop.from.x, ease.out(k)), y: lerp(end.y, hop.from.y, ease.out(k)) };
        r.lift = c.reduced ? 0 : 0.5 * Math.sin(Math.PI * k);
        scene.effects.shout!.age = Math.min(1, k * 1.5);
        const away = { x: hop.to.x + (hop.to.x - hop.from.x) * 1.8 * k, y: hop.to.y + (hop.to.y - hop.from.y) * 1.8 * k };
        scene.effects.flying = c.reduced ? [] : [{ at: away, lift: 1.4 + 2.4 * Math.sin(Math.PI * k), spin: k * 7, kind: "hat" }];
      },
      end: () => {
        const r = rabbit();
        r.at = { ...hop.from };
        r.lift = 0;
        scene.effects.flying = [];
        scene.effects.shout = null;
      },
    });
    return beats;
  }
  beats.push({
    duration: c.reduced ? 0.06 : 0.14,
    start: () => {
      rabbit().pose = "crouch";
      puff(scene, hop.to, 1);
      c.cue({ kind: "sound", name: "thump" });
    },
    update: (k) => {
      rabbit().squash = lerp(0.72, 1, ease.out(k));
    },
    end: () => {
      const r = rabbit();
      r.pose = "sit";
      r.mouth = 0.2;
    },
  });
  return beats;
}

/** Ears flat, body low, a puff of dust: next time it can nip the cells right round it. */
function crouchBeat(c: LifelineChoreo, index: number): Beat {
  const { scene } = c;
  return {
    duration: c.reduced ? 0.08 : 0.26,
    start: () => {
      const r = scene.rabbits[index];
      r.pose = "crouch";
      puff(scene, r.at, 0.8);
      c.cue({ kind: "sound", name: "rustle" });
    },
    update: (k) => {
      const r = scene.rabbits[index];
      r.squash = lerp(1, 0.78, ease.out(k));
      r.earsBack = k;
      r.menace = Math.max(r.menace, 0.75);
    },
  };
}

/* ---------- Your friend ---------- */

/** Where the friend stands for a spot on the rim, as an angle. */
const angleAt = (state: LifelineState, index: number) => rimAngle(state.board.rim[index]);

function walkBeat(c: LifelineChoreo, before: LifelineState, from: number, to: number, dropping: boolean): Beat {
  const { scene } = c;
  const a = angleAt(before, from);
  const turn = turnTo(a, angleAt(before, to));
  return {
    duration: c.reduced ? 0.15 : 0.55,
    start: () => {
      scene.lifeline.rescuer = { ...scene.lifeline.rescuer, pose: "walk", age: 0 };
      c.cue({ kind: "sound", name: "footsteps" });
    },
    update: (k) => {
      const view = scene.lifeline.rescuer;
      view.angle = a + turn * (c.reduced ? k : ease.inOut(k));
      view.stride = (k * 2) % 1;
      if (dropping) scene.lifeline.rope.raised = 1 - ease.out(k);
    },
    end: () => {
      scene.lifeline.rescuer = { ...scene.lifeline.rescuer, angle: a + turn, pose: "idle", stride: 0 };
      scene.lifeline.rope = { ...scene.lifeline.rope, end: before.board.rim[to], raised: 0 };
    },
  };
}

function yankBeats(c: LifelineChoreo, before: LifelineState, from: number, to: number, dropped: boolean): Beat[] {
  const { scene } = c;
  const a = angleAt(before, from);
  const turn = turnTo(a, angleAt(before, to));
  return [
    {
      duration: c.reduced ? 0.15 : 0.45,
      start: () => {
        scene.lifeline.rescuer = { ...scene.lifeline.rescuer, pose: "yank", age: 0 };
        c.cue({ kind: "sound", name: "whoa" });
        if (dropped && scene.kid) {
          scene.lifeline.rope = { ...scene.lifeline.rope, held: false };
          scene.kid.pose = "cower";
          scene.kid.mood = "shock";
        }
      },
      update: (k) => {
        scene.lifeline.rescuer.age = k * 0.45;
        scene.lifeline.rope.raised = ease.out(k);
        if (dropped && scene.kid) scene.kid.lift = c.reduced ? 0 : 0.3 * Math.sin(Math.PI * k);
      },
    },
    {
      duration: c.reduced ? 0.12 : 0.45,
      start: () => {
        scene.lifeline.rescuer = { ...scene.lifeline.rescuer, pose: "walk" };
        c.cue({ kind: "sound", name: "footsteps" });
      },
      update: (k) => {
        scene.lifeline.rescuer.angle = a + turn * ease.inOut(k);
        scene.lifeline.rescuer.stride = (k * 3) % 1;
      },
      end: () => {
        scene.lifeline.rescuer = { ...scene.lifeline.rescuer, angle: a + turn, pose: "idle", stride: 0 };
        scene.lifeline.rope = { ...scene.lifeline.rope, end: before.board.rim[to], raised: 1 };
        if (scene.kid) scene.kid.lift = 0;
      },
    },
  ];
}

/* ---------- The ends of a pit ---------- */

/**
 * The haul, the moment the whole pit is for: the rope goes taut, the kid
 * is pulled up the wall in four tugs (squashed at each grab, stretched on
 * each pull), the nearest rabbit's last lunge snaps shut on the empty cell
 * below their boots, and the kid tumbles out beside the friend, who falls
 * flat on their back with relief.
 */
function haulBeats(c: LifelineChoreo, before: LifelineState, after: LifelineState, cell: Cell): Beat[] {
  const { scene } = c;
  const shape = pitShape(before.board.pit.radius, "lifeline");
  const angle = Math.atan2(cell.y, cell.x);
  const out = { x: Math.cos(angle), y: Math.sin(angle) };
  // A point on the wall at height z, the kid hanging just off it.
  const onWall = (z: number) => {
    const r = Math.max(Math.hypot(cell.x, cell.y), wallRadius(shape, z) - 0.35);
    return { x: out.x * r, y: out.y * r };
  };
  const tugs = c.reduced ? 1 : 4;
  const heights = Array.from({ length: tugs + 1 }, (_, i) => (shape.depth * i) / tugs);
  const nearest = after.rabbits.reduce((best, r, i) => (kingDistance(r.at, cell) < kingDistance(after.rabbits[best].at, cell) ? i : best), 0);
  const lunge = after.rabbits[nearest].at;
  const beats: Beat[] = [
    {
      duration: c.reduced ? 0.12 : 0.3,
      start: () => {
        scene.lifeline.rescuer = { ...scene.lifeline.rescuer, pose: "haul", age: 0 };
        scene.lifeline.rope = { ...scene.lifeline.rope, held: true };
        scene.lifeline.danger = [];
        scene.lifeline.footprints = [];
        scene.kid = { ...scene.kid!, pose: "hauled", mood: "brave" };
        c.cue({ kind: "sound", name: "creak" });
      },
      update: (k) => {
        scene.lifeline.rope.taut = lerp(0.4, 1, k);
        scene.kid!.squash = lerp(1, 0.86, ease.out(k));
      },
    },
  ];
  for (let i = 0; i < tugs; i++) {
    const from = heights[i];
    const to = heights[i + 1];
    const withLunge = i === 1 || tugs === 1;
    beats.push({
      duration: c.reduced ? 0.4 : 0.28,
      start: () => {
        if (i > 0) c.cue({ kind: "sound", name: "creak" });
        if (withLunge) {
          const r = scene.rabbits[nearest];
          r.pose = "leap";
          r.facing = facingTo(lunge, cell, r.facing);
          r.mouth = 0.95;
          r.earsBack = 1;
        }
      },
      update: (k) => {
        const kid = scene.kid!;
        const z = lerp(from, to, ease.out(k));
        kid.at = onWall(z);
        kid.lift = z;
        // Stretched long on the pull, squashed as the hands take the next grip.
        kid.squash = c.reduced ? 1 : k < 0.6 ? lerp(0.86, 1.18, ease.out(k / 0.6)) : lerp(1.18, 0.9, (k - 0.6) / 0.4);
        kid.mood = z > 0.3 ? "joy" : "brave";
        if (withLunge) {
          const r = scene.rabbits[nearest];
          r.at = { x: lerp(lunge.x, cell.x, ease.inOut(k)), y: lerp(lunge.y, cell.y, ease.inOut(k)) };
          r.lift = c.reduced ? 0 : 0.7 * Math.sin(Math.PI * k);
          r.flight = k;
        }
      },
      end: () => {
        if (!withLunge) return;
        const r = scene.rabbits[nearest];
        r.at = { ...cell };
        r.lift = 0;
        r.flight = 0;
        r.pose = "sit";
        r.mouth = 0;
        r.menace = 1;
        r.look = { x: 0, y: -1 };
        puff(scene, cell, 1.2);
        scene.effects.shout = { text: "Snap!", at: { x: cell.x - out.x * 1.2 + 0.8, y: cell.y - out.y * 1.2 }, lift: 1.3, age: 0.5, size: 0.4 };
        c.cue({ kind: "sound", name: "pop" });
      },
    });
    // A held breath after the jaws snap shut, so the near miss can be seen.
    if (withLunge && !c.reduced) beats.push({ duration: 0.3 });
  }
  const friendAt = shape.rim + RIM_PATH;
  const beside = { x: Math.cos(angle) * friendAt - Math.sin(angle) * 1.3, y: Math.sin(angle) * friendAt + Math.cos(angle) * 1.3 };
  beats.push(
    {
      duration: c.reduced ? 0.2 : 0.55,
      start: () => {
        scene.effects.shout = null;
        scene.lifeline.rope = { ...scene.lifeline.rope, raised: 1, held: false };
        c.cue({ kind: "sound", name: "haul" });
      },
      update: (k) => {
        const kid = scene.kid!;
        const start = onWall(shape.depth);
        kid.at = { x: lerp(start.x, beside.x, ease.inOut(k)), y: lerp(start.y, beside.y, ease.inOut(k)) };
        kid.lift = shape.depth + (c.reduced ? 0 : 0.5 * Math.sin(Math.PI * k));
        kid.pose = k < 0.7 ? "fall" : "cheer";
        kid.squash = 1;
      },
      end: () => {
        scene.kid = { ...scene.kid!, at: beside, lift: shape.depth, pose: "cheer", mood: "joy", squash: 0.85 };
        scene.lifeline.rescuer = { ...scene.lifeline.rescuer, pose: "relief", age: 0 };
        scene.rabbits[nearest].pose = "sit";
        scene.rabbits[nearest].menace = 0.2;
      },
    },
    {
      duration: c.reduced ? 0.4 : 1.7,
      start: () => c.cue({ kind: "sound", name: "chime" }),
      update: (k) => {
        scene.lifeline.rescuer.age = k * 1.7;
        scene.kid!.squash = lerp(0.85, 1, ease.back(Math.min(1, k * 3)));
      },
    },
  );
  return beats;
}

/** Turn ten passes in the pit: the light goes, your friend waves and heads home, the kid sits down. */
function duskBeats(c: LifelineChoreo, before: LifelineState): Beat[] {
  const { scene } = c;
  const start = scene.lifeline.rescuer.angle;
  return [
    {
      duration: c.reduced ? 0.4 : 1.8,
      start: () => {
        c.cue({ kind: "sound", name: "dusk" });
        scene.lifeline.danger = [];
        scene.lifeline.footprints = [];
        scene.lifeline.rope = { ...scene.lifeline.rope, raised: 1, held: false };
        scene.lifeline.rescuer = { ...scene.lifeline.rescuer, pose: "walk" };
        if (scene.kid) {
          scene.kid.pose = "sit";
          scene.kid.mood = "sheepish";
        }
      },
      update: (k) => {
        scene.effects.dusk = ease.inOut(k) * 0.85;
        if (!c.reduced) {
          scene.lifeline.rescuer.angle = start + before.rescuer.heading * 0.5 * k;
          scene.lifeline.rescuer.stride = (k * 4) % 1;
        }
      },
    },
  ];
}

/** The rabbits' turn is over: everyone as the rules left them, the new danger tiles and footprints showing. */
function settleBeat(c: LifelineChoreo, after: LifelineState): Beat {
  const { scene } = c;
  return {
    duration: c.reduced ? 0.05 : 0.2,
    start: () => settleScene(scene, after),
    update: (k) => {
      for (const r of scene.rabbits) {
        r.earsBack = r.pose === "crouch" ? 1 : lerp(r.earsBack, 0, k);
        r.mouth = lerp(r.mouth, 0, k);
      }
    },
  };
}
