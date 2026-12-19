"use client";

import { useEffect, useRef, useState } from "react";
import { createRng } from "@/lib/kit/rng";
import {
  ARENA_TICK,
  CAPE_X,
  gathering,
  idealSweep,
  newPass,
  newTruth,
  paceFor,
  stepPass,
  stepTruth,
  truthWindow,
  type ArenaPass,
  type PassReport,
  type Truth,
} from "@/lib/sol-y-sombra/arena";
import { Corrida } from "@/lib/sol-y-sombra/corrida";
import type { MoveId } from "@/lib/sol-y-sombra/rules";
import { meterTotal } from "@/lib/sol-y-sombra/verdict";
import styles from "./ArenaPrototype.module.css";

/*
 * The Arena's feel prototype: the pass in real time, seen from just behind
 * the matador, drawn plainly so the timing can be judged before the 3D
 * style carries it. Hold the mouse button or Space to show the cape, move
 * the mouse or press the arrow keys to place it, let go to sweep. 1, 2, 3
 * pick the move, A the assist ring, S the slower speed, T the moment of
 * truth. Each pass goes through the corrida's own makePass with the
 * pass's timing, so the meter is Classic's.
 */

const PASSES = 8;
const MOVE_KEYS: Record<string, MoveId> = { "1": "veronica", "2": "outside", "3": "swirl" };

type Look = { sky: string; sand: string; far: string; barrier: string; bull: string; horn: string; cape: string; braid: string; suit: string; ink: string; soft: string; gold: string; good: string; bad: string };
const LIGHT: Look = { sky: "#f1e2bf", sand: "#e3b25e", far: "#c99248", barrier: "#a3241c", bull: "#231b17", horn: "#efe3c8", cape: "#c62a22", braid: "#e2a93a", suit: "#223a6e", ink: "#2a1a10", soft: "#6b4c30", gold: "#8a5a00", good: "#1f6b3a", bad: "#9b1c16" };
const DARK: Look = { sky: "#141a36", sand: "#9a6a36", far: "#6e4a28", barrier: "#6e1712", bull: "#0d0a0c", horn: "#d9cdb2", cape: "#d8382d", braid: "#f0c060", suit: "#5a78c0", ink: "#f3e6cc", soft: "#c8b28c", gold: "#ffcf6a", good: "#8fe0a6", bad: "#ff9a8a" };

type Game = {
  corrida: Corrida;
  pass: ArenaPass;
  number: number;
  move: MoveId;
  last: PassReport | null;
  lastOutcome: string;
  pause: number;
  truth: Truth | null;
  truthPressed: boolean;
  ended: string | null;
};

const readDark = () => document.documentElement.dataset.theme === "dark";

