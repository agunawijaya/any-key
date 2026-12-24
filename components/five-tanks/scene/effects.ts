import { createRng, type Rng } from "@/lib/kit/rng";
import { CELL } from "@/lib/five-tanks/arenas";
import type { WorldEvent } from "@/lib/five-tanks/world";

/*
 * Everything that flares and drifts: the muzzle flash and its puff, the
 * spark of a glancing shell, brick dust, the dust a tank kicks up, the
 * explosion when a tank goes (flash, fireball, flying parts, the shock
 * ring) and the smoke and flame of the wreck afterwards. Each one is a
 * particle with a life; the lights they give at night are read off them.
 * Banners ("Bank shot!") pop up where something worth a cheer happened.
 */

type Ctx = CanvasRenderingContext2D;

type Kind = "smoke" | "fire" | "spark" | "dust" | "debris" | "flash" | "ring" | "muzzle" | "chip";

type Particle = {
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  total: number;
  size: number;
  spin: number;
  angle: number;
  color: string;
};

export type Light = { x: number; y: number; radius: number; strength: number; warm: boolean };

type Banner = { text: string; x: number; y: number; age: number; tone: "gold" | "red" | "white" };

const BANNER_LIFE = 1.6;

export class Effects {
  private particles: Particle[] = [];
  private banners: Banner[] = [];
  private rng: Rng;

  constructor(seed: string) {
    this.rng = createRng(`${seed}/effects`);
  }

  clear() {
    this.particles = [];
    this.banners = [];
  }

  private add(kind: Kind, x: number, y: number, options: Partial<Particle> = {}) {
    const life = options.life ?? 1;
    this.particles.push({ kind, x, y, vx: 0, vy: 0, size: 4, spin: 0, angle: 0, color: "#fff", ...options, life, total: life });
  }

  private spread(speed: number) {
    const a = this.rng.float() * Math.PI * 2;
    const v = speed * (0.3 + this.rng.float() * 0.7);
    return { vx: Math.cos(a) * v, vy: Math.sin(a) * v };
  }

  banner(text: string, x: number, y: number, tone: Banner["tone"] = "gold") {
    this.banners.push({ text, x, y, age: 0, tone });
  }

  /** Turns what happened this tick into flares, sparks and smoke. */
  onEvent(event: WorldEvent) {
    const r = this.rng;
    switch (event.kind) {
      case "fire": {
        this.add("muzzle", event.x, event.y, { life: 0.09, size: 16, angle: event.heading });
        for (let i = 0; i < 4; i++) this.add("smoke", event.x, event.y, { ...this.spread(30), life: 0.7 + r.float() * 0.5, size: 5 + r.float() * 4, color: "rgba(235, 228, 210, 0.55)" });
        break;
      }
      case "bounce":
        for (let i = 0; i < 9; i++) this.add("spark", event.x, event.y, { ...this.spread(260), life: 0.2 + r.float() * 0.25, size: 1.6, color: "#ffe9a8" });
        this.add("flash", event.x, event.y, { life: 0.1, size: 14, color: "#fff4cf" });
        break;
      case "brick-crack":
      case "brick-break": {
        const x = (event.col + 0.5) * CELL;
        const y = (event.row + 0.5) * CELL;
        const broken = event.kind === "brick-break";
        for (let i = 0; i < (broken ? 22 : 7); i++)
          this.add("chip", x + (r.float() - 0.5) * CELL * 0.6, y + (r.float() - 0.5) * CELL * 0.6, { ...this.spread(broken ? 180 : 90), life: 0.5 + r.float() * 0.4, size: 2 + r.float() * (broken ? 4 : 2), spin: (r.float() - 0.5) * 12, color: r.float() < 0.5 ? "#a8472f" : "#cf7458" });
        for (let i = 0; i < (broken ? 10 : 3); i++) this.add("dust", x, y, { ...this.spread(60), life: 1 + r.float(), size: 10 + r.float() * 12, color: "rgba(214, 170, 130, 0.5)" });
        break;
      }
      case "spent":
      case "wreck-hit":
        this.add("flash", event.x, event.y, { life: 0.12, size: 12, color: "#fff2c4" });
        for (let i = 0; i < 4; i++) this.add("dust", event.x, event.y, { ...this.spread(40), life: 0.6 + r.float() * 0.4, size: 6 + r.float() * 5, color: "rgba(200, 180, 140, 0.45)" });
        break;
      case "shells-meet":
        this.add("flash", event.x, event.y, { life: 0.22, size: 34, color: "#fff7dc" });
        this.add("ring", event.x, event.y, { life: 0.35, size: 40, color: "rgba(255, 245, 210, 0.8)" });
        for (let i = 0; i < 16; i++) this.add("spark", event.x, event.y, { ...this.spread(340), life: 0.3 + r.float() * 0.3, size: 1.8, color: "#ffd77a" });
        this.banner("Shell to shell!", event.x, event.y - 30, "white");
        break;
      case "destroyed":
        this.explosion(event.x, event.y);
        if (event.ownShell) this.banner("Return to sender!", event.x, event.y - 42, "red");
        else if (event.bankShot) this.banner("Bank shot!", event.x, event.y - 42, "gold");
        break;
      case "roll-in":
        for (let i = 0; i < 8; i++) this.add("dust", event.x, event.y, { ...this.spread(70), life: 0.9 + r.float() * 0.5, size: 10 + r.float() * 8, color: "rgba(220, 200, 160, 0.5)" });
        break;
      case "over":
        break;
    }
  }

