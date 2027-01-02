"use client";

import { useCallback, useMemo, useState } from "react";
import { ShareButton } from "@/components/kit/ShareButton";
import { Stars } from "@/components/kit/Stars";
import { campaignAwards, dailyAwards } from "@/lib/five-tanks/awards";
import { COMMANDERS } from "@/lib/five-tanks/commander";
import { arenaMatch, CAMPAIGN, campaignMatch, classicMatch, dailyBattle, dailyMatch, dailyShare, starsFor, type Match } from "@/lib/five-tanks/modes";
import { updateProgress, withAwards, type Progress, type TanksSettings } from "@/lib/five-tanks/progress";
import type { World } from "@/lib/five-tanks/world";
import { BattleScreen, type Ending } from "./play/BattleScreen";
import { BattleNumbers, headline, recordBattle, tone } from "./play/outcome";
import ui from "./ui.module.css";

/*
 * The modes around the battle screen: each sets up its match, and when the
 * battle is over keeps the record and says what the results show.
 */

const freshSeed = () => Math.random().toString(36).slice(2, 10);

/** Classic (the open field) or Arena (any field): one battle, against a commander or a friend, as often as you like. */
export function SkirmishGame({ kind, settings, onMenu }: { kind: "classic" | "arena"; settings: TanksSettings; onMenu: () => void }) {
  const [seed, setSeed] = useState(freshSeed);
  const match = useMemo<Match>(
    () => (kind === "classic" ? classicMatch(settings.opponent, settings.skill, seed) : arenaMatch(settings.arena, settings.opponent, settings.skill, seed)),
    [kind, settings.opponent, settings.skill, settings.arena, seed],
  );
  const again = useCallback(() => setSeed(freshSeed()), []);

  const onOver = useCallback(
    (world: World): Ending => {
      const won = world.winner === 0;
      const unlocked = updateProgress((p) => {
        const after = recordBattle(p, world, match);
        const record = after[kind];
        return { ...after, [kind]: { played: record.played + 1, won: record.won + (won ? 1 : 0) } };
      });
      return {
        title: headline(world, match),
        tone: tone(world, match),
        kicker: match.label,
        body: <BattleNumbers world={world} />,
        playAgainLabel: "Another battle",
        onPlayAgain: again,
        unlocked,
      };
    },
    [match, kind, again],
  );

  return <BattleScreen key={match.seed} match={match} settings={settings} onOver={onOver} onMenu={onMenu} pauseItems={[{ label: "Start this battle again", onSelect: again, startsOver: true }]} />;
}

export function CampaignGame({ index, settings, onMenu, onNext, onMap }: { index: number; settings: TanksSettings; onMenu: () => void; onNext: (index: number) => void; onMap: () => void }) {
  const [seed, setSeed] = useState(freshSeed);
  const match = useMemo(() => campaignMatch(index, seed), [index, seed]);
  const stage = CAMPAIGN[index];
  const again = useCallback(() => setSeed(freshSeed()), []);

  const onOver = useCallback(
    (world: World): Ending => {
      const stars = starsFor(world, 0);
      let best = 0;
      const unlocked = updateProgress((p) => {
        const after = recordBattle(p, world, match);
        best = Math.max(after.campaign[index] ?? 0, stars);
        const campaign = { ...after.campaign, [index]: best };
        return withAwards({ ...after, campaign }, campaignAwards(campaign));
      });
      const last = index === CAMPAIGN.length - 1;
      const won = stars > 0;
      return {
        title: won ? (last ? "The last field is yours" : headline(world, match)) : headline(world, match),
        tone: won ? "win" : "loss",
        kicker: match.label,
        body: (
          <>
            {won && (
              <p className={ui.starsLine}>
                <Stars value={stars} size={22} /> <span>{stars === 3 ? "Not a tank lost" : stars === 2 ? "Three tanks or more left" : "Won. Keep three tanks for the next star"}</span>
              </p>
            )}
            <BattleNumbers world={world} />
          </>
        ),
        playAgainLabel: won && !last ? "Next field" : "Fight it again",
        onPlayAgain: won && !last ? () => onNext(index + 1) : again,
        unlocked,
        extras: [{ label: "Campaign map", onSelect: onMap }],
      };
    },
    [match, index, again, onNext, onMap],
  );

  return (
    <BattleScreen
      key={`${index}/${seed}`}
      match={match}
      settings={settings}
      goal={`${COMMANDERS[stage.commander].name} · ${stage.brief}`}
      onOver={onOver}
      onMenu={onMenu}
      pauseItems={[
        { label: "Start this field again", onSelect: again, startsOver: true },
        { label: "Campaign map", onSelect: onMap, leavesRound: true },
      ]}
    />
  );
}

export function DailyGame({ progress, settings, onMenu, onBriefing }: { progress: Progress; settings: TanksSettings; onMenu: () => void; onBriefing: () => void }) {
  const today = useMemo(() => dailyBattle(), []);
  const match = useMemo(() => dailyMatch(today), [today]);
  const firstToday = !progress.daily[today.key];

  const onOver = useCallback(
    (world: World): Ending => {
      const won = world.winner === 0;
      const result = { won, left: world.left[0], seconds: world.time, enemyLeft: world.left[1] };
      const share = dailyShare(today, result);
      const unlocked = updateProgress((p) => {
        let after = recordBattle(p, world, match);
        // Only the first battle of the day counts towards the record and the share.
        if (!p.daily[today.key]) after = { ...after, daily: { ...after.daily, [today.key]: { won, left: result.left, seconds: result.seconds, share } } };
        const wins = Object.values(after.daily).filter((d) => d.won).length;
        return withAwards(after, dailyAwards(wins));
      });
      return {
        title: headline(world, match),
        tone: won ? "win" : "loss",
        kicker: `Daily Battle #${today.number}${firstToday ? "" : " · again"}`,
        body: <BattleNumbers world={world} />,
        playAgainLabel: "Back to today’s battle",
        onPlayAgain: onBriefing,
        unlocked,
        extras: firstToday ? [{ label: "Share", node: <ShareButton text={share} label="Share result" className={ui.button} /> }] : undefined,
      };
    },
    [today, match, firstToday, onBriefing],
  );

  return <BattleScreen match={match} settings={settings} goal={`${COMMANDERS[today.commander].name}, ${today.skill}. Win with as many tanks left as you can.`} onOver={onOver} onMenu={onMenu} />;
}