export function ArenaPrototype() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [assist, setAssist] = useState(true);
  const [slow, setSlow] = useState(false);
  const options = useRef({ assist, slow });
  useEffect(() => {
    options.current = { assist, slow };
  }, [assist, slow]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const rng = createRng(`arena-${Date.now()}`);
    const rand = () => rng.float();
    const input = { holding: false, aim: -0.45, keyHold: false, pointerHold: false, left: false, right: false };
    let dark = readDark();
    const theme = new MutationObserver(() => (dark = readDark()));
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const fresh = (): Game => ({ corrida: new Corrida(`arena-${Math.floor(rand() * 1e9)}`), pass: newPass("veronica", paceFor(1, options.current.slow), rand), number: 1, move: "veronica", last: null, lastOutcome: "", pause: 0, truth: null, truthPressed: false, ended: null });
    let game = fresh();

    const nextPass = () => {
      game.number += 1;
      if (game.number > PASSES) return beginTruth();
      game.pass = newPass(game.move, paceFor(game.number, options.current.slow), rand);
    };
    const beginTruth = () => {
      if (game.corrida.phase === "pass") game.corrida.beginTruth();
      game.truth = newTruth(rand);
    };

    /* ---------- Input: read the moment it happens, used by the very next tick and frame ---------- */
    const aimFromPointer = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      input.aim = Math.max(-1, Math.min(1, (e.clientX - box.left - box.width / 2) / (box.width * 0.28)));
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      aimFromPointer(e);
      input.pointerHold = true;
      if (game.truth) game.truthPressed = true;
    };
    const onPointerUp = () => (input.pointerHold = false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Space") {
        e.preventDefault();
        input.keyHold = true;
        if (game.truth) game.truthPressed = true;
      } else if (e.code === "ArrowLeft") input.left = true;
      else if (e.code === "ArrowRight") input.right = true;
      else if (MOVE_KEYS[e.key] && game.pass.phase === "waiting") {
        game.move = MOVE_KEYS[e.key];
        game.pass = newPass(game.move, paceFor(game.number, options.current.slow), rand);
      } else if (e.key === "a" || e.key === "A") setAssist((v) => !v);
      else if (e.key === "s" || e.key === "S") setSlow((v) => !v);
      else if ((e.key === "t" || e.key === "T") && !game.truth && game.corrida.phase === "pass") beginTruth();
      else if ((e.key === "r" || e.key === "R") && game.ended) game = fresh();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") input.keyHold = false;
      else if (e.code === "ArrowLeft") input.left = false;
      else if (e.code === "ArrowRight") input.right = false;
    };
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", aimFromPointer);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    /* ---------- The fixed-tick game ---------- */
    const tick = () => {
      if (input.left) input.aim = Math.max(-1, input.aim - 1.8 * ARENA_TICK);
      if (input.right) input.aim = Math.min(1, input.aim + 1.8 * ARENA_TICK);
      input.holding = input.keyHold || input.pointerHold;
      if (game.ended) return;
      if (game.truth) {
        stepTruth(game.truth, game.truthPressed);
        game.truthPressed = false;
        if (game.truth.step === "done") {
          const result = game.corrida.tryFinish("over-the-horns", game.truth.timing ?? 1);
          game.lastOutcome = result.outcome === "rests" ? "The bull rests." : result.outcome === "gored" ? "Gored on the finish." : "A miss.";
          if (game.corrida.phase === "down") game.corrida.carryOn();
          if (game.corrida.phase === "truth") game.truth = newTruth(rand);
          else game.truth = null;
          if (game.corrida.phase === "verdict") game.ended = verdictLine(game.corrida);
        }
        return;
      }
      if (game.pause > 0) {
        game.pause -= ARENA_TICK;
        if (game.pause <= 0) nextPass();
        return;
      }
      stepPass(game.pass, input);
      const report = game.pass.report;
      if (report) {
        const result = game.corrida.makePass(report.move, report.timing, report.nerve);
        game.last = report;
        game.lastOutcome = result.outcome === "gored" ? (result.serious ? "Gored, badly." : "Gored. Back on your feet.") : result.outcome === "close" ? "A close call." : "Clean.";
        if (game.corrida.phase === "down") game.corrida.carryOn();
        if (game.corrida.phase === "verdict") game.ended = verdictLine(game.corrida);
        game.pause = 1.3;
      }
    };

    /* ---------- Drawing ---------- */
    let width = 0;
    let height = 0;
    const measure = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    measure();
    const sizing = new ResizeObserver(measure);
    sizing.observe(canvas);

    // A camera 7 m behind the matador and 3.4 m up, looking down the pass over his shoulder.
    const project = (x: number, z: number, y = 0) => {
      const depth = x + 7;
      const f = height * 1.25;
      return { x: width / 2 + (z * f) / depth, y: height * 0.22 + ((3.4 - y) * f) / depth, s: f / depth };
    };

    const draw = () => {
      const l = dark ? DARK : LIGHT;
      const p = game.pass;
      ctx.fillStyle = l.sky;
      ctx.fillRect(0, 0, width, height);
      const horizon = project(40, 0).y;
      const sand = ctx.createLinearGradient(0, horizon, 0, height);
      sand.addColorStop(0, l.far);
      sand.addColorStop(1, l.sand);
      ctx.fillStyle = sand;
      ctx.fillRect(0, horizon, width, height - horizon);
      const top = project(16, 0, 1.35).y;
      ctx.fillStyle = l.barrier;
      ctx.fillRect(0, top, width, horizon - top);

      // The assist ring: where the horns will cross the cape, drawing in as the moment comes.
      const ideal = idealSweep(p);
      if (options.current.assist && !game.truth && (p.phase === "charging" || p.phase === "committed")) {
        const at = project(CAPE_X, p.aimZ);
        const left = ideal === null ? 1 : Math.max(0, ideal - p.time);
        const r = at.s * (0.35 + Math.min(1.4, left * 2.2));
        ctx.strokeStyle = ideal !== null && Math.abs(left) < p.pace.window ? l.good : l.gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(at.x, at.y, r, r * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // The bull, far to near; gone once it is past the camera.
      if (p.bull.x > -5.5) drawBull(ctx, l, p, project);

      // The matador from behind, and the cape held out (or swept away to the side it was held).
      const m = project(0, 0);
      const side = p.cape.z < 0 ? -1 : 1;
      const capeZ = p.cape.z + side * p.cape.sweep * 1.6;
      if (p.cape.out || p.cape.sweep > 0) {
        const c = project(CAPE_X, capeZ, 1.15 + p.cape.sweep * 0.4);
        const w = c.s * 1.15;
        const h = c.s * 0.95 * (1 - p.cape.sweep * 0.5);
        ctx.fillStyle = l.cape;
        ctx.fillRect(c.x - w / 2, c.y, w, h);
        ctx.strokeStyle = l.braid;
        ctx.lineWidth = 2;
        ctx.strokeRect(c.x - w / 2, c.y, w, h);
      }
      ctx.fillStyle = l.suit;
      ctx.fillRect(m.x - m.s * 0.2, m.y - m.s * 1.55, m.s * 0.4, m.s * 0.85);
      ctx.fillRect(m.x - m.s * 0.16, m.y - m.s * 0.7, m.s * 0.12, m.s * 0.7);
      ctx.fillRect(m.x + m.s * 0.04, m.y - m.s * 0.7, m.s * 0.12, m.s * 0.7);
      ctx.beginPath();
      ctx.arc(m.x, m.y - m.s * 1.7, m.s * 0.13, 0, Math.PI * 2);
      ctx.fill();

      drawHud(ctx, l, game, width, height, options.current);
    };

    let raf = 0;
    let last = performance.now();
    let carry = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      carry += Math.min(0.1, (now - last) / 1000);
      last = now;
      while (carry >= ARENA_TICK) {
        tick();
        carry -= ARENA_TICK;
      }
      // The cape follows the hand this very frame, between ticks too.
      if (!game.pass.sweptAt && !game.truth) game.pass.cape.out = input.keyHold || input.pointerHold;
      draw();
    };
    raf = requestAnimationFrame(loop);
    (window as unknown as { __arena?: () => Game }).__arena = () => game;
    return () => {
      cancelAnimationFrame(raf);
      sizing.disconnect();
      theme.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", aimFromPointer);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  return (
    <div className={styles.stage}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label="The Arena prototype: hold to show the cape, move to place it, let go to sweep" />
    </div>
  );
}

