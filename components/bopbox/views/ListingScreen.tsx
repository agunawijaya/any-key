"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import type { Listing } from "@/lib/music/listings/programs";
import { runListing } from "@/lib/music/listings/run";
import type { Clock } from "../BopBox";
import styles from "./ListingScreen.module.css";

/*
 * A listing's screen as the PC showed it: 80 columns by 25 rows of CGA text,
 * in the colours the program asked for, and BASIC's "Ok" once the program
 * has handed its last notes to the speaker. Box-drawing characters are drawn
 * as lines, so the screen needs no special font. Under it, the PLAY string
 * that is sounding now, and where it sits in the program.
 *
 * A short view can't show 25 rows legibly, so then the screen keeps its full
 * width (every column where the program put it) but shows only the band of
 * rows the program printed on.
 */

const CGA = ["#000000", "#0000aa", "#00aa00", "#00aaaa", "#aa0000", "#aa00aa", "#aa5500", "#aaaaaa", "#555555", "#5555ff", "#55ff55", "#55ffff", "#ff5555", "#ff55ff", "#ffff55", "#ffffff"];
const COLUMNS = 80;
const ROWS = 25;
/** A CGA text cell on a 4:3 tube: 8 pixels wide, 8 tall, stretched 2.4 times in height. */
const CELL_ASPECT = 8 / 19.2;
/** Below this many CSS pixels a column, 80-column text stops being readable. */
const MIN_COLUMN_PX = 7;

/** Which of a cell's edges a box-drawing character joins, with double lines. */
const BOX: Record<string, { up?: boolean; down?: boolean; left?: boolean; right?: boolean }> = {
  "═": { left: true, right: true },
  "║": { up: true, down: true },
  "╔": { right: true, down: true },
  "╗": { left: true, down: true },
  "╚": { right: true, up: true },
  "╝": { left: true, up: true },
};

type Props = { listing: Listing; clock: Clock };

