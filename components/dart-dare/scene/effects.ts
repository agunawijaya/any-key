import type { Rng } from "@/lib/kit/rng";
import { add, scale, vec, type Camera, type Vec3 } from "./camera";

/*
 * Celebrations that any venue can call on: paper confetti, fireworks,
 * streamers and balloons. Everything lives in world space so it sits in the
 * scene with the right depth and keeps its place when the canvas resizes.
 * Spawners take a seeded stream, so a hero frame is the same every time.
 */

type Confetti = { p: Vec3; v: Vec3; tilt: number; tiltRate: number; turn: number; turnRate: number; colour: string; size: number; age: number; life: number };
type Spark = { p: Vec3; v: Vec3; trail: Vec3[]; colour: string; age: number; life: number; size: number; drag: number; twinkle: boolean };
type Rocket = { p: Vec3; v: Vec3; colour: string; second: string; age: number; fuse: number; shape: "peony" | "ring" | "willow" };
type Streamer = { p: Vec3; v: Vec3; phase: number; colour: string; age: number; life: number; curl: number };
type Balloon = { p: Vec3; v: Vec3; phase: number; colour: string; radius: number; age: number; life: number };

const GRAVITY = 9.8;

export class Effects {
  private confetti: Confetti[] = [];
  private sparks: Spark[] = [];
  private rockets: Rocket[] = [];
  private streamers: Streamer[] = [];
  private balloons: Balloon[] = [];
  /** The sky lighting up for a moment where a shell bursts. */
  private flashes: { p: Vec3; colour: string; age: number }[] = [];

  get busy() {
    return this.confetti.length + this.sparks.length + this.rockets.length + this.streamers.length + this.balloons.length > 0;
  }

  clear() {
    this.confetti = [];
    this.sparks = [];
    this.rockets = [];
    this.streamers = [];
    this.balloons = [];
    this.flashes = [];
  }

  /** A burst of paper squares from a point, thrown mostly up and towards the thrower. */
  confettiBurst(origin: Vec3, rng: Rng, colours: readonly string[], count = 140, power = 1) {
    for (let i = 0; i < count; i++) {
      const a = rng.float() * Math.PI * 2;
      const lift = 1.2 + rng.float() * 2.6;
      const out = (0.6 + rng.float() * 1.8) * power;
      this.confetti.push({
        p: add(origin, vec((rng.float() - 0.5) * 0.1, (rng.float() - 0.5) * 0.1, -0.02)),
        v: vec(Math.cos(a) * out, lift * power + Math.sin(a) * out * 0.6, -(0.4 + rng.float() * 1.6) * power),
        tilt: rng.float() * Math.PI * 2,
        tiltRate: (rng.float() - 0.5) * 22,
        turn: rng.float() * Math.PI * 2,
        turnRate: (rng.float() - 0.5) * 8,
        colour: rng.pick(colours),
        size: 0.05 + rng.float() * 0.04,
        age: 0,
        life: 2.6 + rng.float() * 1.8,
      });
    }
  }

  /** Paper raining down across a wide area, for a win by day. */
  confettiRain(centre: Vec3, width: number, rng: Rng, colours: readonly string[], count = 160) {
    for (let i = 0; i < count; i++) {
      this.confetti.push({
        p: add(centre, vec((rng.float() - 0.5) * width, rng.float() * 1.6, (rng.float() - 0.5) * width * 0.8)),
        v: vec((rng.float() - 0.5) * 0.4, -0.2 - rng.float() * 0.5, 0),
        tilt: rng.float() * Math.PI * 2,
        tiltRate: (rng.float() - 0.5) * 16,
        turn: rng.float() * Math.PI * 2,
        turnRate: (rng.float() - 0.5) * 5,
        colour: rng.pick(colours),
        size: 0.05 + rng.float() * 0.035,
        age: -rng.float() * 1.5,
        life: 5 + rng.float() * 2,
      });
    }
  }

  /** A rocket from somewhere below the sky that bursts at `burstAt` seconds. */
  launch(from: Vec3, to: Vec3, rng: Rng, colour: string, second: string, delay = 0) {
    const fuse = 0.9 + rng.float() * 0.5;
    const shapes: Rocket["shape"][] = ["peony", "ring", "willow"];
    this.rockets.push({
      p: from,
      v: scale(add(to, scale(from, -1)), 1 / fuse),
      colour,
      second,
      age: -delay,
      fuse,
      shape: rng.pick(shapes),
    });
  }

  /** Streamers fluttering down from above the booth. */
  streamerFall(centre: Vec3, width: number, rng: Rng, colours: readonly string[], count = 26) {
    for (let i = 0; i < count; i++) {
      this.streamers.push({
        p: add(centre, vec((rng.float() - 0.5) * width, rng.float() * 1.2, (rng.float() - 0.5) * 1.6)),
        v: vec((rng.float() - 0.5) * 0.3, -0.35 - rng.float() * 0.35, 0),
        phase: rng.float() * Math.PI * 2,
        colour: rng.pick(colours),
        age: -rng.float() * 0.8,
        life: 7,
        curl: 0.7 + rng.float() * 0.8,
      });
    }
  }

