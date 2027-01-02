"use client";

import { VT323 } from "next/font/google";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/components/kit/hooks";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import { BOARD_RINGS } from "@/lib/dart-dare/landing";
import { Bullseye1978, MAX_WINNERS, type Happening } from "@/lib/dart-dare/original";
import { after1978, updateProgress, useProgress, withAchievement } from "@/lib/dart-dare/progress";
import { createRng } from "@/lib/kit/rng";
import { dartFor, handFor, PARTY_COLOURS } from "./looks";
import { SceneView } from "./SceneView";
import { ThrowScene } from "./scene/ThrowScene";
import { venueById } from "./venues";
import { VenuePicker } from "./VenuePicker";
import styles from "./Terminal1978.module.css";

const vt = VT323({ weight: "400", subsets: ["latin"] });

/*
 * 1978 mode: the original program's rules on a terminal, turn for turn and
 * quirk for quirk, with every word on the screen written fresh. Beside it the
 * booth shows each dart land. Under it, a panel says what BASIC keeps quiet
 * about: which line a throw really went to, and why.
 */

type Props = { onExit: () => void };

const TITLE = [
  "        ** DART DARE, 1978 RULES **",
  "",
  "UP TO 20 OF YOU TAKE TURNS AT A TARGET WORTH",
  "10, 20, 30 AND 40. THE FIRST ROUND THAT ENDS",
  "WITH SOMEONE PAST 200 ENDS THE GAME.",
  "",
  " KEY   THROW              WHAT TO EXPECT",
  "  1    FAST, OVERHAND     GOLD OR NOTHING",
  "  2    CAREFUL, OVERHAND  ALMOST ALWAYS ON",
  "  3    UNDERHAND          ANYONE'S GUESS",
  "",
];

const RESULT_LINES: Record<number, string> = {
  40: "DEAD CENTRE!  40 POINTS.",
  30: "INNER RING.  30.",
  20: "MIDDLE RING.  20.",
  10: "JUST ON THE BOARD.  10.",
  0: "OFF THE BOARD.  NOTHING.",
};

type Prompt = { text: string; label: string };

function linesFor(h: Happening): { lines: string[]; prompt?: Prompt } {
  switch (h.kind) {
    case "title":
      return { lines: TITLE };
    case "askPlayers":
      return { lines: [], prompt: { text: "HOW MANY THROWERS? ", label: "How many throwers?" } };
    case "redo":
      return { lines: ["?REDO FROM START"] };
    case "extraIgnored":
      return { lines: ["?EXTRA IGNORED"] };
    case "askName":
      return { lines: [], prompt: { text: `THROWER #${h.n}, YOUR NAME? `, label: `Name of thrower ${h.n}` } };
    case "round":
      return { lines: ["", `== ROUND ${h.round} ==`] };
    case "askThrow":
      return { lines: [""], prompt: { text: `${h.name}, PICK 1, 2 OR 3? `, label: `${h.name || "Nameless"}: pick throw 1, 2 or 3` } };
    case "refused":
      return { lines: ["ONLY 1, 2 OR 3, PLEASE."] };
    case "thrown":
      return { lines: [RESULT_LINES[h.points], `RUNNING TOTAL: ${h.total}`] };
    case "winners":
      return { lines: ["", "THAT'S THE GAME! PAST THE LINE:", ...h.winners.map((w) => `  ${w.name || "(NO NAME)"} WITH ${w.score}`), "", "GOOD GAME, ALL."] };
    case "subscript":
      return { lines: [`?SUBSCRIPT OUT OF RANGE IN ${h.line}`] };
    case "break":
      return { lines: ["", `BREAK IN ${h.line}`] };
    case "ready":
      return { lines: ["OK"], prompt: { text: "", label: "BASIC is waiting: type RUN to play again" } };
  }
}

/** Where a dart worth `points` sticks, anywhere in its ring; a miss lands off the board. */
function spotFor(points: number, rng: ReturnType<typeof createRng>) {
  const ring = [40, 30, 20, 10].indexOf(points);
  const angle = rng.float() * Math.PI * 2;
  const inner = ring <= 0 ? 0 : BOARD_RINGS[ring - 1];
  const radius = ring < 0 ? 1.1 + rng.float() * 0.6 : inner + (BOARD_RINGS[ring] - inner) * (0.15 + rng.float() * 0.7);
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, missed: ring < 0 };
}