type Project = (x: number, z: number, y?: number) => { x: number; y: number; s: number };

/** The bull's body, and the head that drops as it commits, horns up. */
function drawBull(ctx: CanvasRenderingContext2D, l: Look, p: ArenaPass, project: Project) {
  const bull = project(p.bull.x + 1.1, p.bull.z);
  const head = project(p.bull.x, p.bull.z, 1.05 - 0.55 * p.headDrop);
  ctx.fillStyle = l.bull;
  ctx.beginPath();
  ctx.ellipse(bull.x, bull.y - bull.s * 0.95, bull.s * 0.55, bull.s * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(head.x, head.y, head.s * 0.22, head.s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = l.horn;
  ctx.lineWidth = Math.max(2, head.s * 0.05);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(head.x + side * head.s * 0.15, head.y - head.s * 0.18);
    ctx.quadraticCurveTo(head.x + side * head.s * 0.45, head.y - head.s * 0.2, head.x + side * head.s * 0.38, head.y - head.s * 0.5);
    ctx.stroke();
  }
}

function verdictLine(c: Corrida) {
  const v = c.decide();
  const names = ["Silence", "Applause", "One ear", "Carried out on shoulders"];
  return `${names[v.tier]} · the crowd's meter ${v.total.toFixed(1)}`;
}

function drawHud(ctx: CanvasRenderingContext2D, l: Look, game: Game, width: number, height: number, options: { assist: boolean; slow: boolean }) {
  ctx.textBaseline = "top";
  ctx.fillStyle = l.ink;
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.textAlign = "left";
  const where = game.truth ? "The moment of truth" : `Pass ${Math.min(game.number, PASSES)} of ${PASSES} · ${game.move}`;
  ctx.fillText(where, 24, 20);
  ctx.font = "15px system-ui, sans-serif";
  ctx.fillStyle = l.soft;
  ctx.fillText(`Meter ${meterTotal(game.corrida.meter).toFixed(1)}   ·   assist ${options.assist ? "on" : "off"} (A)   ·   speed ${options.slow ? "slower" : "normal"} (S)   ·   moves 1 2 3   ·   finish T`, 24, 46);
  const r = game.last;
  if (r && !game.truth) {
    ctx.textAlign = "right";
    ctx.font = "600 18px system-ui, sans-serif";
    ctx.fillStyle = r.judgement === "good" ? l.good : l.bad;
    const ms = Number.isFinite(r.error) ? `${r.error >= 0 ? "+" : ""}${Math.round(r.error * 1000)} ms` : "";
    ctx.fillText(`${r.judgement === "good" ? "Good sweep" : r.judgement === "early" ? "Early" : "Late"} ${ms}`, width - 24, 20);
    ctx.font = "15px system-ui, sans-serif";
    ctx.fillStyle = l.soft;
    ctx.fillText(`${game.lastOutcome}  risk ×${r.timing.toFixed(2)}  close ${Math.round(r.closeness * 100)}%  still ${Math.round(r.stillness * 100)}%`, width - 24, 46);
  }
  ctx.textAlign = "center";
  if (game.truth) drawTruth(ctx, l, game.truth, width, height);
  else if (game.ended) {
    ctx.font = "600 26px system-ui, sans-serif";
    ctx.fillStyle = l.ink;
    ctx.fillText(game.ended, width / 2, height * 0.2);
    ctx.font = "15px system-ui, sans-serif";
    ctx.fillText("R to fight again", width / 2, height * 0.2 + 36);
  } else if (game.pass.phase === "waiting") {
    ctx.font = "16px system-ui, sans-serif";
    ctx.fillStyle = l.ink;
    ctx.fillText("Hold the mouse button or Space to show the cape. Move it to place the bull's line. Let go to sweep.", width / 2, height - 44);
  }
}

function drawTruth(ctx: CanvasRenderingContext2D, l: Look, t: Truth, width: number, height: number) {
  const barW = Math.min(520, width * 0.5);
  const x0 = width / 2 - barW / 2;
  const y = height * 0.2;
  ctx.fillStyle = l.soft;
  ctx.fillRect(x0, y, barW, 10);
  ctx.fillStyle = l.gold;
  ctx.fillRect(width / 2 - (barW / 2) * truthWindow.aim, y - 4, barW * truthWindow.aim, 18);
  const marker = t.step === "aim" ? t.marker : (t.aim ?? 0);
  ctx.fillStyle = l.ink;
  ctx.fillRect(width / 2 + (barW / 2) * marker - 3, y - 10, 6, 30);
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText(t.step === "aim" ? "Press as the marker crosses the gold: the aim." : "Now wait for the bull to gather and drop its head, and press: go in.", width / 2, y + 36);
  if (t.step === "go") {
    const g = gathering(t);
    const dropped = t.time >= t.dropAt;
    ctx.fillStyle = dropped ? l.good : g > 0 ? l.gold : l.soft;
    ctx.beginPath();
    ctx.arc(width / 2, y + 90, 14 + 10 * g, 0, Math.PI * 2);
    ctx.fill();
  }
}