  /** Balloons let go below the frame, rising past the booth. */
  balloonRelease(centre: Vec3, width: number, rng: Rng, colours: readonly string[], count = 14) {
    for (let i = 0; i < count; i++) {
      this.balloons.push({
        p: add(centre, vec((rng.float() - 0.5) * width, -rng.float() * 1.4, (rng.float() - 0.5) * 1.8)),
        v: vec((rng.float() - 0.5) * 0.15, 0.55 + rng.float() * 0.35, 0),
        phase: rng.float() * Math.PI * 2,
        colour: rng.pick(colours),
        radius: 0.12 + rng.float() * 0.06,
        age: -rng.float() * 1.2,
        life: 9,
      });
    }
  }

  step(dt: number, rng: Rng) {
    for (const c of this.confetti) {
      c.age += dt;
      if (c.age < 0) continue;
      // Paper falls at a terminal speed and flutters sideways as it turns.
      c.v.y = Math.max(c.v.y - GRAVITY * 0.55 * dt, -0.7);
      c.v.x *= 1 - 1.6 * dt;
      c.v.z *= 1 - 1.6 * dt;
      c.p = add(c.p, scale(add(c.v, vec(Math.sin(c.tilt) * 0.25, 0, Math.cos(c.turn) * 0.1)), dt));
      c.tilt += c.tiltRate * dt;
      c.turn += c.turnRate * dt;
    }
    this.confetti = this.confetti.filter((c) => c.age < c.life);

    for (const r of this.rockets) {
      r.age += dt;
      if (r.age < 0) continue;
      r.p = add(r.p, scale(r.v, dt));
      if (rng.float() < 0.7) this.sparks.push({ p: r.p, v: vec((rng.float() - 0.5) * 0.6, -1.5, 0), trail: [], colour: "#ffd9a0", age: 0, life: 0.35, size: 0.05, drag: 2, twinkle: false });
      if (r.age >= r.fuse) this.burst(r, rng);
    }
    this.rockets = this.rockets.filter((r) => r.age < r.fuse);

    for (const f of this.flashes) f.age += dt;
    this.flashes = this.flashes.filter((f) => f.age < 0.8);
    for (const s of this.sparks) {
      s.age += dt;
      s.trail.unshift(s.p);
      if (s.trail.length > 7) s.trail.pop();
      s.v = scale(s.v, 1 - s.drag * dt);
      s.v.y -= GRAVITY * 0.25 * dt;
      s.p = add(s.p, scale(s.v, dt));
    }
    this.sparks = this.sparks.filter((s) => s.age < s.life);

    for (const s of this.streamers) {
      s.age += dt;
      if (s.age < 0) continue;
      s.p = add(s.p, scale(add(s.v, vec(Math.sin(s.age * 1.3 + s.phase) * 0.2, 0, 0)), dt));
    }
    this.streamers = this.streamers.filter((s) => s.age < s.life);

    for (const b of this.balloons) {
      b.age += dt;
      if (b.age < 0) continue;
      b.p = add(b.p, scale(add(b.v, vec(Math.sin(b.age * 1.1 + b.phase) * 0.12, 0, 0)), dt));
    }
    this.balloons = this.balloons.filter((b) => b.age < b.life);
  }

  private burst(rocket: Rocket, rng: Rng) {
    this.flashes.push({ p: rocket.p, colour: rocket.colour, age: 0 });
    const count = rocket.shape === "willow" ? 90 : 120;
    for (let i = 0; i < count; i++) {
      // Even points on a sphere, then flattened for a ring.
      const y = 1 - (2 * (i + 0.5)) / count;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.399963 + rng.float() * 0.2;
      let dir = vec(Math.cos(a) * r, y, Math.sin(a) * r);
      if (rocket.shape === "ring") dir = vec(Math.cos(a), Math.sin(a) * 0.35, Math.sin(a) * 0.9);
      const speed = (rocket.shape === "willow" ? 15 : 24) * (0.85 + rng.float() * 0.3);
      this.sparks.push({
        p: rocket.p,
        v: scale(dir, speed),
        trail: [],
        colour: i % 3 === 0 ? rocket.second : rocket.colour,
        age: 0,
        life: rocket.shape === "willow" ? 2.6 : 1.6 + rng.float() * 0.5,
        size: rocket.shape === "willow" ? 0.22 : 0.26,
        drag: rocket.shape === "willow" ? 0.8 : 1.25,
        twinkle: rocket.shape !== "ring" && rng.float() < 0.4,
      });
    }
  }

