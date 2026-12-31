"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { useDarkAppearance } from "@/components/over-short/hooks";
import { createRng } from "@/lib/kit/rng";
import { ahead, COLS, LEANS, ROWS, type Cell, type Pane } from "@/lib/pane-and-simple/table";
import { advise, Timed } from "@/lib/pane-and-simple/timed";
import styles from "./PaneAndSimplePreview.module.css";

/*
 * The table from straight above, drawn flat: light enough for a card among
 * many others. The marble's light is cut into coloured shafts by the panes,
 * as it is in the game, and the game's own menu player has the keys.
 */

const FRAME_MS = 1000 / 24;
const MAX_RATIO = 1.5;
const MOST_PANES = 16;
/** Seconds played before the first picture, so that the card never opens on an empty table. */
const HEAD_START = 26;
/** Half a pane, in cells. */
const HALF = 0.42;
const FAR = 40;
const WARM = ["#ff5a36", "#ffb52e", "#f0325a"];
const COOL = ["#1f6bff", "#00a99a", "#6a4bff"];
const colourOf = (pane: Pane) => (pane.lean === "/" ? WARM : COOL)[pane.look % 3];

export function PaneAndSimplePreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dark = useDarkAppearance();
  const calm = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    let game = 0;
    const careless = createRng("pane-and-simple/preview");
    let round = newRound();
    let seen = -1;
    let visible = false;
    let frame = 0;
    let last = 0;

    function newRound() {
      return new Timed("endless", "steady", `preview/${game++}`);
    }

    function advance(seconds: number) {
      if (round.over || round.panes.size > MOST_PANES) round = newRound();
      if (round.steps !== seen && round.marble.part > 0.3) {
        seen = round.steps;
        // A pane too many now and then, for the look of it.
        const lean = advise(round) ?? (careless.float() < 0.16 ? careless.pick(LEANS) : null);
        if (lean) round.lean(lean);
      }
      round.update(seconds);
    }

    function draw() {
      const ratio = Math.min(MAX_RATIO, window.devicePixelRatio || 1);
      const [w, h] = [Math.round(canvas!.clientWidth * ratio), Math.round(canvas!.clientHeight * ratio)];
      if (canvas!.width !== w || canvas!.height !== h) Object.assign(canvas!, { width: w, height: h });
      paint(g!, w, h, round, dark);
    }

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return;
      advance(Math.min(0.1, (now - last) / 1000));
      last = now;
      draw();
    };

    for (let t = 0; t < HEAD_START; t += 0.02) advance(0.02);
    draw();
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      visible = entry.isIntersecting && !calm;
      if (visible) frame = requestAnimationFrame(loop);
    });
    watcher.observe(canvas);
    const sizing = new ResizeObserver(() => !visible && draw());
    sizing.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      sizing.disconnect();
    };
  }, [dark, calm]);

  return (
    <div className={styles.preview}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        role="img"
        aria-label={dark ? "Animated preview: a glowing marble rolls between panes of stained glass, throwing coloured shafts of light" : "Animated preview: a marble rolls over a pale stone table between panes of stained glass"}
      />
    </div>
  );
}

