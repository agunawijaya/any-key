/*
 * The Spooky Storybook: the pit as a picture-book page. The meadow, the bowl
 * of earth and the step marks are painted once per pit and appearance; rocks,
 * burrows, patches, cairns, carrots and everyone in the pit are painted every
 * frame, back to front, so a rabbit behind a boulder is hidden by it.
 */

import { type Cell, inCircle, keyOf } from "@/lib/ten-turns/geometry";
import type { PitCamera, Point3 } from "../../scene/camera";
import { type BoardView, type KidView, type LifelineView, type RabbitView, type RescuerView, type SceneFrame, type Spot, standingKid } from "../../scene/view";
import type { PitStyle, ReleaseMoment, ScreenSpot, StyleId } from "../style";
import { dashTrail, furWhoosh, heldBreath, shadowTarget } from "./arenaMarks";
import { castShadow, circlingStars, dustPuff, landingShadow, motionLines, softEllipse } from "./fx";
import { bobbleHat, drawKid, STANDING, type KidPose } from "./kid";
import { shout } from "./lettering";
import type { Look } from "./look";
import { turnPage } from "./page";
import { paperTile, type Pt } from "./paint";
import { pitCamera, pitShape, type PitLayers, type PitShape } from "./pit";
import { cellRing, intentArc, rustlingGrass } from "./props";
import { drawFlatRabbit, drawLeapingRabbit, drawRabbit, RESTING } from "./rabbit";
import { drawGlovesOverRope, drawRescuer, FRIEND_STANDING, gripOf, type RescuerPose } from "./rescuer";
import { drawRopeRun, ropeKnot, ropePath, ropeRuns, type RopeRun } from "./rope";
import { motionReduced } from "../motion";
import { type ReleasePainter, STORYBOOK_THEME, type Theme } from "./theme";
import { dangerColor, dangerTiles, figureRing, footprints, RIM_PATH, ropeGoal, ropeSpots } from "./tiles";

/**
 * How big the figures stand, in floor units per unit of each figure's own
 * drawing. Tactics' figures are big and tower over the cells; in Lifeline
 * each one keeps to its cell, about a cell and a third tall, and the friend
 * on the rim stands a head taller than the kid.
 */
export type FigureSizes = { rabbit: number; kid: number; friend: number };
export const SIZES: Record<"tactics" | "lifeline", FigureSizes> = {
  tactics: { rabbit: 1.7, kid: 1.5, friend: 1.38 },
  lifeline: { rabbit: 0.66, kid: 0.78, friend: 0.84 },
};

/**
 * The kid's grip on a held rope, in the kid's units: the middle of the two mittens, well clear of the bobble;
 * half the gap between the mittens; and how far past the second mitten the rope's tail pokes out.
 */
const HAULED_GRIP = { x: 0, y: -2.2 };
const GRIP_SPREAD = 0.12;
const GRIP_TAIL = 0.2;

/**
 * The friend placed for one frame: where they stand, how they hold themselves, and their rope. `end` is the
 * rope's knot, none while the kid holds on; `grip` is then where the kid's mittens close round it.
 */
type FriendLayout = { view: RescuerView; foot: Point3; pose: RescuerPose; facing: 1 | -1; near: boolean; runs: RopeRun[]; end: Point3 | null; grip: KidPose["hands"] | null };

/** Ribbon colours for tunnel pairs, so you can tell which hole leads where. */
const RIBBONS = ["#d8432e", "#2e7fd8", "#e8b63a"];

type Zoom = SceneFrame["zoom"];