  /** Fireworks go behind the booth (they are far away); the rest in front of it. */
  paintSky(ctx: CanvasRenderingContext2D, camera: Camera, time: number) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (const f of this.flashes) {
      const c = camera.project(f.p);
      if (c.depth <= camera.near) continue;
      const r = 26 * c.scale;
      const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r);
      glow.addColorStop(0, withAlphaHex(f.colour, 0.35 * (1 - f.age / 0.8)));
      glow.addColorStop(1, withAlphaHex(f.colour, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    }
    for (const s of this.sparks) {
      const fade = 1 - s.age / s.life;
      if (s.twinkle && Math.sin(time * 60 + s.p.x * 50) < -0.2 && s.age > s.life * 0.5) continue;
      const head = camera.project(s.p);
      if (head.depth <= camera.near) continue;
      const width = Math.max(0.8, s.size * head.scale);
      ctx.strokeStyle = s.colour;
      ctx.globalAlpha = fade * 0.9;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(head.x, head.y);
      for (const p of s.trail) {
        const q = camera.project(p);
        ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
      ctx.globalAlpha = fade;
      ctx.fillStyle = "#fff8ea";
      ctx.beginPath();
      ctx.arc(head.x, head.y, width * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const r of this.rockets) {
      if (r.age < 0) continue;
      const p = camera.project(r.p);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#fff1cf";
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.5, 0.08 * p.scale), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  paintNear(ctx: CanvasRenderingContext2D, camera: Camera, dark: boolean) {
    this.paintBalloons(ctx, camera, dark);
    this.paintStreamers(ctx, camera, dark);
    this.paintConfetti(ctx, camera, dark);
  }

  private paintConfetti(ctx: CanvasRenderingContext2D, camera: Camera, dark: boolean) {
    for (const c of this.confetti) {
      if (c.age < 0) continue;
      const p = camera.project(c.p);
      if (p.depth <= camera.near) continue;
      const size = c.size * p.scale;
      const flip = Math.cos(c.tilt);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(c.turn);
      ctx.scale(1, Math.max(0.08, Math.abs(flip)));
      ctx.globalAlpha = Math.min(1, (c.life - c.age) * 1.5);
      ctx.fillStyle = c.colour;
      ctx.fillRect(-size / 2, -size * 0.35, size, size * 0.7);
      // The back of the paper is paler; in the dark it catches the light as it turns.
      if (flip < 0) {
        ctx.fillStyle = dark ? "rgba(255,230,180,0.35)" : "rgba(255,255,255,0.45)";
        ctx.fillRect(-size / 2, -size * 0.35, size, size * 0.7);
      }
      ctx.restore();
    }
  }

  private paintStreamers(ctx: CanvasRenderingContext2D, camera: Camera, dark: boolean) {
    ctx.lineCap = "round";
    for (const s of this.streamers) {
      if (s.age < 0) continue;
      const links = 18;
      let prev = camera.project(s.p);
      for (let k = 1; k <= links; k++) {
        const twist = s.phase + k * 0.55 * s.curl + s.age * 2.2;
        const point = add(s.p, vec(Math.sin(twist) * 0.07, k * 0.045, Math.cos(twist) * 0.05));
        const q = camera.project(point);
        if (q.depth <= camera.near) break;
        // The ribbon is wide when its face is to us and thin when it turns edge-on.
        const face = Math.abs(Math.cos(twist));
        ctx.strokeStyle = s.colour;
        ctx.globalAlpha = Math.min(1, (s.life - s.age) * 0.8);
        ctx.lineWidth = Math.max(0.6, 0.028 * q.scale * (0.25 + face * 0.75));
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
        if (face > 0.85 && !dark) {
          ctx.strokeStyle = "rgba(255,255,255,0.35)";
          ctx.lineWidth *= 0.35;
          ctx.stroke();
        }
        prev = q;
      }
    }
    ctx.globalAlpha = 1;
  }

  private paintBalloons(ctx: CanvasRenderingContext2D, camera: Camera, dark: boolean) {
    const order = [...this.balloons].filter((b) => b.age >= 0).sort((a, b) => b.p.z - a.p.z);
    for (const b of order) {
      const p = camera.project(b.p);
      if (p.depth <= camera.near) continue;
      const r = b.radius * p.scale;
      const sway = Math.sin(b.age * 1.1 + b.phase) * 0.15;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(sway);
      // The string first, wandering down.
      ctx.strokeStyle = dark ? "rgba(230,220,200,0.5)" : "rgba(80,70,60,0.55)";
      ctx.lineWidth = Math.max(0.6, r * 0.03);
      ctx.beginPath();
      ctx.moveTo(0, r * 1.15);
      for (let k = 1; k <= 8; k++) ctx.lineTo(Math.sin(k * 0.9 + b.age * 2 + b.phase) * r * 0.12, r * 1.15 + k * r * 0.32);
      ctx.stroke();
      const body = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.2);
      body.addColorStop(0, "rgba(255,255,255,0.85)");
      body.addColorStop(0.25, b.colour);
      body.addColorStop(1, shade(b.colour, -0.35));
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.86, r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shade(b.colour, -0.25);
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, r * 1.0);
      ctx.lineTo(r * 0.1, r * 1.0);
      ctx.lineTo(0, r * 1.15);
      ctx.fill();
      ctx.restore();
    }
  }
}

function withAlphaHex(hex: string, alpha: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, alpha)})`;
}

/** Darken (negative) or lighten (positive) a #rrggbb colour. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const channel = (c: number) => Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount);
  const r = channel((n >> 16) & 255);
  const g = channel((n >> 8) & 255);
  const b = channel(n & 255);
  return `rgb(${r},${g},${b})`;
}
