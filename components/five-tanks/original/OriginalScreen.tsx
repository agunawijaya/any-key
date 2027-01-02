"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import { updateProgress, withAwards } from "@/lib/five-tanks/progress";
import { FIELD_BOTTOM, FIELD_LEFT, FIELD_RIGHT, FIELD_TOP, flashLit, pressKey, startOriginal, stepOriginal, type OriginalState } from "@/lib/five-tanks/original";
import { speaker } from "../sound";
import { BLOCK, FLASH, SHADE, TEXT_H, TEXT_W, TextScreen } from "./textMode";
import styles from "./Original.module.css";

/*
 * The original mode: the program's own screen and rules, two players at one
 * keyboard. It opens with a title page and a page of keys (in our words),
 * then the field inside its block border. A tank is a letter, a shot a
 * star or a degree sign; while one flies, nothing else moves. Esc ends the
 * battle as it did then; the pause button above still pauses.
 */

const TANK_LETTERS = ["\u0398", "\u03a6"] as const;
const SHOTS = ["*", "\u00b0"] as const;
const BLINK_SECONDS = 0.27;
const GOODBYE_SECONDS = 1.6;

function draw(state: OriginalState): TextScreen {
  if (state.phase === "title") {
    const s = new TextScreen(40);
    for (let row = 2; row <= 20; row++) s.print(row, 2, SHADE.repeat(38));
    for (let row = 4; row <= 18; row++) s.print(row, 5, " ".repeat(32));
    s.centre(6, "ANY KEY PRESENTS", 7);
    s.centre(9, "FIVE TANKS", 15);
    s.centre(11, "THE ORIGINAL, AS IT RAN", 7);
    s.centre(14, "TWO TANKS, ONE KEYBOARD", 7);
    s.centre(16, "FIVE EACH, NO MERCY", 7);
    s.centre(23, "PRESS ANY KEY", 7);
    return s;
  }
  const s = new TextScreen(80);
  if (state.phase === "intro") {
    s.centre(6, "FIVE TANKS", 1);
    s.centre(10, "PRESS I FOR THE RULES AT ANY TIME DURING THE BATTLE");
    s.centre(12, "PRESS O TO SILENCE THE SPEAKER, P TO HEAR IT AGAIN");
    s.centre(16, "EACH SIDE HAS FIVE TANKS");
    s.centre(18, "ESC ENDS THE GAME");
    s.centre(20, "PRESS ANY KEY TO START");
    return s;
  }
  border(s);
  if (state.phase === "help") {
    s.centre(8, "FIVE TANKS", 1);
    s.centre(12, "TWO TANK COMMANDERS FIGHT IT OUT ON ONE FIELD.");
    s.centre(13, "LEFT TANK: W A X D TO MOVE, S TO FIRE.");
    s.centre(14, "RIGHT TANK: 8 4 2 6 OR THE ARROWS TO MOVE, 0 OR 5 TO FIRE.");
    s.centre(15, "A SHOT GOES THE WAY THE LAST TANK TO MOVE WENT.");
    s.centre(16, "O SILENCES THE SPEAKER.  P TURNS IT BACK ON.");
    s.centre(17, "I BRINGS YOU BACK TO THIS PAGE.");
    s.centre(20, "PRESS ANY KEY TO GO BACK TO THE BATTLE");
    return s;
  }
  if (state.phase === "over" || state.phase === "goodbye") {
    if (state.phase === "goodbye") {
      s.centre(11, "SO LONG, COMMANDERS", 1, 0, true);
      return s;
    }
    s.centre(9, " FIVE TANKS ", 1);
    if (state.winner !== null) s.centre(14, `${TANK_LETTERS[state.winner]} WINS THE FIELD!!!`, 3, 0, true);
    s.centre(18, "ANOTHER BATTLE? (Y/N)");
    return s;
  }
  s.print(1, 36, "FIVE TANKS", 0, 7);
  s.print(1, 65, state.sound ? "SOUND ON " : "SOUND OFF", 0, 7);
  s.print(22, 10, "TANKS", 0, 7);
  s.print(22, 68, "TANKS", 0, 7);
  s.print(22, 32, "ESC ENDS THE GAME", 0, 7);
  s.print(23, 11, `${TANK_LETTERS[0]} ${state.left[0]}`);
  s.print(23, 69, `${TANK_LETTERS[1]} ${state.left[1]}`);
  if (state.shot) s.print(state.shot.row, state.shot.col, SHOTS[state.shot.side], 15);
  state.tanks.forEach((tank, side) => {
    if (state.flash?.side === side) s.print(tank.row, tank.col, FLASH, flashLit(state) ? 0 : 7, flashLit(state) ? 7 : 0);
    else s.print(tank.row, tank.col, TANK_LETTERS[side]);
  });
  return s;
}

