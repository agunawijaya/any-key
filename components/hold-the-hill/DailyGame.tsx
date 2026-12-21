"use client";

import { useCallback, useMemo } from "react";
import { ShareButton } from "@/components/kit/ShareButton";
import { battleAwards, dailyAwards } from "@/lib/hold-the-hill/awards";
import type { Battle } from "@/lib/hold-the-hill/battle";
import { dailyHill, dailyResult, dailyShare, openDailyHill } from "@/lib/hold-the-hill/daily";
import { commanderRecord, updateProgress, withAwards, type HillSettings, type Progress } from "@/lib/hold-the-hill/progress";
import type { Seat } from "@/lib/hold-the-hill/session";
import { COMMANDERS } from "./ClassicSetup";
import { BattleScreen, battleHeadline, battleToll, type Ending } from "./play/BattleScreen";
import ui from "./ui.module.css";

/*
 * The Daily Hill: one battle a day, the same field, wind and commander for
 * everyone. It can be fought again, but only the first result of the day
 * counts and is shared.
 */

type Props = { progress: Progress; settings: HillSettings; onMenu: () => void; onBriefing: () => void };

/** What today's hill is, before the battle. */
export function DailyBriefing({ progress, onStart, onBack }: { progress: Progress; onStart: () => void; onBack: () => void }) {
  const today = dailyHill();
  const played = progress.daily[today.key];
  const commander = COMMANDERS.find((c) => c.id === today.commander);
  return (
    <section className={ui.panel} aria-labelledby="hh-daily">
      <p className={ui.kicker}>Daily Hill #{today.number}</p>
      <h2 id="hh-daily" className={ui.title}>
        Today&rsquo;s hill
      </h2>
      <p className={ui.lede}>
        The same hill, wind and enemy for everyone today. Against you: the {commander?.name.toLowerCase()} commander. {today.wind.kind === "varying" ? "The wind will change between shots." : "The wind holds steady."}
      </p>
      {played && (
        <>
          <p className={ui.note}>{played.won ? `You held it in ${played.shots} ${played.shots === 1 ? "shot" : "shots"}, with ${played.men} men left.` : "You lost today’s hill. You can fight it again; the first result is the one that counts."}</p>
          <div className={ui.row}>
            <ShareButton text={played.share} label="Share today’s result" className={ui.button} />
          </div>
        </>
      )}
      <div className={ui.row}>
        <button type="button" className={`${ui.button} ${ui.primary}`} onClick={onStart}>
          {played ? "Fight it again" : "To the guns"}
        </button>
        <button type="button" className={ui.button} onClick={onBack}>
          Back
        </button>
      </div>
    </section>
  );
}

export function DailyGame({ progress, settings, onMenu, onBriefing }: Props) {
  const today = useMemo(() => dailyHill(), []);
  const seats = useMemo<[Seat, Seat]>(() => [{ kind: "player" }, { kind: "cpu", commander: today.commander }], [today]);
  const opened = useMemo(() => openDailyHill(today), [today]);
  const firstToday = !progress.daily[today.key];

  const onOver = useCallback(
    (battle: Battle): Ending => {
      const result = dailyResult(today, battle);
      const { won } = result;
      const shots = result.marks.length;
      const share = dailyShare(result);
      const unlocked = updateProgress((p) => {
        let after: Progress = { ...p, plays: p.plays + 1, wins: p.wins + (won ? 1 : 0) };
        after = commanderRecord(after, today.commander, won);
        // Only the first battle of the day counts towards the record and the share.
        if (!p.daily[today.key]) after = { ...after, daily: { ...after.daily, [today.key]: { won, shots, men: battle.men[0], share } } };
        const wins = Object.values(after.daily).filter((d) => d.won).length;
        return withAwards(after, [...battleAwards({ battle, humans: [0], mode: "daily" }), ...dailyAwards(wins)]);
      });
      return {
        title: battleHeadline(battle, seats),
        tone: won ? "win" : "loss",
        kicker: `Daily Hill #${today.number}${firstToday ? "" : " · again"}`,
        body: <p className={ui.note}>{battleToll(battle)}</p>,
        playAgainLabel: "Back to today’s hill",
        onPlayAgain: onBriefing,
        unlocked,
        extras: firstToday ? [{ label: "Share", node: <ShareButton text={share} label="Share result" className={ui.button} /> }] : undefined,
      };
    },
    [today, seats, firstToday, onBriefing],
  );

  return (
    <BattleScreen
      seed={today.seed}
      opened={opened}
      seats={seats}
      label={`Daily Hill #${today.number}`}
      camera={settings.camera === "field" ? "field" : "follow"}
      guide={settings.guide}
      onOver={onOver}
      onMenu={onMenu}
    />
  );
}