export function ListingScreen({ listing, clock }: Props) {
  const reduced = useReducedMotion();
  const monitorRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rows, setRows] = useState<[number, number]>([1, ROWS]);

  // The whole screen when there's room for it, the printed band of rows when there isn't.
  useEffect(() => {
    const monitor = monitorRef.current;
    if (!monitor) return;
    const band = textBand(listing);
    const fit = () => {
      const { width, height } = monitor.getBoundingClientRect();
      // How wide the whole 4:3 screen could be here, and so how wide a column.
      const wholeScreen = Math.min(width, height * (4 / 3));
      setRows(width <= 0 || wholeScreen / COLUMNS >= MIN_COLUMN_PX ? [1, ROWS] : band);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(monitor);
    return () => observer.disconnect();
  }, [listing]);
  const labelRef = useRef<HTMLSpanElement>(null);
  const sourceRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const run = runListing(listing.id);
    let frame = 0;
    let drawn = "";
    let shownPlay = -1;
    const font = monoFont();
    const tick = () => {
      const seconds = clock.beat();
      const promptShown = seconds >= run.promptAt - 1e-3;
      const cursorOn = promptShown && (reduced || Math.floor(performance.now() / 530) % 2 === 0);
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const key = `${rect.width}x${rect.height}@${dpr}|${rows}|${promptShown}|${cursorOn}`;
      if (key !== drawn && rect.width > 0) {
        drawn = key;
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        paintScreen(canvas.getContext("2d")!, canvas.width, canvas.height, listing, rows, promptShown, cursorOn, font);
      }
      const play = currentPlay(run.playStarts, seconds, listing.plays);
      if (play !== shownPlay && labelRef.current && sourceRef.current) {
        shownPlay = play;
        labelRef.current.textContent = listing.labels[play];
        sourceRef.current.textContent = listing.plays[play];
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [listing, clock, reduced, rows]);

  const described = listing.screen.lines.map((line) => line.text).join(" ");
  const aspect = (COLUMNS * CELL_ASPECT) / (rows[1] - rows[0] + 1);
  return (
    <div className={styles.view}>
      <div ref={monitorRef} className={styles.monitor}>
        <canvas
          ref={canvasRef}
          className={styles.screen}
          style={{ "--aspect": aspect } as React.CSSProperties}
          role="img"
          aria-label={`${listing.file}'s screen: ${described}`}
        />
      </div>
      <p className={styles.readout}>
        <span className={styles.play}>PLAY</span> <span ref={labelRef} className={styles.label} /> <span ref={sourceRef} className={styles.source} />
      </p>
    </div>
  );
}

/** The rows worth showing when space is short: everything printed, BASIC's prompt and its cursor, with a row to spare. */
function textBand(listing: Listing): [number, number] {
  const printed = listing.screen.lines.map((line) => line.row);
  const from = Math.max(1, Math.min(...printed) - 1);
  const to = Math.min(ROWS, Math.max(...printed, listing.screen.promptRow + 1) + 1);
  return [from, to];
}

/** The PLAY statement sounding at a moment: the last one that has started and makes a sound or a silence. */
function currentPlay(starts: number[], seconds: number, plays: string[]) {
  let found = Math.min(1, plays.length - 1);
  for (let i = 0; i < starts.length; i++) {
    if (starts[i] > seconds + 1e-6) break;
    const nextStart = starts[i + 1] ?? Infinity;
    if (nextStart > starts[i] + 1e-6) found = i;
  }
  return found;
}

function paintScreen(ctx: CanvasRenderingContext2D, w: number, h: number, listing: Listing, [first, last]: [number, number], promptShown: boolean, cursorOn: boolean, font: string) {
  const { screen } = listing;
  const shown = last - first + 1;
  // The border colour fills the tube; the 80-column text area sits inside it.
  ctx.fillStyle = CGA[screen.border];
  ctx.fillRect(0, 0, w, h);
  const inset = Math.round(Math.min(w, h) * (shown < ROWS ? 0.08 : 0.05));
  const cw = (w - inset * 2) / COLUMNS;
  const ch = (h - inset * 2) / shown;
  ctx.fillStyle = CGA[screen.paper];
  ctx.fillRect(inset, inset, cw * COLUMNS, ch * shown);
  const ink = CGA[screen.ink];
  const text = [...screen.lines];
  // BASIC prints its prompt in the screen's colours on the row the program left the cursor on.
  if (promptShown) text.push({ row: screen.promptRow, col: 1, text: "Ok" });
  ctx.font = `${Math.round(ch * 0.82)}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const line of text) {
    if (line.row < first || line.row > last) continue;
    [...line.text].forEach((char, i) => {
      const x = inset + (line.col - 1 + i) * cw;
      const y = inset + (line.row - first) * ch;
      if (BOX[char]) drawBox(ctx, BOX[char], x, y, cw, ch, ink);
      else if (char !== " ") {
        ctx.fillStyle = ink;
        ctx.fillText(char, x + cw / 2, y + ch * 0.54, cw * 1.05);
      }
    });
  }
  if (cursorOn && screen.promptRow + 1 <= last) {
    // GW-BASIC's cursor: a thick underline in the cell under the prompt.
    ctx.fillStyle = ink;
    ctx.fillRect(inset, inset + (screen.promptRow + 1 - first) * ch + ch * 0.78, cw, ch * 0.14);
  }
}

/**
 * A double-line box character. A straight piece is two parallel strokes; a
 * corner turns both strokes, the outer one round the inner.
 */
function drawBox(ctx: CanvasRenderingContext2D, joins: (typeof BOX)[string], x: number, y: number, cw: number, ch: number, ink: string) {
  const cx = x + cw / 2;
  const cy = y + ch / 2;
  const gx = cw * 0.18;
  const gy = ch * 0.1;
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1, ch * 0.07);
  ctx.beginPath();
  const segment = (x0: number, y0: number, x1: number, y1: number) => {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  };
  const across = joins.left && joins.right;
  const upDown = joins.up && joins.down;
  if (across) for (const o of [-1, 1]) segment(x, cy + o * gy, x + cw, cy + o * gy);
  else if (upDown) for (const o of [-1, 1]) segment(cx + o * gx, y, cx + o * gx, y + ch);
  else {
    const sx = joins.right ? 1 : -1;
    const sy = joins.down ? 1 : -1;
    const edgeX = sx > 0 ? x + cw : x;
    const edgeY = sy > 0 ? y + ch : y;
    segment(cx - sx * gx, cy - sy * gy, edgeX, cy - sy * gy);
    segment(cx + sx * gx, cy + sy * gy, edgeX, cy + sy * gy);
    segment(cx - sx * gx, cy - sy * gy, cx - sx * gx, edgeY);
    segment(cx + sx * gx, cy + sy * gy, cx + sx * gx, edgeY);
  }
  ctx.stroke();
}

/** The app's own monospace face, with the system's as a fallback. */
function monoFont() {
  const family = typeof document === "undefined" ? "" : getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim();
  return family ? `${family}, monospace` : "monospace";
}
