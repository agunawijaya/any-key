"use client";

import { VT323 } from "next/font/google";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import {
  boot1981,
  BACKSPACE_GLYPH,
  cursorOf,
  resume1981,
  roundInProgress,
  SCREEN_COLS,
  SCREEN_ROWS,
  type1981,
  type Event1981,
  type State1981,
} from "@/lib/wombats/terminal1981";
import styles from "./Terminal1981.module.css";

const phosphor = VT323({ weight: "400", subsets: ["latin"] });

/*
 * The 1981 mode: the word-problem program on an IBM PC, as an 80 by 25 text
 * screen of light grey on black. The engine (lib/wombats/terminal1981.ts) is
 * the program; this file is its monitor and its keyboard. Keys go straight
 * to the program, as they did at the BASIC prompt: letters, digits, Enter
 * and the delete key. A hidden field catches what touch keyboards type.
 */

type Props = {
  /** The clock's seconds that seed the program's RANDOMIZE; the real clock when left out. */
  seconds?: number;
  onMenu: () => void;
  onEvent?: (event: Event1981) => void;
};

/** One screen character is this wide and this tall, in ems of VT323 (measured once the font is in). */
const DEFAULT_CELL_WIDTH = 0.4;
const ROW_HEIGHT_EM = 1;
/** The bezel round the glass, and the strip beneath it, in ems of the screen's font size. */
const BEZEL_SIDE_EM = 1.5;
const BEZEL_TOP_EM = 1.5;
const BEZEL_BOTTOM_EM = 2.6;
const MIN_FONT_PX = 7;
const MAX_FONT_PX = 56;
const HELP_ROOM_PX = 44;
const AREA_PADDING_PX = 16;
/** How long the farewell stays up before the game menu returns, in place of the original's chained menu program. */
const LEAVE_AFTER_MS = 1100;

const HELP: Partial<Record<State1981["wait"]["kind"], string>> = {
  choice: "Press a key from 0 to 4.",
  line: "Type a number, then press Enter. Delete takes a character back.",
  word: "Type a word, then press Enter. Delete takes a character back.",
  intro: "Press Enter to go on.",
  "wrong-key": "Press a key.",
  "operation-key": "Press the first letter of the operation, in capitals.",
  digits: "Type the digits of your answer, then press Enter.",
  next: "Press Enter for the next problem, any other key to stop.",
  more: "Press Enter for more, or Q to quit.",
  crashed: "The program has stopped, as the original would. Press Enter to run it again.",
};