export class StorybookStyle implements PitStyle {
  readonly id: StyleId;
  private look: Look;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private shape: PitShape = pitShape(10);
  private size: FigureSizes = SIZES.tactics;
  private board: BoardView | null = null;
  private camera: PitCamera = pitCamera(1, 1);
  private layers: PitLayers | null = null;
  /** A sharp painting for a held zoom, made a moment after the zoom settles. */
  private zoomed: { key: string; camera: PitCamera; layers: PitLayers } | null = null;
  private zoomTimer = 0;
  /** The zoom a sharp painting is being made for, so a held zoom asks for it once, not every frame. */
  private zoomPending = "";
  private paper: CanvasPattern | null = null;
  private release: ReleasePainter;
  private current: PitCamera = this.camera;

  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly fonts: { shout: string; book: string },
    private readonly theme: Theme = STORYBOOK_THEME,
  ) {
    this.id = theme.id;
    this.look = theme.look(false);
    this.release = theme.release(ctx);
  }

  resize(width: number, height: number, dpr: number) {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.release.resize(width, height, dpr);
    this.repaint();
  }

  setNight(night: boolean) {
    if (this.look.night === night) return;
    this.look = this.theme.look(night);
    this.release.setNight(night);
    this.repaint();
  }

  setBoard(board: BoardView) {
    const layout = board.layout ?? "tactics";
    const framingChanged = !this.board || this.board.radius !== board.radius || (this.board.layout ?? "tactics") !== layout;
    this.board = board;
    if (framingChanged) {
      const shape = pitShape(board.radius, layout);
      this.shape = { ...shape, headroom: Math.max(shape.headroom, this.theme.headroom ?? 0) };
      this.size = SIZES[layout];
      this.repaint();
    }
  }

  private repaint() {
    if (this.width < 2) return;
    this.camera = pitCamera(this.width, this.height, this.shape);
    this.current = this.camera;
    this.layers = this.theme.paintPit(this.camera, this.look, this.width, this.height, this.dpr, this.shape);
    this.zoomed = null;
    this.zoomPending = "";
    this.paper ??= this.ctx.createPattern(paperTile(256, 5), "repeat");
  }

  dispose() {
    window.clearTimeout(this.zoomTimer);
    this.layers = null;
    this.zoomed = null;
  }

  /* ---------- Cameras ---------- */

  /** The same view, nearer: the whole pit fitted to a bigger box, then slid so the focus keeps its place, drawn a third of the way to the middle. */
  private zoomCamera(zoom: Zoom): PitCamera {
    const focus = this.camera.project(zoom.focus.x, zoom.focus.y, 0);
    const camera = pitCamera(this.width * zoom.factor, this.height * zoom.factor, this.shape);
    const moved = camera.project(zoom.focus.x, zoom.focus.y, 0);
    camera.shift(focus.x - moved.x + (this.width / 2 - focus.x) * 0.35, focus.y - moved.y + (this.height / 2 - focus.y) * 0.35);
    return camera;
  }

  project(spot: Spot, lift = 0): ScreenSpot {
    return this.current.project(spot.x, spot.y, lift);
  }

  cellAt(x: number, y: number): Cell | null {
    const floor = this.current.toPlane(x, y, 0);
    const cell = { x: Math.round(floor.x), y: Math.round(floor.y) };
    return inCircle(cell, this.shape.lattice) ? cell : null;
  }

  floorAt(x: number, y: number): Spot {
    return this.current.toPlane(x, y, 0);
  }

  /* ---------- A frame ---------- */

  render(frame: SceneFrame) {
    const ctx = this.ctx;
    if (!this.layers || !this.board) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawBackdrop(frame.zoom);
    const look = this.look;
    const camera = this.current;
    const at = (c: Spot, lift = 0) => camera.project(c.x, c.y, lift);
    const t = frame.time;

    // Flat things on the floor.
    const board = frame.board;
    const ribbon = new Map<string, string>();
    board.tunnels.forEach(([a, b], i) => {
      ribbon.set(keyOf(a), RIBBONS[i % RIBBONS.length]);
      ribbon.set(keyOf(b), RIBBONS[i % RIBBONS.length]);
    });
    const props = this.theme.props;
    for (const c of board.caved) props.burrow(ctx, look, at(c), "caved", null);
    for (const c of board.burrows) props.burrow(ctx, look, at(c), "open", ribbon.get(keyOf(c)) ?? null);
    if (frame.marks.rustle) for (const c of frame.marks.rustle) rustlingGrass(ctx, look, at(c), c, t);
    for (const c of frame.marks.reachable) cellRing(ctx, look, at(c), "reachable");
    for (const c of frame.marks.targets) cellRing(ctx, look, at(c), "target");
    if (frame.marks.hover) cellRing(ctx, look, at(frame.marks.hover), "hover");
    if (frame.marks.refused) cellRing(ctx, look, at(frame.marks.refused.cell), "refused", frame.marks.refused.age, frame.marks.refused.shake);
    const lifeline = frame.lifeline;
    if (lifeline) {
      ropeSpots(ctx, look, camera, lifeline.footprints, this.fonts.book);
      dangerTiles(ctx, look, camera, lifeline.danger, t);
      if (!lifeline.rope.held) ropeGoal(ctx, look, camera, lifeline.rope.end, lifeline.rope.raised, t);
      this.figureRings(frame);
    }
    const friend = lifeline ? this.placeFriend(lifeline, frame.kid, t) : null;
    if (friend) {
      footprints(ctx, look, camera, this.shape, lifeline!.footprints, t);
      if (look.night) this.friendLantern(friend);
      for (const run of friend.runs) if (!run.above) this.drawRope(friend, run, t);
      if (!friend.near) this.drawFriend(friend, t);
    }
    for (const l of frame.effects.landing) {
      const p = at(l.at);
      landingShadow(ctx, look, p, p.scale * l.size, l.closeness);
    }
    const arena = frame.arena;
    if (arena?.target) shadowTarget(ctx, look, camera, arena.target, t, arena.still);
    if (frame.kid && frame.kid.pose !== "hidden") this.kidShadow(frame.kid);
    for (const r of frame.rabbits) this.rabbitShadow(r);
    if (arena?.dash) dashTrail(ctx, look, camera, arena.dash, 1.1 * this.size.kid);
    if (frame.kid && look.night && frame.kid.pose !== "hidden") this.lanternPool(frame.kid);
    // The rabbit's intent sits under the figures, so its arc seems to leave from behind the rabbit.
    for (const i of frame.marks.intents) {
      const from = at(i.from, this.size.rabbit * 0.45);
      intentArc(ctx, look, from, at(i.to), from.scale * 1.9, i.first, t);
    }

    // Upright things, back to front.
    type Item = { y: number; draw: () => void };
    const items: Item[] = [];
    for (const c of board.rocks) items.push({ y: c.y, draw: () => props.boulder(ctx, look, at(c), c) });
    for (const c of board.stones) items.push({ y: c.y, draw: () => props.cairn(ctx, look, at(c)) });
    for (const c of board.patches) items.push({ y: c.y, draw: () => props.carrotPatch(ctx, look, at(c), t) });
    for (const c of board.carrots) items.push({ y: c.y, draw: () => props.carrot(ctx, look, at(c), 0, 0.3 + ((c.x * 7 + c.y * 3) % 5) * 0.2) });
    frame.rabbits.forEach((r) => items.push({ y: r.at.y - (r.pose === "leap" ? 0.6 : 0), draw: () => this.drawRabbit(r, t) }));
    if (frame.kid) {
      const kid = frame.kid;
      items.push({ y: kid.at.y - 0.01, draw: () => this.drawKid(kid, t, friend?.grip ?? null) });
    }
    items.sort((a, b) => b.y - a.y);
    for (const item of items) item.draw();

    // Marks and effects over everything.
    for (const d of frame.effects.dust) {
      const p = at(d.at);
      dustPuff(ctx, look, p, p.scale * d.size, d.age, Math.round(d.at.x * 13 + d.at.y * 7));
    }
    for (const s of frame.effects.stars) {
      const p = at(s.at, s.lift);
      circlingStars(ctx, look, p, p.scale * s.size, t, 4);
    }
    if (arena?.whoosh) furWhoosh(ctx, look, camera, arena.whoosh, 0.9 * this.size.kid);
    for (const f of frame.effects.flying) {
      if (f.kind === "hat") this.flyingHat(at(f.at, f.lift), f.spin);
      else props.carrot(ctx, look, at(f.at, f.lift), f.lift, f.spin);
    }
    if (frame.effects.shout) {
      const s = frame.effects.shout;
      const p = at(s.at, s.lift);
      shout(ctx, look, s.text, p, p.scale * 2.1 * (s.size ?? 1), this.fonts.shout, s.age, p.scale * 0.45 * (s.size ?? 1));
    }
    this.drawLayer("foreground", frame.zoom);
    if (friend?.near) this.drawFriend(friend, t);
    // Under reduced motion the small life in the air holds still.
    this.theme.critters(ctx, look, this.width, this.height, motionReduced() ? 0 : t, look.night ? 16 : 5);
    if (arena && arena.slow > 0 && frame.kid) heldBreath(ctx, look, this.width, this.height, arena.slow, at(frame.kid.at, 0.8 * this.size.kid));
    if (frame.effects.dusk) this.duskFalls(frame.effects.dusk);
    if (frame.effects.blackout > 0) this.blackout(frame);
    if (frame.effects.burp) this.burp(frame.effects.burp);
    if (frame.effects.pageTurn) {
      const page = frame.effects.pageTurn;
      turnPage(ctx, look, this.width, this.height, page.amount * Math.hypot(this.width, this.height) * 1.1, {
        title: page.title,
        line: page.line,
        font: this.fonts.book,
        picture: (c, ground, size) => this.squishPicture(c, ground, size, t),
      });
    }
    if (this.paper) this.theme.finish(ctx, look, this.paper, this.width, this.height);
  }

  renderRelease(moment: ReleaseMoment) {
    this.release.draw(moment);
  }

  /* ---------- The backdrop, near or far ---------- */

  private drawBackdrop(zoom: Zoom) {
    if (zoom.factor <= 1.001) this.current = this.camera;
    else if (this.zoomed?.key === zoomKey(zoom)) this.current = this.zoomed.camera;
    else {
      // While the zoom moves, the far painting is stretched to match; a sharp one follows once it holds still.
      const near = this.zoomCamera(zoom);
      this.current = near;
      const key = zoomKey(zoom);
      if (this.zoomPending !== key) {
        this.zoomPending = key;
        window.clearTimeout(this.zoomTimer);
        this.zoomTimer = window.setTimeout(() => {
          this.zoomed = { key, camera: near, layers: this.theme.paintPit(near, this.look, this.width, this.height, this.dpr, this.shape) };
        }, 180);
      }
    }
    this.drawLayer("backdrop", zoom);
  }

  /** Draws one painted layer for the current camera: the sharp zoomed painting if there is one, else the far one, stretched. */
  private drawLayer(which: keyof PitLayers, zoom: Zoom) {
    const ctx = this.ctx;
    if (zoom.factor > 1.001 && this.zoomed?.key === zoomKey(zoom)) {
      ctx.drawImage(this.zoomed.layers[which], 0, 0, this.width, this.height);
      return;
    }
    const a = this.camera.lens;
    const b = this.current.lens;
    const k = b.focal / a.focal;
    ctx.save();
    ctx.setTransform(this.dpr * k, 0, 0, this.dpr * k, this.dpr * (b.cx - k * a.cx), this.dpr * (b.cy - k * a.cy));
    ctx.drawImage(this.layers![which], 0, 0, this.width, this.height);
    ctx.restore();
  }

  /* ---------- Figures ---------- */

  private kidShadow(kid: KidView) {
    const look = this.look;
    const foot = this.current.project(kid.at.x, kid.at.y, 0);
    if (kid.lift > 0.05) {
      const k = (1 / (1 + kid.lift * 0.22)) * (this.size.kid / SIZES.tactics.kid);
      softEllipse(this.ctx, foot, foot.scale * 0.5 * k, foot.scale * 0.2 * k, 0, look.shadow, (look.night ? 0.5 : 0.36) * k, 0.6);
      return;
    }
    const reach = ((1.6 * this.size.kid) / Math.tan(look.lightElevation)) * 0.8;
    const tip = this.current.project(kid.at.x - look.lightGround.x * reach, kid.at.y - look.lightGround.y * reach, 0);
    castShadow(this.ctx, look, foot, tip, foot.scale * 0.9 * (this.size.kid / SIZES.tactics.kid));
  }

  private rabbitShadow(r: RabbitView) {
    const look = this.look;
    const foot = this.current.project(r.at.x, r.at.y, 0);
    const k = this.size.rabbit / SIZES.tactics.rabbit;
    if (r.pose === "flat") {
      softEllipse(this.ctx, foot, foot.scale * 1.7 * k, foot.scale * 0.55 * k, 0, look.shadow, look.night ? 0.45 : 0.3, 0.6);
      return;
    }
    if (r.lift > 0.05) {
      const fade = 1 / (1 + r.lift * 0.22);
      softEllipse(this.ctx, foot, foot.scale * 0.75 * fade * k, foot.scale * 0.3 * fade * k, 0, look.shadow, (look.night ? 0.55 : 0.4) * fade, 0.6);
      return;
    }
    const reach = ((1.3 * this.size.rabbit) / Math.tan(look.lightElevation)) * 0.8;
    const tip = this.current.project(r.at.x - look.lightGround.x * reach, r.at.y - look.lightGround.y * reach, 0);
    castShadow(this.ctx, look, foot, tip, foot.scale * 1.4 * k);
  }

  /** By night the kid's lantern throws a warm pool round their feet. */
  private lanternPool(kid: KidView) {
    const ground = this.current.project(kid.at.x, kid.at.y, 0);
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    softEllipse(ctx, { x: ground.x + kid.facing * ground.scale * 0.35, y: ground.y }, ground.scale * 2.1, ground.scale * 1.15, 0, "#ff9f45", 0.2 / (1 + kid.lift * 0.4), 0.95);
    ctx.restore();
  }

  private drawKid(kid: KidView, time: number, grip: KidPose["hands"] | null = null) {
    const ctx = this.ctx;
    const p = this.current.project(kid.at.x, kid.at.y, kid.lift);
    if (kid.pose === "hidden") {
      this.peekFromBurrow(p, time);
      return;
    }
    if (kid.pose === "hauled" && kid.lift > 0.05) motionLines(ctx, this.look, { x: p.x, y: p.y + p.scale * 1.1 * this.size.kid }, { x: p.x, y: p.y + p.scale * 0.15 * this.size.kid }, p.scale * 0.6 * this.size.kid, 1);
    ctx.save();
    ctx.translate(p.x, p.y);
    const s = p.scale * this.size.kid;
    ctx.scale((s * kid.facing) / Math.sqrt(kid.squash), s * kid.squash);
    // Running leans into the run; a dash throws the whole kid forward.
    const lean = kid.pose === "run" ? 0.22 : kid.pose === "dash" ? 0.42 : 0;
    if (lean) ctx.transform(1, 0, -lean, 1, 0, 0);
    drawKid(ctx, this.look, { ...kidPose(kid, time, grip), dress: this.theme.dress.kid });
    ctx.restore();
  }

  /** Lifeline: a ring on the ground under the kid and each rabbit, marking the one cell each stands on. */
  private figureRings(frame: SceneFrame) {
    const camera = this.current;
    const kid = frame.kid;
    if (kid && kid.lift < 0.05 && kid.pose !== "hidden") figureRing(this.ctx, camera.project(kid.at.x, kid.at.y, 0), this.look.kid.hat, this.look);
    for (const r of frame.rabbits) {
      if (r.lift > 0.1 || r.pose === "flat") continue;
      figureRing(this.ctx, camera.project(r.at.x, r.at.y, 0), r.kind ? dangerColor(this.look, r.kind) : this.look.rabbit.rage, this.look);
    }
  }

  /* ---------- Lifeline's friend and rope ---------- */

  /** Where the friend stands this frame, which way they face, their pose, and the rope from their gloves. */
  private placeFriend(lifeline: LifelineView, kid: KidView | null, time: number): FriendLayout {
    const view = lifeline.rescuer;
    const r = this.shape.rim + RIM_PATH;
    const foot = { x: Math.cos(view.angle) * r, y: Math.sin(view.angle) * r, z: this.shape.depth };
    // Facing the pit: from the front on the far side, from behind on the near side.
    const near = Math.sin(view.angle) < -0.2;
    const sideways = -Math.sin(view.angle) * view.heading;
    const facing: 1 | -1 = Math.abs(sideways) < 0.2 ? (Math.cos(view.angle) > 0 ? -1 : 1) : sideways > 0 ? 1 : -1;
    // Under reduced motion the friend's clock stops: poses change, but nothing sways, wobbles or windmills.
    const clock = view.still ? 0 : time;
    const pose = friendPose(view.still ? { ...view, age: view.pose === "relief" ? 1 : 0, stride: 0 } : view, near, clock);
    // The gloves in the world. The friend is drawn upright on the screen, so the gloves are found on screen and put back
    // in the world on the line of sight through them, at the height they would have if the friend stood up in the world.
    const grip = gripOf(pose);
    const standing = this.current.project(foot.x, foot.y, foot.z);
    const s = standing.scale * this.size.friend;
    const glovesUp = foot.z - (grip.y * this.size.friend) / Math.cos(this.current.spec.pitch);
    const hands = { ...this.current.toPlane(standing.x + grip.x * s * facing, standing.y + grip.y * s, glovesUp), z: glovesUp };
    const sway = view.still ? 0 : view.pose === "whoa" ? Math.sin(time * 9) * 1.4 : view.pose === "walk" ? Math.sin(view.stride * Math.PI * 2) * 0.35 : Math.sin(time * 1.3) * 0.15;
    const held = lifeline.rope.held && kid ? this.kidOnRope(kid, this.current.project(hands.x, hands.y, hands.z)) : null;
    const path = ropePath(this.shape, view.angle, hands, held ? { ...lifeline.rope, end: held.rope[0], lift: held.rope[0].z } : lifeline.rope, sway, held?.rope.slice(1));
    return { view, foot, pose, facing, near, runs: ropeRuns(this.current, this.shape, path), end: held ? null : (path[path.length - 1] ?? null), grip: held?.hands ?? null };
  }

  /**
   * The kid's grip on the held rope. The two mittens sit one behind the other on the line to the friend's
   * gloves, so the cord runs straight through both fists and pokes out a little past the second. Returns the
   * mittens in the kid's units, for the pose, and the cord through them as world points, for the rope. The
   * kid is drawn upright on the screen, so each point is found on screen first and put back in the world on
   * the line of sight through it, at the height it would have if the kid stood up in the world, but never
   * higher than a little over the rim, below the friend's gloves, so the rope runs down to the kid.
   */
  private kidOnRope(kid: KidView, gloves: Pt): { hands: KidPose["hands"]; rope: Point3[] } {
    const p = this.current.project(kid.at.x, kid.at.y, kid.lift);
    const s = p.scale * this.size.kid;
    const across = (s * kid.facing) / Math.sqrt(kid.squash);
    const down = s * kid.squash;
    const toward = { x: (gloves.x - p.x) / across - HAULED_GRIP.x, y: (gloves.y - p.y) / down - HAULED_GRIP.y };
    const length = Math.hypot(toward.x, toward.y) || 1;
    const along = (k: number) => ({ x: HAULED_GRIP.x + (toward.x / length) * k, y: HAULED_GRIP.y + (toward.y / length) * k });
    const lead = along(GRIP_SPREAD);
    const trail = along(-GRIP_SPREAD);
    const rise = this.size.kid / Math.cos(this.current.spec.pitch);
    const toWorld = (q: Pt): Point3 => {
      const z = Math.min(this.shape.depth + 1, kid.lift - q.y * rise);
      return { ...this.current.toPlane(p.x + q.x * across, p.y + q.y * down, z), z };
    };
    return {
      hands: toward.x < 0 ? { left: lead, right: trail } : { left: trail, right: lead },
      rope: [lead, trail, along(-GRIP_SPREAD - GRIP_TAIL)].map(toWorld),
    };
  }

  private drawRope(friend: FriendLayout, run: RopeRun, time: number) {
    drawRopeRun(this.ctx, this.look, this.current, run, 0.075);
    const last = run.points[run.points.length - 1];
    if (friend.end && last === friend.end) {
      const before = run.points[run.points.length - 2];
      ropeKnot(this.ctx, this.look, this.current.project(last.x, last.y, last.z), this.current.project(before.x, before.y, before.z), time);
    }
  }

  private drawFriend(friend: FriendLayout, time: number) {
    const ctx = this.ctx;
    const p = this.current.project(friend.foot.x, friend.foot.y, friend.foot.z);
    const look = this.look;
    softEllipse(ctx, { x: p.x, y: p.y + p.scale * 0.04 }, p.scale * 0.55, p.scale * 0.18, 0, look.shadow, look.night ? 0.5 : 0.34, 0.6);
    const s = p.scale * this.size.friend;
    const standThere = () => {
      ctx.translate(p.x, p.y);
      if (friend.view.pose === "relief") {
        // Flat on their back in the grass, from a sitting topple.
        const fall = Math.min(1, friend.view.age / 0.35);
        ctx.rotate(-friend.facing * fall * 1.42);
        ctx.translate(friend.facing * fall * p.scale * 0.15, 0);
      }
      ctx.scale(s * friend.facing, s);
    };
    ctx.save();
    standThere();
    drawRescuer(ctx, look, friend.pose, look.night);
    ctx.restore();
    const above = friend.runs.filter((run) => run.above);
    for (const run of above) this.drawRope(friend, run, time);
    if (above.length === 0) return;
    ctx.save();
    standThere();
    drawGlovesOverRope(ctx, look, friend.pose);
    ctx.restore();
  }

  /** By night the friend's lantern lights the turf round them and the edge of the pit below. */
  private friendLantern(friend: FriendLayout) {
    const ctx = this.ctx;
    const feet = this.current.project(friend.foot.x, friend.foot.y, friend.foot.z);
    const inward = { x: -Math.cos(friend.view.angle), y: -Math.sin(friend.view.angle) };
    const lip = this.current.project(friend.foot.x + inward.x * (RIM_PATH + 0.5), friend.foot.y + inward.y * (RIM_PATH + 0.5), this.shape.depth * 0.6);
    const below = this.current.project(friend.foot.x + inward.x * (RIM_PATH + 2.6), friend.foot.y + inward.y * (RIM_PATH + 2.6), 0);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    softEllipse(ctx, feet, feet.scale * 2.6, feet.scale * 1.3, 0, "#ff9f45", 0.24, 0.95);
    softEllipse(ctx, lip, lip.scale * 2.6, lip.scale * 1.7, 0, "#ff9f45", 0.22, 0.95);
    softEllipse(ctx, below, below.scale * 2.2, below.scale * 1.1, 0, "#ff9f45", 0.16, 0.95);
    ctx.restore();
  }

  /** The end page's picture of a squish: the rabbit flat as a rug and the kid standing on it, arms up. */
  private squishPicture(ctx: CanvasRenderingContext2D, ground: Pt, size: number, time: number) {
    const look = this.look;
    const u = size * 1.25;
    softEllipse(ctx, { x: ground.x, y: ground.y + u * 0.12 }, u * 2.3, u * 0.5, 0, look.ink, 0.16, 0.6);
    ctx.save();
    ctx.translate(ground.x, ground.y);
    ctx.scale(u, u * 0.82);
    drawFlatRabbit(ctx, look, 1, time);
    ctx.restore();
    circlingStars(ctx, look, { x: ground.x + u * 1.45, y: ground.y - u * 0.35 }, u * 0.45, time, 3);
    ctx.save();
    ctx.translate(ground.x - u * 0.2, ground.y - u * 0.05);
    ctx.scale(u * 0.95, u * 0.95);
    drawKid(ctx, look, { ...kidPose({ ...standingKid({ x: 0, y: 0 }), pose: "cheer", mood: "joy" }, time), dress: this.theme.dress.kid });
    ctx.restore();
  }

  /** Hiding: two eyes in the dark of the hole, blinking now and then. */
  private peekFromBurrow(p: ScreenSpot, time: number) {
    const ctx = this.ctx;
    const u = p.scale;
    const open = Math.sin(time * 0.9) > -0.92;
    ctx.save();
    for (const dx of [-0.09, 0.09]) {
      ctx.fillStyle = "#fffbe8";
      ctx.beginPath();
      ctx.ellipse(p.x + dx * u, p.y - u * 0.02, u * 0.06, open ? u * 0.05 : u * 0.01, 0, 0, Math.PI * 2);
      ctx.fill();
      if (open) {
        ctx.fillStyle = "#1a1210";
        ctx.beginPath();
        ctx.arc(p.x + dx * u + Math.sin(time * 0.7) * u * 0.015, p.y - u * 0.02, u * 0.025, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /** The look for one rabbit: Lifeline's Knight and Long-ear wear their own coats. */
  private rabbitLook(r: RabbitView): Look {
    if (r.kind === "knight") return { ...this.look, rabbit: { ...this.look.rabbit, ...this.look.coats.knight } };
    if (r.kind === "long-ear") return { ...this.look, rabbit: { ...this.look.rabbit, ...this.look.coats.longEar } };
    return this.look;
  }

  private drawRabbit(r: RabbitView, time: number) {
    const ctx = this.ctx;
    const look = this.rabbitLook(r);
    const ears = r.kind === "long-ear" ? 1.45 : 1;
    if (r.pose === "flat") {
      const p = this.current.project(r.at.x, r.at.y, 0);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.scale * this.size.rabbit * r.facing, p.scale * this.size.rabbit);
      drawFlatRabbit(ctx, look, r.flat, time);
      ctx.restore();
      return;
    }
    if (r.pose === "leap") {
      const p = this.current.project(r.at.x, r.at.y, r.lift + 0.55 * this.size.rabbit);
      const loom = 1 + r.lift * 0.045;
      const f = r.flight;
      const pitch = f < 0.5 ? -0.45 + 0.9 * f : (f - 0.5) * 1.2;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.scale * this.size.rabbit * loom * r.facing, p.scale * this.size.rabbit * loom);
      drawLeapingRabbit(ctx, look, { stretch: 1 + 0.32 * Math.sin(Math.PI * f), pitch, mouth: r.mouth, menace: r.menace, look: r.look, time, wearsHat: r.hat, ears, dress: this.theme.dress.rabbit });
      ctx.restore();
      return;
    }
    const p = this.current.project(r.at.x, r.at.y, r.lift);
    const loom = 1 + r.lift * 0.045;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.scale * this.size.rabbit * loom * r.facing, p.scale * this.size.rabbit * loom);
    const chewing = r.pose === "eat" ? Math.abs(Math.sin(time * 9)) * 0.3 : 0;
    drawRabbit(ctx, look, {
      ...RESTING,
      time,
      squash: r.squash,
      menace: r.pose === "eat" || r.pose === "stunned" ? 0 : r.menace,
      mouth: Math.max(r.mouth, chewing),
      earsBack: r.earsBack,
      look: r.look,
      // Blinks every few seconds; a stunned rabbit keeps its eyes screwed shut.
      blink: r.pose === "stunned" ? 1 : (time * 0.37 + r.at.x * 0.13) % 3.1 < 0.12 ? 1 : 0,
      nose: r.pose === "sit" ? Math.sin(time * 17 + r.at.y) * (Math.sin(time * 0.8) > 0.3 ? 1 : 0) : 0,
      wearsHat: r.hat,
      ears,
      dress: this.theme.dress.rabbit,
    });
    ctx.restore();
    if (r.pose === "eat") {
      const paws = this.current.project(r.at.x + 0.25 * r.facing, r.at.y - 0.05, 0.45 * this.size.rabbit);
      this.theme.props.carrot(ctx, look, paws, 1, -0.9 * r.facing);
    }
  }

  /** Lifeline's bobble hat, knocked off by a bonk and tumbling through the air. */
  private flyingHat(p: ScreenSpot, spin: number) {
    const ctx = this.ctx;
    const s = p.scale * this.size.kid;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(spin);
    ctx.scale(s, s);
    ctx.translate(0, 1.42);
    (this.theme.dress.kid?.hat ?? bobbleHat)(ctx, this.look);
    ctx.restore();
  }

  /** Dusk in Lifeline: the evening comes down over the pit as a warm, darkening wash. */
  private duskFalls(amount: number) {
    const ctx = this.ctx;
    const glow = ctx.createLinearGradient(0, 0, 0, this.height);
    glow.addColorStop(0, `rgb(60 30 90 / ${0.55 * amount})`);
    glow.addColorStop(0.55, `rgb(150 70 70 / ${0.35 * amount})`);
    glow.addColorStop(1, `rgb(20 12 40 / ${0.6 * amount})`);
    ctx.save();
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  /** After a crunch, in the dark: a small, satisfied word. */
  private burp(burp: { at: Spot; age: number }) {
    const ctx = this.ctx;
    const p = this.current.project(burp.at.x, burp.at.y, 1.6 * this.size.rabbit);
    const size = Math.max(18, p.scale * 0.55);
    ctx.save();
    ctx.globalAlpha = Math.min(1, burp.age * 3);
    ctx.font = `italic ${Math.round(size)}px ${this.fonts.book}`;
    ctx.textAlign = "center";
    ctx.fillStyle = this.look.night ? "#f1e8cf" : "#fbf4e3";
    ctx.fillText(BURP, p.x + p.scale * 0.6, p.y - burp.age * p.scale * 0.4);
    ctx.restore();
  }

  /** The crunch: the dark closes in on the rabbit like the end of a story. */
  private blackout(frame: SceneFrame) {
    const ctx = this.ctx;
    const r = frame.rabbits[0];
    const centre = r ? this.current.project(r.at.x, r.at.y, 0.6 * this.size.rabbit) : { x: this.width / 2, y: this.height / 2, scale: 40 };
    const reach = Math.hypot(this.width, this.height) * (1 - frame.effects.blackout) + centre.scale * 1.2 * (1 - frame.effects.blackout);
    ctx.save();
    ctx.fillStyle = this.look.night ? "#03040a" : "#1a1210";
    ctx.beginPath();
    ctx.rect(0, 0, this.width, this.height);
    ctx.arc(centre.x, centre.y, Math.max(0, reach), 0, Math.PI * 2, true);
    ctx.fill("evenodd");
    ctx.restore();
  }
}

const BURP = "burp.";

const zoomKey = (zoom: Zoom) => `${zoom.factor.toFixed(3)}/${zoom.focus.x.toFixed(2)},${zoom.focus.y.toFixed(2)}`;

/** The kid's body for each pose the play screens ask for; `grip` places the mittens on a held rope. */
function kidPose(kid: KidView, time: number, grip: KidPose["hands"] | null = null): KidPose {
  const base: KidPose = { ...STANDING, face: kid.mood, look: kid.look, time, hat: kid.hat };
  const sway = Math.sin(time * 2.2) * 0.015;
  switch (kid.pose) {
    case "step":
      return { ...base, hands: { left: { x: -0.36, y: -0.42 + Math.sin(time * 14) * 0.06 }, right: { x: 0.36, y: -0.42 - Math.sin(time * 14) * 0.06 } }, wind: { x: 0.5, y: 0.1 } };
    case "cower":
      return { ...base, hands: { left: { x: -0.4, y: -1.02 }, right: { x: 0.3, y: -1.2 } } };
    case "fall":
      return { ...base, hands: { left: { x: -0.5, y: -1.1 }, right: { x: 0.5, y: -1.15 } }, legs: "spread", wind: { x: 0.1, y: 1 } };
    case "sit":
      return { ...base, hands: { left: { x: -0.42, y: -0.62 }, right: { x: 0.5, y: -1.2 + Math.sin(time * 8) * 0.06 } }, legs: "sit", wind: { x: 0.25, y: 0.1 } };
    case "cheer":
      return { ...base, hands: { left: { x: -0.62, y: -1.62 + Math.sin(time * 6) * 0.05 }, right: { x: 0.64, y: -1.66 - Math.sin(time * 6) * 0.05 } }, wind: { x: 0.55, y: 0.1 } };
    case "run": {
      // Arms pumping against the legs, the scarf streaming behind.
      const stride = Math.sin(time * 13);
      return { ...base, legs: "run", stride, hands: { left: { x: -0.24 - stride * 0.2, y: -0.5 + stride * 0.14 }, right: { x: 0.3 + stride * 0.2, y: -0.5 - stride * 0.14 } }, wind: { x: -1, y: 0.35 } };
    }
    case "dash":
      return { ...base, legs: "dash", hands: { left: { x: -0.56, y: -0.5 }, right: { x: 0.48, y: -0.86 } }, wind: { x: -1.2, y: 0.4 } };
    case "hauled":
      // Both arms up, the mittens one behind the other on the rope; off the floor the knees bend and the legs dangle.
      return { ...base, hands: grip ?? { left: { x: HAULED_GRIP.x - GRIP_SPREAD, y: HAULED_GRIP.y }, right: { x: HAULED_GRIP.x + GRIP_SPREAD, y: HAULED_GRIP.y } }, armsUp: true, legs: kid.lift > 0.05 ? "dangle" : "stand", stride: Math.sin(time * 4), wind: { x: 0.15, y: -0.6 } };
    default:
      return { ...base, hands: { left: { x: -0.33, y: -0.36 + sway }, right: { x: 0.33, y: -0.36 - sway } } };
  }
}

/** The friend's body for each thing the play screens ask of them. */
function friendPose(view: RescuerView, back: boolean, time: number): RescuerPose {
  const base: RescuerPose = { ...FRIEND_STANDING, back, time };
  const t = view.age;
  switch (view.pose) {
    case "walk": {
      // A careful sideways shuffle: the leading boot steps out, the other follows it in.
      const phase = view.stride * Math.PI * 2;
      const lead = { x: 0.13 + Math.max(0, Math.sin(phase)) * 0.12, y: -Math.max(0, Math.sin(phase)) * 0.07 };
      const follow = { x: -0.13 + Math.max(0, -Math.sin(phase)) * 0.1, y: -Math.max(0, -Math.sin(phase)) * 0.05 };
      const bob = Math.abs(Math.sin(phase)) * 0.02;
      return { ...base, feet: { left: follow, right: lead }, hop: bob, lean: Math.sin(phase) * 0.04, look: { x: 0.2, y: 0.6 }, hands: { left: { x: -0.1, y: -0.98 + bob }, right: { x: 0.13, y: -1.0 - bob } } };
    }
    case "whoa": {
      // Arms windmilling (one flung high, one low), a boot kicked up, teetering back from the edge.
      const spin = time * 11;
      const circle = (centre: { x: number; y: number }, offset: number) => ({ x: centre.x + Math.cos(spin + offset) * 0.1, y: centre.y + Math.sin(spin + offset) * 0.1 });
      const teeter = Math.sin(time * 5) * 0.06;
      return {
        ...base,
        face: "whoa",
        look: { x: 0, y: -0.5 },
        lean: -0.2 + teeter,
        feet: { left: { x: -0.32, y: -0.3 }, right: { x: 0.08, y: 0 } },
        hands: { left: circle({ x: -0.58, y: -1.78 }, 0), right: circle({ x: 0.56, y: -1.02 }, Math.PI) },
        wind: { x: -0.6, y: 0.35 },
        wobble: true,
      };
    }
    case "yank": {
      // A startled jump back, the rope whipped up overhead.
      const jump = Math.sin(Math.PI * Math.min(1, t / 0.45)) * 0.28;
      return { ...base, face: "whoa", look: { x: 0, y: 0.7 }, hop: jump, hands: { left: { x: -0.16, y: -2.0 }, right: { x: 0.14, y: -2.08 } }, feet: { left: { x: -0.18, y: -jump * 0.3 }, right: { x: 0.16, y: 0 } }, wind: { x: 0.2, y: 0.5 } };
    }
    case "haul": {
      // Heels dug in, knees bent, hand over hand.
      const pull = Math.sin(time * 7);
      return { ...base, face: "strain", crouch: 0.75, lean: -0.08 + pull * 0.04, feet: { left: { x: -0.3, y: 0 }, right: { x: 0.3, y: 0 } }, hands: { left: { x: -0.06, y: -1.18 + pull * 0.14 }, right: { x: 0.08, y: -1.18 - pull * 0.14 } }, wind: { x: 0.3, y: 0 } };
    }
    case "relief":
      return { ...base, face: "joy", hands: { left: { x: -0.55, y: -1.5 }, right: { x: 0.58, y: -1.55 } }, feet: { left: { x: -0.2, y: -0.12 }, right: { x: 0.22, y: -0.05 } }, wind: { x: 0.4, y: 0 } };
    default: {
      // Now and then a peek over the edge, and a flinch back from it.
      const beat = t % 4.2;
      if (beat > 1.4 && beat < 2.4) return { ...base, face: "peek", crouch: 0.12, look: { x: 0, y: 1 }, hands: { left: { x: -0.1, y: -0.92 }, right: { x: 0.12, y: -0.94 } } };
      if (beat >= 2.4 && beat < 2.75) return { ...base, face: "whoa", hop: 0.04, look: { x: 0, y: -0.3 }, hands: { left: { x: -0.16, y: -1.22 }, right: { x: 0.14, y: -1.24 } } };
      const sway = Math.sin(time * 1.8) * 0.02;
      return { ...base, lean: sway, look: { x: Math.sin(time * 0.7) * 0.4, y: 0.4 } };
    }
  }
}
