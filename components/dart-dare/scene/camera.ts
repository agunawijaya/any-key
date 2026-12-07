/*
 * A pinhole camera for a hand-drawn 3D scene. World units are metres: x to
 * the right, y up, z away from the thrower. Everything in the booth is placed
 * in the world and projected here, so the follow camera can fly with the dart
 * and the whole scene keeps its depth.
 */

export type Vec3 = { x: number; y: number; z: number };

export const vec = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
export const add = (a: Vec3, b: Vec3): Vec3 => vec(a.x + b.x, a.y + b.y, a.z + b.z);
export const sub = (a: Vec3, b: Vec3): Vec3 => vec(a.x - b.x, a.y - b.y, a.z - b.z);
export const scale = (a: Vec3, s: number): Vec3 => vec(a.x * s, a.y * s, a.z * s);
export const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: Vec3, b: Vec3): Vec3 => vec(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const length = (a: Vec3) => Math.sqrt(dot(a, a));
export const normalize = (a: Vec3): Vec3 => scale(a, 1 / (length(a) || 1));
export const mix = (a: Vec3, b: Vec3, t: number): Vec3 => vec(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);

export type Projected = {
  x: number;
  y: number;
  /** Distance along the view direction; at or below `near` the point is behind the lens. */
  depth: number;
  /** Pixels per metre at this depth. */
  scale: number;
};

export class Camera {
  eye = vec(0, 1.5, 0);
  target = vec(0, 1.6, 3);
  /** Vertical field of view, radians. */
  fov = (50 * Math.PI) / 180;
  /** Turn of the horizon, radians: a little roll sells the follow shot. */
  roll = 0;
  width = 1280;
  height = 720;
  readonly near = 0.05;

  private forward = vec(0, 0, 1);
  private right = vec(1, 0, 0);
  private up = vec(0, 1, 0);
  private focal = 1;

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.update();
  }

  look(eye: Vec3, target: Vec3, fov = this.fov, roll = 0) {
    this.eye = eye;
    this.target = target;
    this.fov = fov;
    this.roll = roll;
    this.update();
  }

  update() {
    this.forward = normalize(sub(this.target, this.eye));
    const flatRight = normalize(cross(vec(0, 1, 0), this.forward));
    const flatUp = cross(this.forward, flatRight);
    const c = Math.cos(this.roll);
    const s = Math.sin(this.roll);
    this.right = add(scale(flatRight, c), scale(flatUp, s));
    this.up = add(scale(flatUp, c), scale(flatRight, -s));
    this.focal = this.height / 2 / Math.tan(this.fov / 2);
  }

  project(p: Vec3): Projected {
    const d = sub(p, this.eye);
    const depth = dot(d, this.forward);
    const safe = Math.max(depth, this.near);
    const k = this.focal / safe;
    return {
      x: this.width / 2 + dot(d, this.right) * k,
      y: this.height / 2 - dot(d, this.up) * k,
      depth,
      scale: k,
    };
  }

  /** Pixels per metre for something at this point. */
  pixelsPerMetre(p: Vec3) {
    return this.focal / Math.max(dot(sub(p, this.eye), this.forward), this.near);
  }
}

/**
 * Set the canvas transform so drawing in a plane's own 2D units lands on that
 * plane in perspective (the affine part, exact at the plane's centre and close
 * enough over a board's width).
 */
export function planeTransform(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  centre: Vec3,
  axisX: Vec3,
  axisY: Vec3,
  dpr: number,
) {
  const o = camera.project(centre);
  const px = camera.project(add(centre, axisX));
  const py = camera.project(add(centre, axisY));
  // Canvas y grows downwards; plane y grows upwards, hence the flipped second axis.
  ctx.setTransform(dpr * (px.x - o.x), dpr * (px.y - o.y), -dpr * (py.x - o.x), -dpr * (py.y - o.y), dpr * o.x, dpr * o.y);
}