const NOTES: Record<string, string> = {
  lostThrow: "You picked 3. Line 190 sent it to line 200, the fast throw's odds. The underarm odds on line 220 are never reached: in 1978 there were only two throws.",
  zero: "You typed 0 (or nothing, which BASIC reads as 0). Only below 0 or above 3 is refused; with no line to branch to for 0, the program falls through to line 200, the fast throw.",
  fraction: "A fraction got through. The branch rounds it: 1.5 to 2.4 throws carefully, anything else from 0 to 3 throws fast.",
  overflow: `More than ${MAX_WINNERS} crossed 200 in one round. The winners' list had room for ${MAX_WINNERS}, so in 1978 the program stopped there. We let it finish.`,
  tooMany: "Names have room for 20. The twenty-first stops the program while you type it, because the player count was never checked.",
  endless: "With nobody playing, every round has no throws, nobody reaches 200, and the rounds go on for ever. Ctrl+C was the only way out.",
};

/** A fresh run: the title card and the first question. */
function boot() {
  const machine = new Bullseye1978();
  const out = machine.start().map(linesFor);
  return { machine, lines: out.flatMap((o) => o.lines), prompt: out.findLast((o) => o.prompt)?.prompt ?? { text: "", label: "" } };
}

export function Terminal1978({ onExit }: Props) {
  const shell = useShell();
  const reducedMotion = useReducedMotion();
  const [first] = useState(boot);
  const [machine, setMachine] = useState(first.machine);
  const [lines, setLines] = useState<string[]>(first.lines);
  const [prompt, setPrompt] = useState<Prompt>(first.prompt);
  const [input, setInput] = useState("");
  const [paused, setPaused] = useState(false);
  const [glitch, setGlitch] = useState(false);
  const [, setSecretsVersion] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const venue1978 = useProgress().settings.venue1978;
  const [pickingVenue, setPickingVenue] = useState(false);
  const [scene] = useState(() => new ThrowScene(venueById(venue1978), { seed: "1978", follow: false, reducedMotion }));
  useEffect(() => scene.setVenue(venueById(venue1978)), [scene, venue1978]);
  const [dartRng] = useState(() => createRng("1978/spots"));

  const show = useCallback(
    (happenings: Happening[], typed?: string) => {
      const added: string[] = [];
      if (typed !== undefined) added.push(`${prompt.text}${typed}`);
      let next = prompt;
      for (const h of happenings) {
        const out = linesFor(h);
        added.push(...out.lines);
        if (out.prompt) next = out.prompt;
        if (h.kind === "thrown") {
          const colour = PARTY_COLOURS[h.seat % PARTY_COLOURS.length];
          scene.dress(handFor(colour, h.seat, scene.dark), dartFor(colour));
          if (h.typed === 0) updateProgress((p) => withAchievement(p, "throw-zero"));
          scene.beginAim(h.branch === 210 ? "controlled" : "fast", "one-click", { quick: true });
          const spot = spotFor(h.points, dartRng);
          scene.release({ type: "one-click", offset: 0 }, { scored: { points: h.points, depth: 0.5 }, spot });
        }
        if (h.kind === "round") scene.clearBoard();
        if (h.kind === "subscript" && h.line === 310) setGlitch(true);
        if (h.kind === "winners") {
          scene.celebrate(PARTY_COLOURS[h.winners[0].seat % PARTY_COLOURS.length]);
          updateProgress((p) => after1978(p, machine.playerCount));
        }
      }
      setLines((all) => [...all, ...added].slice(-400));
      setPrompt(next);
      setSecretsVersion((v) => v + 1);
    },
    [machine, prompt, scene, dartRng],
  );

  useEffect(() => {
    screenRef.current?.scrollTo({ top: screenRef.current.scrollHeight });
  }, [lines]);

  // Back from the pause menu, the dialog hands focus back to the bar's button first; take it after that.
  useEffect(() => {
    if (paused || pickingVenue) return;
    const id = requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, [paused, pickingVenue, machine, machine.phase]);

  // Nobody playing: a new empty round every so often, until Ctrl+C.
  useEffect(() => {
    if (machine.phase !== "endless" || paused) return;
    const id = window.setInterval(() => show(machine.tick()), reducedMotion ? 900 : 320);
    return () => window.clearInterval(id);
  }, [machine, machine.phase, paused, show, reducedMotion]);

  useEffect(() => {
    if (!glitch) return;
    const id = window.setTimeout(() => setGlitch(false), 2600);
    return () => window.clearTimeout(id);
  }, [glitch]);

  const restart = () => {
    const fresh = boot();
    setMachine(fresh.machine);
    setLines(fresh.lines);
    setPrompt(fresh.prompt);
    scene.clearBoard();
  };

  usePlayScreen({
    screen: "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [
      {
        label: "Start a new 1978 game",
        onSelect: () => {
          restart();
          setPaused(false);
        },
        startsOver: true,
      },
      { label: "Venue", onSelect: () => (setPaused(false), setPickingVenue(true)) },
    ],
    // Names alone are quick to type again; the first throw is what makes it a game.
    losesProgress: machine.phase === "throw" && (machine.round > 1 || machine.turn > 0),
    roundName: "this 1978 game",
    onMenu: onExit,
  });

  function submit(raw: string) {
    setInput("");
    if (machine.phase === "stopped") {
      if (raw.trim().toUpperCase() === "RUN") restart();
      else setLines((all) => [...all, `${raw}`, "?SYNTAX ERROR", "OK"]);
      return;
    }
    show(machine.submit(raw), raw);
  }

  const interrupt = () => show(machine.interrupt());
  const secrets = Object.entries(machine.secrets).filter(([, on]) => on);

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <button type="button" className={styles.back} onClick={shell.toMenu}>
          ← Game menu
        </button>
        <p className={styles.note}>
          The 1978 program&rsquo;s rules, turn for turn and quirk for quirk. Every word on the screen is new. Like the original, it never shuffles its dice: each run plays out the same way for the same answers.
        </p>
      </div>

      <div className={styles.stage}>
        <div className={styles.monitor} data-glitch={glitch || undefined}>
          <div className={`${styles.crt} ${vt.className}`} onClick={() => inputRef.current?.focus()}>
            <div ref={screenRef} className={styles.screen} aria-live="polite">
              {lines.map((line, i) => (
                <div key={i} className={styles.line}>
                  {line || " "}
                </div>
              ))}
              {machine.phase !== "endless" && (
                <label className={styles.prompt}>
                  {prompt.text}
                  <input
                    ref={inputRef}
                    className={styles.input}
                    value={input}
                    maxLength={24}
                    spellCheck={false}
                    autoComplete="off"
                    style={{ width: `${Math.max(0.2, input.length)}ch` }}
                    aria-label={prompt.label || "Type here"}
                    onChange={(event) => setInput(event.target.value.toUpperCase())}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        submit(input);
                      } else if (event.key === "Escape") {
                        event.preventDefault();
                        setPaused(true);
                      }
                    }}
                  />
                  <span className={styles.cursor} aria-hidden>
                    _
                  </span>
                </label>
              )}
            </div>
            {glitch && (
              <div className={styles.glitch} role="alert">
                <p>?SUBSCRIPT OUT OF RANGE IN 310</p>
                <small>In 1978 the program stopped right here. Carrying on&hellip;</small>
              </div>
            )}
          </div>
          <div className={styles.keys}>
            {machine.phase === "throw" &&
              [1, 2, 3, 0].map((n) => (
                <button key={n} type="button" className={styles.key} onClick={() => submit(String(n))}>
                  {n}
                </button>
              ))}
            {machine.phase === "endless" && (
              <button type="button" className={styles.key} onClick={interrupt} aria-keyshortcuts="Control+C" data-wide>
                Ctrl+C
              </button>
            )}
            {machine.phase === "stopped" && (
              <button type="button" className={styles.key} onClick={restart} data-wide>
                RUN
              </button>
            )}
          </div>
          <EndlessKeys active={machine.phase === "endless"} onBreak={interrupt} />
        </div>

        <div className={styles.booth}>
          <SceneView scene={scene} className={styles.canvas} label="The booth: each 1978 dart lands here as it is thrown." frozen={paused || pickingVenue} />
        </div>
      </div>

      <section className={styles.hidden} aria-label="What BASIC doesn't show">
        <h2>What BASIC doesn&rsquo;t show</h2>
        {secrets.length ? (
          secrets.map(([key]) => (
            <p key={key} className={styles.hiddenNote}>
              {NOTES[key]}
            </p>
          ))
        ) : (
          <p className={styles.hiddenNote}>Try throw 3. Try 0. Try more than ten players crossing 200 together, or twenty-one names.</p>
        )}
      </section>
      {pickingVenue && <VenuePicker setting="venue1978" current={venue1978} onClose={() => setPickingVenue(false)} />}
    </div>
  );
}

/** Ctrl+C from anywhere on the page while the empty rounds roll. */
function EndlessKeys({ active, onBreak }: { active: boolean; onBreak: () => void }) {
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.key.toLowerCase() === "c") {
        event.preventDefault();
        onBreak();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onBreak]);
  return null;
}
