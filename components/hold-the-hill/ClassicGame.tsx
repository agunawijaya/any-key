"use client";

import { useCallback, useMemo, useState } from "react";
import { battleAwards } from "@/lib/hold-the-hill/awards";
import { kitRandom } from "@/lib/hold-the-hill/basic";
import { nextFirstSide, startBattle, type Battle, type Side, type WindChoice } from "@/lib/hold-the-hill/battle";
import { commanderRecord, updateProgress, withAwards, type HillSettings } from "@/lib/hold-the-hill/progress";
import { recordBattle, seriesWinner, startSeries } from "@/lib/hold-the-hill/series";
import { isCpu, RULES_CLASSIC, type Seat } from "@/lib/hold-the-hill/session";
import { BattleScreen, battleHeadline, battleToll, COMPANY_NAMES, type Ending } from "./play/BattleScreen";
import ui from "./ui.module.css";

/*
 * A Classic game: one battle, or the best of three or five, against a
 * computer commander or a friend. Each battle is a new hill; the side that
 * lost opens the next one, as the 1982 program had it (after a near miss,
 * the winner does).
 */

type Props = { seed: string; settings: HillSettings; onMenu: () => void };

export function ClassicGame({ seed, settings, onMenu }: Props) {
  const seats = useMemo<[Seat, Seat]>(() => [{ kind: "player" }, settings.opponent === "friend" ? { kind: "player" } : { kind: "cpu", commander: settings.opponent }], [settings.opponent]);
  const wind: WindChoice = useMemo(() => (settings.wind === "varying" ? { kind: "varying", level: settings.level } : { kind: "fixed" }), [settings.wind, settings.level]);
  const [series, setSeries] = useState(() => startSeries(settings.series));
  const [index, setIndex] = useState(0);
  const [firstSide, setFirstSide] = useState<Side>(() => (kitRandom(`${seed}/coin`).next() < 0.5 ? 0 : 1));
  const [restarts, setRestarts] = useState(0);
  const battleSeed = `${seed}/${restarts}/${index}`;
  const opened = useMemo(() => {
    const random = kitRandom(`${battleSeed}/battle`);
    return { random, battle: startBattle(random, RULES_CLASSIC, wind, firstSide) };
  }, [battleSeed, wind, firstSide]);

  const hotSeat = !isCpu(seats[1]);
  const commander = isCpu(seats[1]) ? seats[1].commander : null;
  const wins = series.wins;
  // Between battles of a best-of, the score so far is what a new series would throw away.
  const seriesAtStake = settings.series > 1 && wins[0] + wins[1] > 0 && seriesWinner(series) === null;
  const label = settings.series === 1 ? undefined : `Best of ${settings.series} · ${COMPANY_NAMES[0]} ${wins[0]}–${wins[1]} ${COMPANY_NAMES[1]}`;

  const newGame = useCallback(() => {
    setSeries(startSeries(settings.series));
    setIndex(0);
    setRestarts((n) => n + 1);
  }, [settings.series]);

  const onOver = useCallback(
    (battle: Battle): Ending => {
      const outcome = battle.outcome!;
      const next = recordBattle(series, outcome);
      const winner = seriesWinner(next);
      const humans: Side[] = hotSeat ? [0, 1] : [0];
      const youWon = hotSeat || outcome.winner === 0;
      const unlocked = updateProgress((p) => {
        let after = {
          ...p,
          plays: p.plays + 1,
          wins: p.wins + (youWon ? 1 : 0),
          classic: { ...p.classic, battles: p.classic.battles + 1, won: p.classic.won + (outcome.winner === 0 ? 1 : 0), series: p.classic.series + (winner !== null && settings.series > 1 ? 1 : 0), seriesWon: p.classic.seriesWon + (winner === 0 && settings.series > 1 ? 1 : 0) },
        };
        if (commander) after = commanderRecord(after, commander, outcome.winner === 0);
        return withAwards(after, battleAwards({ battle, humans, mode: "classic" }));
      });
      setSeries(next);
      const toll = <p className={ui.note}>{battleToll(battle)}</p>;
      if (winner === null) {
        return {
          title: battleHeadline(battle, seats),
          tone: hotSeat ? "neutral" : youWon ? "win" : "loss",
          kicker: `Classic · battle ${index + 1} · ${COMPANY_NAMES[0]} ${next.wins[0]}–${next.wins[1]} ${COMPANY_NAMES[1]}`,
          body: toll,
          playAgainLabel: "Next battle",
          onPlayAgain: () => {
            setFirstSide(nextFirstSide(outcome));
            setIndex((i) => i + 1);
          },
          unlocked,
        };
      }
      const seriesLine = settings.series > 1 ? ` · ${next.wins[0]}–${next.wins[1]}` : "";
      return {
        title: settings.series > 1 ? (hotSeat ? `${COMPANY_NAMES[winner]} takes the series` : winner === 0 ? "You won the series" : "They won the series") : battleHeadline(battle, seats),
        tone: hotSeat ? "neutral" : winner === 0 ? "win" : "loss",
        kicker: `Classic · ${hotSeat ? "two players" : `against the ${commander} commander`}${seriesLine}`,
        body: toll,
        playAgainLabel: settings.series > 1 ? "A new series" : "A new battle",
        onPlayAgain: newGame,
        unlocked,
      };
    },
    [series, hotSeat, commander, settings.series, seats, index, newGame],
  );

  return (
    <BattleScreen
      key={battleSeed}
      seed={battleSeed}
      opened={opened}
      seats={seats}
      label={label}
      camera={settings.camera === "follow" ? "follow" : "field"}
      guide={settings.guide}
      onOver={onOver}
      onMenu={onMenu}
      seriesAtStake={seriesAtStake}
      pauseItems={[settings.series > 1 ? { label: "A new series", onSelect: newGame, startsOver: true, question: "Start a new series?" } : { label: "A new battle", onSelect: newGame, startsOver: true }]}
    />
  );
}
