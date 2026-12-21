"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import { battleAwards } from "@/lib/hold-the-hill/awards";
import { fire, isValidAim, nextFirstSide, startBattle, startWar1982, type Aim, type Battle, type WindChoice } from "@/lib/hold-the-hill/battle";
import { updateProgress, withAwards } from "@/lib/hold-the-hill/progress";
import { RULES_1982 } from "@/lib/hold-the-hill/rules";
import { CGA_HEIGHT, CGA_WIDTH, paintCga, type CgaFrame } from "../scene/cga";
import { speaker1982 } from "../sound";
import { STEPS_PER_SECOND } from "./director";
import styles from "./Screen1982.module.css";

/*
 * The 1982 mode: the program's own screen and rules, two players at one
 * keyboard. It opens the way the program did, asking its questions on the
 * screen (in our words): colour, steady or varying wind, and how much a
 * varying wind wanders. Then each side in turn types an angle and a speed
 * separated by a comma. Every quirk stays, the hang on a dead calm
 * included: when the wind can only round to zero the screen sits waiting,
 * as the PC did, until the players give up on the battle.
 */

export type Staging1982 = { seed: number; before: Aim[]; last: Aim | null; holdAt: number; background: "black" | "blue" };

type Props = { seed: number; background: "black" | "blue"; onMenu: () => void; staging?: Staging1982 };

type Flight = { steps: { x: number; y: number }[]; start: number; after: Battle };

type Question = "colour" | "wind" | "level";

type War = ReturnType<typeof openWar>;

const QUESTIONS: Record<Question, string[]> = {
  colour: ["THE HILL, 1982", "", "SCREEN: 0 = BLACK, 1 = BLUE"],
  wind: ["THE HILL, 1982", "", "SHOULD THE WIND CHANGE", "BETWEEN SHOTS (Y/N)"],
  level: ["THE HILL, 1982", "", "HOW MUCH SHOULD IT CHANGE", "1 = A LITTLE ... 20 = A LOT"],
};