function border(s: TextScreen) {
  s.print(1, 1, BLOCK.repeat(79));
  s.print(22, 1, BLOCK.repeat(79));
  for (let row = 1; row <= 22; row++) {
    s.print(row, 1, BLOCK);
    s.print(row, 80, BLOCK);
  }
}

export function OriginalScreen({ onMenu }: { onMenu: () => void }) {
  const shell = useShell();
  const [state, setState] = useState<OriginalState>(startOriginal);
  const [paused, setPaused] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  // The program's state lives here; React's copy follows it so the page around the screen can read it.
  const live = useRef(state);
  const apply = (next: OriginalState) => {
    live.current = next;
    setState(next);
  };
  const pc = useMemo(() => speaker(), []);
  const counted = useRef(false);
  const running = !paused && shell.tab === "play";

  // The speaker plays what the program asked for this step.
  useEffect(() => {
    if (state.sound || state.sounds.includes("beep")) for (const sound of state.sounds) pc.play(sound);
  }, [state, pc]);

  // A finished battle counts once, and earns its keycap.
  useEffect(() => {
    if (state.phase === "over" && state.winner !== null && !counted.current) {
      counted.current = true;
      updateProgress((p) => withAwards({ ...p, original: { battles: p.original.battles + 1 } }, ["stop-the-world"]));
    }
    if (state.phase === "play") counted.current = false;
  }, [state.phase, state.winner]);

  useEffect(() => {
    if (state.phase !== "goodbye") return;
    const leave = window.setTimeout(onMenu, GOODBYE_SECONDS * 1000);
    return () => window.clearTimeout(leave);
  }, [state.phase, onMenu]);

  useEffect(() => {
    if (!running) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Escape" && live.current.phase !== "play") return;
      if (event.key === "Shift" || event.key === "CapsLock" || event.key === "Tab") return;
      event.preventDefault();
      live.current = pressKey(live.current, event.key);
      setState(live.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    element.width = TEXT_W;
    element.height = TEXT_H;
    const ctx = element.getContext("2d")!;
    let raf = 0;
    let last = performance.now();
    let blink = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (running) {
        blink += dt;
        const next = stepOriginal(live.current, dt);
        if (next !== live.current) {
          live.current = next;
          setState(next);
        }

      }
      draw(live.current).paint(ctx, Math.floor(blink / BLINK_SECONDS) % 2 === 0);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  usePlayScreen({
    screen: "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [{ label: "Start again from the title", onSelect: () => apply(startOriginal()), startsOver: true }],
    losesProgress: state.phase === "play" && (state.left[0] < 5 || state.left[1] < 5),
    roundName: "this battle",
    onMenu,
  });

  const field = `${FIELD_BOTTOM - FIELD_TOP + 1} rows by ${FIELD_RIGHT - FIELD_LEFT + 1} columns`;
  return (
    <div className={styles.screen}>
      <div className={styles.monitor}>
        <div className={styles.tube}>
          <canvas
            ref={canvas}
            className={styles.text}
            role="img"
            aria-label={state.phase === "play" ? `The original text screen: a field of ${field}. Left tank has ${state.left[0]} left, right tank ${state.left[1]}.` : "The original text screen"}
          />
        </div>
      </div>
      <p className={styles.help}>
        Left: <kbd>W</kbd> <kbd>A</kbd> <kbd>X</kbd> <kbd>D</kbd> move, <kbd>S</kbd> fires. Right: <kbd>8</kbd> <kbd>4</kbd> <kbd>2</kbd> <kbd>6</kbd> or the arrows move, <kbd>0</kbd> or <kbd>5</kbd> fires. A shot goes the way the last tank to move went, and nothing else moves while it flies.
      </p>
    </div>
  );
}
