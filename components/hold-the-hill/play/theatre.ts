import type { Battle, ShotRecord } from "@/lib/hold-the-hill/battle";
import { Diorama, type Lens } from "../scene/diorama";
import type { Theme } from "../scene/palette";
import { hillView, type HillView } from "../scene/view";
import { Camera, type CameraMode } from "./camera";
import { Director } from "./director";

/*
 * The battle on its stage: the diorama, the director that plays shots out
 * on it, the camera that frames it, and the scene's own clock. The game
 * steps it from the animation frame; the hero stage steps it by script to
 * an exact moment and holds it there.
 */
export class Theatre {
  readonly diorama: Diorama;
  readonly director: Director;
  /** Seconds on the scene's clock; it stops while the game is paused. */
  time = 0;
  theme: Theme = "light";
  reduced = false;
  showGuide = true;
  private view: HillView | null = null;
  private ratio = 1;
  private camera: Camera | null = null;
  /** The slingshot while it is drawn back: where the pull started and where the pointer is, in CSS pixels. */
  sling: { from: { x: number; y: number }; to: { x: number; y: number } } | null = null;

  constructor(
    seed: string,
    battle: Battle,
    private cameraMode: CameraMode,
  ) {
    this.diorama = new Diorama(seed);
    this.director = new Director(battle, this.diorama);
  }

  resize(width: number, height: number, ratio: number) {
    this.view = hillView(width, height);
    this.ratio = ratio;
    if (this.camera) this.camera.resize(this.view);
    else {
      this.camera = new Camera(this.view, this.cameraMode);
      this.camera.look(this.director.cue(this.time), this.director.field, this.reduced, true);
    }
  }

  get hillView() {
    return this.view;
  }

  setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    if (this.camera) this.camera.mode = mode;
  }

  step(seconds: number) {
    this.time += seconds;
    this.director.advance(this.time);
    this.diorama.bursts.advance(seconds);
    if (this.camera) {
      const cue = this.director.cue(this.time);
      this.camera.look(cue, this.director.field, this.reduced);
      this.camera.step(seconds, cue.kind === "flight");
    }
  }

  play(shot: ShotRecord, after: Battle, done: () => void) {
    this.director.play(shot, after, this.time, done);
  }

  newBattle(battle: Battle) {
    this.director.reset(battle, this.time);
  }

  /** A point on the screen (CSS pixels) as a point of the whole field's picture. */
  toField(x: number, y: number) {
    return this.camera ? this.camera.toField(x, y) : { x, y };
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (!this.view || !this.camera) return;
    const r = this.ratio;
    const lens: Lens = {
      world: this.camera.transform(r),
      sky: this.camera.parallax(r, 0.25),
      clouds: this.camera.parallax(r, 0.55),
      top: this.camera.toField(0, 0).y,
    };
    this.diorama.draw(ctx, this.view, r, this.director.frame(this.time, this.theme, this.reduced, this.showGuide), lens);
    if (this.sling) drawSling(ctx, this.sling, r, this.theme === "dark");
  }
}

/** The pull of the slingshot: a stretched band from where the drag began to the pointer, with the launch direction beyond. */
function drawSling(ctx: CanvasRenderingContext2D, sling: NonNullable<Theatre["sling"]>, ratio: number, night: boolean) {
  const { from, to } = sling;
  ctx.save();
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.lineCap = "round";
  ctx.strokeStyle = night ? "rgb(240 230 200 / 0.8)" : "rgb(60 40 30 / 0.75)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(from.x + (from.x - to.x) * 1.5, from.y + (from.y - to.y) * 1.5);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath();
  ctx.arc(to.x, to.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