export function Terminal1981({ seconds, onMenu, onEvent }: Props) {
  const shell = useShell();
  const calm = useReducedMotion();
  // The program starts when the screen mounts, from the clock unless the caller fixes it: the mode is only ever opened by the player, never rendered ahead.
  const [booted] = useState(() => boot1981(seconds ?? new Date().getSeconds()));
  const [state, setState] = useState<State1981>(booted.state);
  const [paused, setPaused] = useState(false);
  const [fontPx, setFontPx] = useState(18);
  const [cellWidth, setCellWidth] = useState(DEFAULT_CELL_WIDTH);
  const [announcement, setAnnouncement] = useState("");
  const latest = useRef<State1981>(booted.state);
  const queued = useRef<string[]>([]);
  const previousRows = useRef<string[]>([]);
  const areaRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const onEventRef = useRef(onEvent);
  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  const running = !paused && shell.tab === "play";

  const adopt = useCallback((next: State1981, events: Event1981[]) => {
    latest.current = next;
    setState(next);
    for (const event of events) onEventRef.current?.(event);
  }, []);

  const startProgram = useCallback(() => {
    const booted = boot1981(seconds ?? new Date().getSeconds());
    queued.current = [];
    adopt(booted.state, booted.events);
  }, [adopt, seconds]);

  /** Gives the program one key, or keeps it for after a pause in the program is over. */
  const press = useCallback(
    (key: string) => {
      const current = latest.current;
      if (current.wait.kind === "crashed") {
        if (key === "Enter") startProgram();
        return;
      }
      if (current.wait.kind === "delay") {
        queued.current.push(key);
        return;
      }
      const step = type1981(current, key);
      adopt(step.state, step.events);
    },
    [adopt, startProgram],
  );

  // While the program is busy counting, keys wait in the buffer; when it looks up again they are all read.
  useEffect(() => {
    if (state.wait.kind !== "delay" || !running) return;
    const timer = window.setTimeout(() => {
      const current = latest.current;
      if (current.wait.kind !== "delay") return;
      const step = resume1981(current);
      adopt(step.state, step.events);
      const waiting = queued.current.splice(0);
      for (const key of waiting) press(key);
    }, state.wait.ms);
    return () => window.clearTimeout(timer);
  }, [state, running, adopt, press]);

  useEffect(() => {
    if (state.wait.kind !== "ended" || !running) return;
    const timer = window.setTimeout(onMenu, LEAVE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [state.wait.kind, running, onMenu]);

  useEffect(() => {
    if (!running) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
      const key = event.key === "Enter" || event.key === "Backspace" ? event.key : event.key.length === 1 ? event.key : null;
      if (!key || (key.length === 1 && (key < " " || key > "~"))) return;
      event.preventDefault();
      press(key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running, press]);

  // Keys that arrive as text from a touch keyboard, which sends no key names for letters.
  const onField = useCallback(
    (event: React.FormEvent<HTMLInputElement>) => {
      const field = event.currentTarget;
      for (const ch of field.value) if (ch >= " " && ch <= "~") press(ch);
      field.value = "";
    },
    [press],
  );

  /* ---------- Fitting the screen to the room ---------- */

  useLayoutEffect(() => {
    const measure = () => {
      const probe = measureRef.current;
      if (probe && probe.offsetWidth > 0) setCellWidth(probe.offsetWidth / SCREEN_COLS / 100);
    };
    measure();
    void document.fonts?.ready.then(measure);
  }, []);

  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const fit = () => {
      const room = area.getBoundingClientRect();
      const widthEm = SCREEN_COLS * cellWidth + 2 * BEZEL_SIDE_EM;
      const heightEm = SCREEN_ROWS * ROW_HEIGHT_EM + BEZEL_TOP_EM + BEZEL_BOTTOM_EM;
      const byWidth = (room.width - 2 * AREA_PADDING_PX) / widthEm;
      const byHeight = (room.height - 2 * AREA_PADDING_PX - HELP_ROOM_PX) / heightEm;
      setFontPx(Math.max(MIN_FONT_PX, Math.min(MAX_FONT_PX, Math.floor(Math.min(byWidth, byHeight) * 4) / 4)));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(area);
    return () => observer.disconnect();
  }, [cellWidth]);

  useEffect(() => {
    if (running) fieldRef.current?.focus({ preventScroll: true });
  }, [running]);

  /* ---------- What a screen reader hears: the lines that changed ---------- */

  useEffect(() => {
    const rows = state.screen.rows.map((row) => row.trimEnd());
    const before = previousRows.current;
    previousRows.current = rows;
    const changed = rows.filter((row, i) => row !== "" && row !== before[i]);
    if (changed.length) setAnnouncement(changed.slice(-5).join(". "));
  }, [state]);

  usePlayScreen({
    screen: "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [],
    losesProgress: roundInProgress(state),
    roundName: "this 1981 session",
    onMenu,
  });

  const cursor = cursorOf(state);
  const style = { "--fs": `${fontPx}px`, "--cell": `${cellWidth}em`, "--row": `${ROW_HEIGHT_EM}em`, "--cols": SCREEN_COLS, "--rows": SCREEN_ROWS } as React.CSSProperties;

  return (
    <div ref={areaRef} className={styles.room} style={style} onPointerDown={() => fieldRef.current?.focus({ preventScroll: true })}>
      <div className={`${styles.monitor} ${phosphor.className}`} data-calm={calm || undefined}>
        <div className={styles.glass}>
          <div className={styles.text} role="img" aria-label="The program's 80 by 25 text screen">
            {state.screen.rows.map((row, i) => (
              <div key={i} className={styles.row}>
                {renderRow(row.trimEnd())}
              </div>
            ))}
            {cursor.visible && running && <span className={styles.cursor} style={{ top: `calc(${cursor.row} * var(--row))`, left: `calc(${cursor.col} * var(--cell))` }} aria-hidden="true" />}
          </div>
          <span ref={measureRef} className={styles.probe} aria-hidden="true">
            {"M".repeat(SCREEN_COLS)}
          </span>
        </div>
        <div className={styles.chin} aria-hidden="true">
          <span className={styles.slot} />
          <span className={styles.knob} />
          <span className={styles.knob} />
          <span className={styles.led} />
        </div>
      </div>
      <p className={styles.help}>{HELP[state.wait.kind] ?? " "}</p>
      <p className={styles.sr} aria-live="polite">
        {announcement}
      </p>
      <input
        ref={fieldRef}
        className={styles.field}
        type="text"
        inputMode="text"
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Type here to give the program keys"
        tabIndex={-1}
        onInput={onField}
        // The shell leaves keys typed into a text field alone, so Esc here pauses by hand, as it does everywhere else.
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.currentTarget.blur();
          setPaused(true);
        }}
      />
    </div>
  );
}

/** A row as spans: the delete key's glyph and any character the font may lack get a cell of their own, so columns stay put. */
function renderRow(text: string): React.ReactNode {
  if (!/[^\x20-\x7e]/.test(text)) return text === "" ? " " : text;
  return text.split(/([^\x20-\x7e])/).map((part, i) => {
    if (part === BACKSPACE_GLYPH) return <span key={i} className={styles.bullet} />;
    return /[^\x20-\x7e]/.test(part) ? (
      <span key={i} className={styles.cell}>
        {part}
      </span>
    ) : (
      part
    );
  });
}