  explosion(x: number, y: number) {
    const r = this.rng;
    this.add("flash", x, y, { life: 0.28, size: 90, color: "#fff3c8" });
    this.add("ring", x, y, { life: 0.5, size: 110, color: "rgba(255, 236, 190, 0.7)" });
    for (let i = 0; i < 26; i++) this.add("fire", x + (r.float() - 0.5) * 20, y + (r.float() - 0.5) * 20, { ...this.spread(150), life: 0.5 + r.float() * 0.6, size: 10 + r.float() * 16, color: "#ff9a3a" });
    for (let i = 0; i < 14; i++) this.add("debris", x, y, { ...this.spread(330), life: 0.7 + r.float() * 0.6, size: 2.5 + r.float() * 4, spin: (r.float() - 0.5) * 20, angle: r.float() * 6, color: r.float() < 0.5 ? "#2d2823" : "#5a5048" });
    for (let i = 0; i < 18; i++) this.add("smoke", x, y, { ...this.spread(70), life: 1.6 + r.float() * 1.6, size: 14 + r.float() * 16, color: "rgba(48, 42, 38, 0.6)" });
  }

  /** A burning wreck feeds smoke and flame while it burns. */
  burn(x: number, y: number, strength: number, dt: number) {
    const r = this.rng;
    if (r.float() < dt * 14 * strength) this.add("smoke", x + (r.float() - 0.5) * 16, y + (r.float() - 0.5) * 12, { vx: 14 + r.float() * 10, vy: -26 - r.float() * 14, life: 2 + r.float() * 1.4, size: 9 + r.float() * 8, color: "rgba(56, 50, 46, 0.5)" });
    if (r.float() < dt * 22 * strength) this.add("fire", x + (r.float() - 0.5) * 18, y + (r.float() - 0.5) * 14, { vx: (r.float() - 0.5) * 10, vy: -20 - r.float() * 20, life: 0.35 + r.float() * 0.3, size: 5 + r.float() * 6, color: "#ff9a3a" });
  }

  /** A puff of dust behind a tank on the move. */
  kick(x: number, y: number) {
    const r = this.rng;
    this.add("dust", x + (r.float() - 0.5) * 8, y + (r.float() - 0.5) * 8, { vx: (r.float() - 0.5) * 16, vy: (r.float() - 0.5) * 16, life: 0.7 + r.float() * 0.5, size: 5 + r.float() * 6, color: "rgba(214, 196, 150, 0.42)" });
  }