export function Screen1982({ seed, background: preferred, onMenu, staging }: Props) {
  const shell = useShell();
  const [question, setQuestion] = useState<Question | null>(staging ? null : "colour");
  const [background, setBackground] = useState<"black" | "blue">(staging?.background ?? preferred);
  // The war's one random stream: every battle and every varying wind draws from it in turn.
  const [war, setWar] = useState<War | null>(() => (staging ? openWar(staging.seed, { kind: "fixed" }, staging) : null));
  const [battle, setBattle] = useState<Battle | null>(war?.opening.battle ?? null);
  const [typing, setTyping] = useState("");
  const [flight, setFlight] = useState<Flight | null>(null);
  const [track, setTrack] = useState<{ x: number; y: number }[]>(war?.opening.track ?? []);
  // Only a still holds a shell partway along its track.
  const held = war?.opening.held ?? false;
  const [paused, setPaused] = useState(false);
  const [cursor, setCursor] = useState(true);
  const canvas = useRef<HTMLCanvasElement>(null);
  const speaker = useMemo(() => speaker1982(), []);

  const running = !paused && shell.tab === "play" && !staging;

  useEffect(() => () => speaker.stop(), [speaker]);

  useEffect(() => {
    if (!running) return;
    const blink = window.setInterval(() => setCursor((c) => !c), 270);
    return () => window.clearInterval(blink);
  }, [running]);

  /** A battle has ended: the casualties are counted, and the records kept. */
  const conclude = useCallback(
    (after: Battle) => {
      speaker.hit();
      updateProgress((p) => withAwards({ ...p, plays: p.plays + 1, wins: p.wins + 1, original: { battles: p.original.battles + 1 } }, battleAwards({ battle: after, humans: [0, 1], mode: "1982" })));
    },
    [speaker],
  );

  // The shell creeps across the screen a single dot at a time, each step rubbing out the last, as the program drew it; then the thud, or the hit.
  useEffect(() => {
    if (!flight || !running) return;
    let raf = 0;
    const tick = () => {
      const shown = Math.min(flight.steps.length, Math.floor(((performance.now() - flight.start) / 1000) * STEPS_PER_SECOND));
      setTrack(flight.steps.slice(Math.max(0, shown - 1), shown));
      if (shown >= flight.steps.length) {
        setTrack([]);
        const end = flight.after.shots.at(-1)?.end;
        if (flight.after.outcome) conclude(flight.after);
        else if (end?.kind === "miss" && end.nearMiss) speaker.nearMiss();
        else if (end?.kind === "miss" && end.crater) speaker.thud();
        setFlight(null);
        setBattle(flight.after);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [flight, running, speaker, conclude]);

  const frame: CgaFrame | null = battle
    ? {
        battle,
        background,
        track,
        hit: battle.outcome ? burstPoint(battle) : null,
        typing,
        cursor: staging ? true : cursor,
        banner: battle.outcome ? [`LOSSES  L=${battle.casualties[0]}  R=${battle.casualties[1]}`, "ANOTHER? "] : null,
        flying: flight !== null || held,
      }
    : null;

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    if (frame) paintCga(ctx, frame);
    else if (question) paintCga(ctx, { prelude: [...QUESTIONS[question], "", `? ${typing}${cursor ? "_" : ""}`], background });
  });

  /** The answers are in: the war begins, with the bugle. */
  const begin = useCallback(
    (wind: WindChoice) => {
      const opened = openWar(seed, wind);
      setWar(opened);
      setBattle(opened.opening.battle);
      setQuestion(null);
      speaker.call("to-arms");
    },
    [seed, speaker],
  );

  const answer = useCallback(() => {
    const said = typing.trim().toUpperCase();
    setTyping("");
    if (question === "colour") {
      if (said === "0" || said === "1") {
        setBackground(said === "1" ? "blue" : "black");
        setQuestion("wind");
      }
    } else if (question === "wind") {
      if (said.startsWith("Y")) setQuestion("level");
      else if (said.startsWith("N")) begin({ kind: "fixed" });
    } else if (question === "level") {
      const level = Number.parseInt(said, 10);
      if (level >= 1 && level <= 20) begin({ kind: "varying", level });
    }
  }, [typing, question, begin]);

  const submit = useCallback(() => {
    if (!war || !battle) return;
    if (battle.outcome) {
      if (typing.trim().toUpperCase().startsWith("N")) onMenu();
      else {
        const first = nextFirstSide(battle.outcome);
        setBattle(startBattle(war.random, RULES_1982, battle.windChoice, first));
        setTrack([]);
      }
      setTyping("");
      return;
    }
    const [a, v] = typing.split(",");
    const aim = { angle: Number.parseFloat(a ?? ""), speed: Number.parseFloat(v ?? "") };
    setTyping("");
    // Like the program, a zero or nonsense in either number just asks again.
    if (!isValidAim(aim)) return;
    const after = fire(battle, war.random, aim);
    setTrack([]);
    setFlight({ steps: after.shots.at(-1)?.steps ?? [], start: performance.now(), after });
  }, [war, battle, typing, onMenu]);

  useEffect(() => {
    if (!running || flight || battle?.stalled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Enter") (question ? answer : submit)();
      else if (event.key === "Backspace") setTyping((t) => t.slice(0, -1));
      else if (event.key.length === 1 && /[0-9.,\-+ a-zA-Z]/.test(event.key)) setTyping((t) => (t.length < 11 ? t + event.key.toUpperCase() : t));
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running, flight, battle?.stalled, submit, answer, question]);

  usePlayScreen({
    screen: "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [],
    // A staged still opens with shots already fired; it has nothing to lose.
    losesProgress: !staging && !!battle && battle.shots.length > 0,
    roundName: "this war",
    onMenu,
  });

  return (
    <div className={styles.screen}>
      <div className={styles.monitor}>
        <div className={styles.tube}>
          <canvas ref={canvas} width={CGA_WIDTH} height={CGA_HEIGHT} className={styles.cga} aria-label="The 1982 screen: a cyan hill with a white gun on each side, the status rows across the top" />
        </div>
      </div>
      <p className={styles.help} aria-live="polite">
        {question
          ? question === "colour"
            ? "Type 0 for a black screen or 1 for blue, then Enter."
            : question === "wind"
              ? "Type Y or N, then Enter."
              : "Type a number from 1 to 20, then Enter."
          : battle?.stalled
            ? "Dead calm: the 1982 program waits forever for a wind that cannot come. Pause and leave the battle."
            : battle?.outcome
              ? "Type Y for another battle, N to stop, then Enter."
              : flight || held
                ? "The shell is on its way."
                : `${battle?.turn === 0 ? "Left" : "Right"} gun: type an angle and a speed, like 45,120, then Enter.`}
      </p>
    </div>
  );
}

/**
 * The war's random stream and its first battle. For a still, the staged
 * shots are fired straight through and the last one is held partway along
 * its track.
 */
function openWar(seed: number, wind: WindChoice, staging?: Staging1982) {
  const opened = startWar1982(seed);
  const random = opened.random;
  let battle = startBattle(random, RULES_1982, wind, opened.firstSide);
  if (!staging) return { random, opening: { battle, track: [] as { x: number; y: number }[], held: false } };
  for (const aim of staging.before) battle = battle.outcome ? battle : fire(battle, random, aim);
  if (!staging.last || battle.outcome) return { random, opening: { battle, track: [], held: false } };
  const after = fire(battle, random, staging.last);
  const steps = after.shots.at(-1)?.steps ?? [];
  const shown = Math.min(steps.length, Math.round(staging.holdAt * STEPS_PER_SECOND));
  return { random, opening: { battle: shown >= steps.length ? after : battle, track: steps.slice(Math.max(0, shown - 1), shown), held: shown < steps.length } };
}

/** The program drew its burst wherever the battle-ending shell came down: on a gun, or beside one for a near miss that broke the company. */
function burstPoint(battle: Battle) {
  const end = battle.shots.at(-1)?.end;
  if (!end || end.kind === "lost") return null;
  return { x: end.x, y: end.y };
}
