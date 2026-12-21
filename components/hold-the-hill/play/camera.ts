import type { Side } from "@/lib/hold-the-hill/battle";
import type { Cue } from "./director";
import { surfaceAt, type HillView } from "../scene/view";

/*
 * Where the picture looks. "Follow" frames the battery that is aiming,
 * large, with the hill it has to clear in view; rides along with the shell
 * over the top; holds on the impact; then comes back for the next gun.
 * "Field" keeps the whole field in view, the way the 1982 screen did.
 * Framings are in the whole field's own pixels: a centre and a zoom.
 */

export type CameraMode = "follow" | "field";

export type Framing = { x: number; y: number; zoom: number };

type FieldShape = { heights: ArrayLike<number>; bases: readonly [number, number]; shelves: readonly [number, number] };

/** No closer than this: the hill must never fill the screen. */
const MAX_ZOOM = 2.1;
const FLIGHT_ZOOM = 1.45;
const IMPACT_ZOOM = 1.9;

export class Camera {
  current: Framing;
  private target: Framing;

  constructor(
    private view: HillView,
    public mode: CameraMode,
  ) {
    this.current = whole(view);
    this.target = this.current;
  }

  resize(view: HillView) {
    this.view = view;
    this.current = clampFraming(this.current, view);
    this.target = clampFraming(this.target, view);
  }

  /** Points the camera at what the scene is doing; `snap` cuts straight there. */
  look(cue: Cue, field: FieldShape, reduced: boolean, snap = false) {
    const view = this.view;
    if (this.mode === "field") this.target = whole(view);
    else if (cue.kind === "aim") this.target = batteryFraming(view, field, cue.side);
    // With reduced motion the camera does not ride the shell: it cuts to the whole field while it flies.
    else if (cue.kind === "flight") this.target = reduced ? whole(view) : clampFraming({ x: view.x(cue.x), y: view.y(cue.y) + view.height * 0.08, zoom: FLIGHT_ZOOM }, view);
    else this.target = clampFraming({ x: view.x(cue.x), y: view.y(cue.y) - view.height * 0.12, zoom: IMPACT_ZOOM }, view);
    if (snap || reduced) this.current = this.target;
  }

  /** Eases towards the target: quicker while chasing a shell, gentler between framings. */
  step(seconds: number, chasing: boolean) {
    const k = 1 - Math.exp(-seconds * (chasing ? 5 : 2.6));
    const zoom = Math.exp(Math.log(this.current.zoom) + (Math.log(this.target.zoom) - Math.log(this.current.zoom)) * k);
    this.current = clampFraming({ x: this.current.x + (this.target.x - this.current.x) * k, y: this.current.y + (this.target.y - this.current.y) * k, zoom }, this.view);
  }

  /** The canvas transform that shows the current framing, in device pixels. */
  transform(ratio: number): [number, number, number, number, number, number] {
    const { x, y, zoom } = this.current;
    const s = ratio * zoom;
    return [s, 0, 0, s, ratio * (this.view.width / 2 - x * zoom), ratio * (this.view.height / 2 - y * zoom)];
  }

  /** The same, for a layer far behind the field that moves only `depth` as much (the sky and the far hills). */
  parallax(ratio: number, depth: number): [number, number, number, number, number, number] {
    const { x, y, zoom } = this.current;
    const z = 1 + (zoom - 1) * depth;
    const cx = this.view.width / 2 + (x - this.view.width / 2) * depth;
    const cy = this.view.height / 2 + (y - this.view.height / 2) * depth;
    const s = ratio * z;
    return [s, 0, 0, s, ratio * (this.view.width / 2 - cx * z), ratio * (this.view.height / 2 - cy * z)];
  }

  /** A point on screen (CSS pixels) in the whole field's pixels. */
  toField(screenX: number, screenY: number) {
    const { x, y, zoom } = this.current;
    return { x: (screenX - this.view.width / 2) / zoom + x, y: (screenY - this.view.height / 2) / zoom + y };
  }
}

const whole = (view: HillView): Framing => ({ x: view.width / 2, y: view.height / 2, zoom: 1 });

/**
 * A battery's framing: its camp and gun near the bottom on its own side,
 * the hill rising beyond it, as close as that allows.
 */
function batteryFraming(view: HillView, field: FieldShape, side: Side): Framing {
  const base = field.bases[side];
  const [leftShelf, rightShelf] = field.shelves;
  // From the battery's edge of the field to a little past the highest ground between the guns.
  let peak = side === 0 ? leftShelf : rightShelf;
  for (let c = Math.min(base, field.bases[1 - side]); c <= Math.max(base, field.bases[1 - side]); c++) if (surfaceAt(field.heights, c) > surfaceAt(field.heights, peak)) peak = c;
  const from = side === 0 ? 0 : Math.min(320, Math.max(peak - 12, base - 150));
  const to = side === 0 ? Math.max(0, Math.min(peak + 12, base + 150)) : 320;
  const ground = view.y(surfaceAt(field.heights, base));
  const top = view.y(surfaceAt(field.heights, peak)) - view.height * 0.12;
  const zoomAcross = view.width / Math.max(1, view.x(to) - view.x(from));
  const zoomUp = (view.height * 0.86) / Math.max(1, ground + view.height * 0.1 - top);
  const zoom = Math.max(1, Math.min(MAX_ZOOM, zoomAcross, zoomUp));
  // The battery sits about a quarter of the way up from the bottom of the frame.
  const y = ground - view.height / zoom / 2 + (view.height / zoom) * 0.24;
  return clampFraming({ x: (view.x(from) + view.x(to)) / 2, y, zoom }, view);
}

/** Keeps a framing inside the painted field. */
function clampFraming(framing: Framing, view: HillView): Framing {
  const zoom = Math.max(1, Math.min(MAX_ZOOM, framing.zoom));
  const halfW = view.width / zoom / 2;
  const halfH = view.height / zoom / 2;
  return {
    zoom,
    x: Math.max(halfW, Math.min(view.width - halfW, framing.x)),
    y: Math.max(halfH, Math.min(view.height - halfH, framing.y)),
  };
}
