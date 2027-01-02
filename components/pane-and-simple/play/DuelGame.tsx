"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Results } from "@/components/kit/Results";
import { duelAwards, withAwards } from "@/lib/pane-and-simple/awards";
import { Duel, DUEL_GOAL, MOST_GLASS } from "@/lib/pane-and-simple/duel";
import { paneAndSimpleManifest } from "@/lib/pane-and-simple/manifest";
import { updateProgress, updateSettings, type PaneSettings } from "@/lib/pane-and-simple/progress";
import { createRival, RIVALS } from "@/lib/pane-and-simple/rival";
import type { Lean, Side } from "@/lib/pane-and-simple/table";
import type { Stage } from "../stage";
import { useKeys } from "./keys";
import { LeanKey, pointKeys, Tally } from "./LeanKeys";
import { leanOf } from "./TimedGame";
import { useRound } from "./useRound";
import styles from "./Play.module.css";

/* A Duel: the same two keys, a flower each, and glass that has to be waited for. */

const freshSeed = () => Math.random().toString(36).slice(2, 10);

/** Whose key it is when two people share the keyboard. */
const LEFT_HAND: { [key: string]: Lean } = { z: "/", Z: "/", x: "\\", X: "\\" };

export function DuelGame({ stage, settings, onMenu }: { stage: Stage; settings: PaneSettings; onMenu: () => void }) {
  const [seed, setSeed] = useState(freshSeed);
  const again = useCallback(() => setSeed(freshSeed()), []);
  return <DuelRound key={seed} seed={seed} stage={stage} settings={settings} onAgain={again} onMenu={onMenu} />;
}

function DuelRound({ seed, stage, settings, onAgain, onMenu }: { seed: string; stage: Stage; settings: PaneSettings; onAgain: () => void; onMenu: () => void }) {
  const [opponent] = useState(settings.opponent);
  const friend = opponent === "friend";
  const round = useMemo(() => new Duel(seed), [seed]);
  const rivals = useMemo(() => (opponent === "friend" ? [] : [createRival(opponent, 1, seed)]), [opponent, seed]);
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const root = useRef<HTMLDivElement>(null);
  const names = friend ? (["Left player", "Right player"] as const) : (["You", `The ${RIVALS[opponent].name} rival`] as const);

  const { live, ending, hearAgain } = useRound({
    stage,
    round,
    rivals,
    roundName: "this duel",
    pauseItems: [
      { label: "Start again", onSelect: onAgain, startsOver: true },
      { label: `Guides: ${settings.guides ? "on" : "off"} (change)`, onSelect: () => void updateSettings({ guides: !settings.guides }) },
    ],
    onMenu,
    onNews: (news) => news.what === "lit" && setScore([...round.score]),
    onFrame: () => {
      pointKeys(root.current, round.marble);
      for (const side of [0, 1]) root.current?.style.setProperty(`--glass-${side}`, round.glass[side].toFixed(2));
    },
    onOver: () => {
      const won = round.winner === 0;
      const unlocked = updateProgress((p) => {
        const after = { ...p, plays: p.plays + 1, wins: p.wins + (won || friend ? 1 : 0) };
        if (opponent === "friend") return withAwards(after, duelAwards(round, { person: true }));
        const record = p.duels[opponent] ?? { played: 0, won: 0 };
        return withAwards({ ...after, duels: { ...p.duels, [opponent]: { played: record.played + 1, won: record.won + (won ? 1 : 0) } } }, duelAwards(round, { against: opponent, person: won }));
      });
      return { title: friend ? `${names[round.winner!]} wins` : won ? "You win the table" : "Theirs, this time", tone: friend ? "neutral" : won ? "win" : "loss", kicker: friend ? "Duel for two" : `Duel, ${RIVALS[opponent].name}`, unlocked };
    },
  });

  const lean = (side: Side, way: Lean) => live && round.lean(side, way);

  useKeys(live, (event) => {
    const way = leanOf(event.key);
    if (!way) return false;
    if (!event.repeat) lean(friend && !LEFT_HAND[event.key] ? 1 : 0, way);
    return true;
  });

  return (
    <div ref={root} className={styles.play}>
      <div
        className={styles.catcher}
        onPointerDown={(event) => {
          // Two people can't share a mouse; the keys are theirs.
          if (friend) return;
          if (event.pointerType === "mouse") lean(0, event.button === 2 ? "\\" : "/");
          else lean(0, event.clientX < window.innerWidth / 2 ? "/" : "\\");
        }}
        onContextMenu={(event) => event.preventDefault()}
      />
      <div className={styles.duel}>
        {([0, 1] as const).map((side) => (
          <section key={side} className={styles.duelist} data-side={side} aria-label={`${names[side]}: ${score[side]} of ${DUEL_GOAL} flowers`}>
            <p>
              <strong>{names[side]}</strong>
              {friend && <kbd>{side ? "/  \\" : "Z  X"}</kbd>}
            </p>
            <Tally states={Array.from({ length: DUEL_GOAL }, (_, i) => (i < score[side] ? "lit" : "open"))} label={`${score[side]} of ${DUEL_GOAL}`} />
            <p className={styles.glass} aria-hidden="true">
              {Array.from({ length: MOST_GLASS }, (_, i) => (
                <span key={i} style={{ "--fill": `clamp(0, var(--glass-${side}, 2) - ${i}, 1)` } as React.CSSProperties} />
              ))}
            </p>
          </section>
        ))}
      </div>
      {!ending && !friend && (
        <div className={styles.keys}>
          <LeanKey lean="/" pressed={false} onPress={() => lean(0, "/")} />
          <p className={styles.tip}>Pink is yours. Keep the marble away from the blue.</p>
          <LeanKey lean="\" pressed={false} onPress={() => lean(0, "\\")} />
        </div>
      )}
      {ending && (
        <Results {...ending} unlocked={{ gameId: paneAndSimpleManifest.id, ids: ending.unlocked }} playAgainLabel="Rematch" onPlayAgain={onAgain} onMenu={onMenu} extras={[{ label: "Hear the table again", onSelect: hearAgain }]}>
          <p className={styles.total}>
            {round.score[0]} to {round.score[1]}
          </p>
          <p>{round.broken} {round.broken === 1 ? "pane" : "panes"} broken between you.</p>
        </Results>
      )}
    </div>
  );
}