  step(dt: number) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const drag = p.kind === "debris" || p.kind === "chip" ? 2.6 : p.kind === "spark" ? 1.5 : 1.2;
      p.vx *= Math.exp(-drag * dt);
      p.vy *= Math.exp(-drag * dt);
      p.angle += p.spin * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const b of this.banners) b.age += dt;
    this.banners = this.banners.filter((b) => b.age < BANNER_LIFE);
  }

  /** The bright, short-lived things that should not be hidden by bushes or smoke. */
  draw(ctx: Ctx) {
    for (const p of this.particles) {
      const t = p.life / p.total;
      switch (p.kind) {
        case "smoke":
        case "dust": {
          const size = p.size * (1 + (1 - t) * 1.6);
          ctx.globalAlpha = t * 0.9;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case "fire": {
          const size = p.size * (0.4 + t * 0.8);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size);
          g.addColorStop(0, t > 0.5 ? "#fff3b0" : "#ffb347");
          g.addColorStop(0.5, t > 0.4 ? "#ff8a2a" : "#c4421c");
          g.addColorStop(1, "rgba(120, 30, 10, 0)");
          ctx.globalAlpha = Math.min(1, t * 1.6);
          ctx.fillStyle = g;
          ctx.fillRect(p.x - size, p.y - size, size * 2, size * 2);
          break;
        }
        case "spark":
          ctx.globalAlpha = t;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
          ctx.stroke();
          break;
        case "debris":
        case "chip":
          ctx.globalAlpha = Math.min(1, t * 3);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size, -p.size * 0.6, p.size * 2, p.size * 1.2);
          ctx.restore();
          break;
        case "flash": {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
          g.addColorStop(0, p.color);
          g.addColorStop(1, "rgba(255, 220, 150, 0)");
          ctx.globalAlpha = t;
          ctx.fillStyle = g;
          ctx.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
          break;
        }
        case "ring":
          ctx.globalAlpha = t * 0.8;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3 * t + 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - t * 0.85), 0, Math.PI * 2);
          ctx.stroke();
          break;
        case "muzzle": {
          ctx.globalAlpha = t;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          const g = ctx.createRadialGradient(4, 0, 0, 4, 0, p.size);
          g.addColorStop(0, "#fffbe0");
          g.addColorStop(0.4, "#ffc957");
          g.addColorStop(1, "rgba(255, 120, 30, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, -5);
          ctx.lineTo(p.size * 1.3, 0);
          ctx.lineTo(0, 5);
          ctx.arc(0, 0, 7, Math.PI / 2, -Math.PI / 2);
          ctx.fill();
          ctx.restore();
          break;
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  /** `family` is the display face's real name: a canvas cannot read the page's CSS variables. */
  drawBanners(ctx: Ctx, reduced: boolean, family: string) {
    for (const b of this.banners) {
      const pop = reduced ? 1 : Math.min(1, b.age / 0.12) * (1 + 0.2 * Math.max(0, 1 - b.age / 0.25));
      const fade = Math.min(1, (BANNER_LIFE - b.age) / 0.35);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(b.x, b.y - (reduced ? 0 : b.age * 14));
      ctx.rotate(-0.07);
      ctx.scale(pop, pop);
      ctx.font = `800 17px ${family}, system-ui, sans-serif`;
      const width = ctx.measureText(b.text.toUpperCase()).width + 24;
      ctx.fillStyle = "rgba(24, 20, 14, 0.9)";
      ctx.beginPath();
      ctx.roundRect(-width / 2, -15, width, 30, 15);
      ctx.fill();
      ctx.fillStyle = b.tone === "gold" ? "#ffd65a" : b.tone === "red" ? "#ff8a6a" : "#fff8e6";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(b.text.toUpperCase(), 0, 1);
      ctx.restore();
    }
  }

  /** The light each glowing particle gives off at night. */
  lights(): Light[] {
    const out: Light[] = [];
    for (const p of this.particles) {
      const t = p.life / p.total;
      if (p.kind === "flash") out.push({ x: p.x, y: p.y, radius: p.size * 2.2, strength: t, warm: true });
      else if (p.kind === "muzzle") out.push({ x: p.x, y: p.y, radius: 70, strength: t, warm: true });
      else if (p.kind === "fire" && t > 0.3) out.push({ x: p.x, y: p.y, radius: p.size * 3, strength: t * 0.5, warm: true });
    }
    return out;
  }
}