function paint(g: CanvasRenderingContext2D, w: number, h: number, round: Timed, dark: boolean) {
  const cell = Math.max(w / COLS, h / ROWS);
  g.setTransform(cell, 0, 0, cell, (w - cell * (COLS - 1)) / 2, (h - cell * (ROWS - 1)) / 2);
  const { marble } = round;
  const next = ahead(marble);
  const light: Cell = { c: marble.c + next.d[0] * marble.part, r: marble.r + next.d[1] * marble.part };
  g.fillStyle = dark ? "#8d8494" : "#f2ede4";
  g.fillRect(-2, -2, COLS + 4, ROWS + 4);

  // Light through glass multiplies: two panes in a row darken each other, as they should.
  g.globalCompositeOperation = "multiply";
  for (const pane of round.panes.values()) {
    if (dark) shaft(g, pane, light);
    else patch(g, pane);
  }
  if (dark) {
    const pool = g.createRadialGradient(light.c, light.r, 0.2, light.c, light.r, 13);
    pool.addColorStop(0, "#fff0d2");
    pool.addColorStop(0.3, "#a58f8d");
    pool.addColorStop(1, "#130f2c");
    g.fillStyle = pool;
    g.fillRect(-2, -2, COLS + 4, ROWS + 4);
  }
  g.globalCompositeOperation = "source-over";

  g.lineCap = "round";
  for (const pane of round.panes.values()) {
    const [a, b] = ends(pane);
    for (const [width, colour] of [[0.24, dark ? "#2b2030" : "#7a5a2c"], [0.13, colourOf(pane)]] as const) {
      g.lineWidth = width;
      g.strokeStyle = colour;
      g.beginPath();
      g.moveTo(a.c, a.r);
      g.lineTo(b.c, b.r);
      g.stroke();
    }
  }
  if (round.flower) flower(g, round.flower, round.flower.left! / round.flower.time!);

  if (dark) {
    const halo = g.createRadialGradient(light.c, light.r, 0, light.c, light.r, 1.3);
    halo.addColorStop(0, "rgb(255 236 200 / 0.95)");
    halo.addColorStop(1, "rgb(255 236 200 / 0)");
    g.fillStyle = halo;
    g.fillRect(light.c - 2, light.r - 2, 4, 4);
  }
  g.fillStyle = dark ? "#fffaf0" : "#c81d5e";
  dot(g, light, 0.27);
  g.fillStyle = "rgb(255 255 255 / 0.85)";
  dot(g, { c: light.c - 0.08, r: light.r - 0.1 }, 0.08);
}

function ends({ c, r, lean }: Pane): [Cell, Cell] {
  const s = lean === "/" ? HALF : -HALF;
  return [
    { c: c - HALF, r: r + s },
    { c: c + HALF, r: r - s },
  ];
}

/** What a pane does to the marble's light: a wedge of its colour, away to the edge of the table. */
function shaft(g: CanvasRenderingContext2D, pane: Pane, light: Cell) {
  const [a, b] = ends(pane);
  const beyond = (p: Cell) => {
    const length = Math.hypot(p.c - light.c, p.r - light.r) || 1;
    return { c: p.c + ((p.c - light.c) / length) * FAR, r: p.r + ((p.r - light.r) / length) * FAR };
  };
  quad(g, colourOf(pane), a, b, beyond(b), beyond(a));
}

/** The same pane in the sun. */
function patch(g: CanvasRenderingContext2D, pane: Pane) {
  const [a, b] = ends(pane);
  const cast = (p: Cell) => ({ c: p.c + 0.45, r: p.r + 1.15 });
  g.globalAlpha = 0.7;
  quad(g, colourOf(pane), a, b, cast(b), cast(a));
  g.globalAlpha = 1;
}

function quad(g: CanvasRenderingContext2D, colour: string, ...corners: Cell[]) {
  g.fillStyle = colour;
  g.beginPath();
  corners.forEach(({ c, r }) => g.lineTo(c, r));
  g.fill();
}

function flower(g: CanvasRenderingContext2D, { c, r }: Cell, left: number) {
  g.lineWidth = 0.09;
  g.strokeStyle = left < 0.3 ? "#e5263c" : "#ffb21a";
  g.beginPath();
  g.arc(c, r, 0.72, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    g.fillStyle = i % 2 ? "#ffc021" : "#ff5d8f";
    g.beginPath();
    g.ellipse(c + Math.cos(a) * 0.27, r + Math.sin(a) * 0.27, 0.25, 0.12, a, 0, 7);
    g.fill();
  }
  g.fillStyle = "#fff6d8";
  dot(g, { c, r }, 0.13);
}

function dot(g: CanvasRenderingContext2D, { c, r }: Cell, radius: number) {
  g.beginPath();
  g.arc(c, r, radius, 0, 7);
  g.fill();
}
