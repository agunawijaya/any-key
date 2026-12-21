"use client";

import { useCallback, useMemo, useState } from "react";
import { battleAwards, warAwards } from "@/lib/hold-the-hill/awards";
import type { Battle } from "@/lib/hold-the-hill/battle";
import { BATTLES_PER_SEASON, currentBattle, openBattle, recordWarBattle, seasonSummaries, startWar, TOTAL_BATTLES, warOver, warTotals, warWinner, type Season, type War } from "@/lib/hold-the-hill/longWar";
import { commanderRecord, updateProgress, withAwards, type Progress } from "@/lib/hold-the-hill/progress";
import type { Seat } from "@/lib/hold-the-hill/session";
import { Backdrop } from "./Backdrop";
import { COMMANDERS } from "./ClassicSetup";
import { BattleScreen, battleHeadline, battleToll, COMPANY_NAMES, type Ending } from "./play/BattleScreen";
import type { CameraMode } from "./play/camera";
import ui from "./ui.module.css";

/*
 * The Long War: three seasons of three battles against the computer, the
 * cautious commander in spring, the methodical one in summer, the
 * aggressive one in autumn. Every man lost stays lost; reinforcements come
 * each season, and a few volunteers join the side that won. Between
 * battles the war's ledger is on the table; a war under way is saved and
 * can be taken up again from the game menu.
 */

const SEASON_NAMES: Record<Season, string> = { spring: "Spring", summer: "Summer", autumn: "Autumn" };
const WEATHER: Record<Season, string> = {
  spring: "Light winds that wander between shots",
  summer: "A steady breeze all battle",
  autumn: "Strong winds, changing every shot",
};

const freshSeed = () => Math.random().toString(36).slice(2, 10);

type Props = { progress: Progress; onMenu: () => void };

export function LongWar({ progress, onMenu }: Props) {
  const [war, setWar] = useState<War | null>(progress.war.current);
  const [fighting, setFighting] = useState(false);

  const begin = () => {
    const fresh = startWar(freshSeed());
    updateProgress((p) => ({ ...p, war: { ...p.war, current: fresh } }));
    setWar(fresh);
  };
  const abandon = () => {
    updateProgress((p) => ({ ...p, war: { ...p.war, current: null } }));
    setWar(null);
  };

  if (war && fighting)
    return (
      <WarBattle
        war={war}
        camera={progress.settings.camera === "field" ? "field" : "follow"}
        guide={progress.settings.guide}
        onDone={(next) => {
          setWar(next);
          setFighting(false);
        }}
        onMenu={onMenu}
      />
    );

  return (
    <>
      <Backdrop />
      <div className={ui.over}>{war ? <Ledger war={war} onFight={() => setFighting(true)} onAbandon={abandon} onNew={begin} onBack={onMenu} /> : <Intro onBegin={begin} onBack={onMenu} />}</div>
    </>
  );
}

function Intro({ onBegin, onBack }: { onBegin: () => void; onBack: () => void }) {
  return (
    <section className={ui.panel} aria-labelledby="hh-war">
      <p className={ui.kicker}>The Long War</p>
      <h2 id="hh-war" className={ui.title}>
        Three seasons on the hill
      </h2>
      <p className={ui.lede}>
        Nine battles against the computer, one commander each season. Your company carries its losses from battle to battle: the men who fall or walk away are gone. Twenty-five recruits come up each season, and a few volunteers join whoever wins. Win more battles than they do, or break their company, and the hill is yours.
      </p>
      <div className={ui.row}>
        <button type="button" className={`${ui.button} ${ui.primary}`} onClick={onBegin}>
          Begin the war
        </button>
        <button type="button" className={ui.button} onClick={onBack}>
          Back
        </button>
      </div>
    </section>
  );
}

/** The war's ledger: where it stands, who is next, and what it has cost each side so far. */
function Ledger({ war, onFight, onAbandon, onNew, onBack }: { war: War; onFight: () => void; onAbandon: () => void; onNew: () => void; onBack: () => void }) {
  const over = warOver(war);
  const totals = warTotals(war);
  const brief = over ? null : currentBattle(war);
  const commander = brief ? COMMANDERS.find((c) => c.id === brief.opponent) : null;
  const winner = warWinner(war);
  const heading = over ? (winner === 0 ? "The hill is yours" : winner === 1 ? "The hill is lost" : "Neither side holds the hill") : `${SEASON_NAMES[brief!.season]} · battle ${(brief!.index % BATTLES_PER_SEASON) + 1} of ${BATTLES_PER_SEASON}`;
  return (
    <section className={`${ui.panel} ${ui.wide}`} aria-labelledby="hh-ledger">
      <p className={ui.kicker}>The Long War · battle {Math.min(war.fought + 1, TOTAL_BATTLES)} of {TOTAL_BATTLES}</p>
      <h2 id="hh-ledger" className={ui.title}>
        {heading}
      </h2>
      {brief && commander && (
        <p className={ui.lede}>
          Against the {commander.name.toLowerCase()} commander. {WEATHER[brief.season]}. You take {brief.men[0]} men to the hill; they bring {brief.men[1]}.
        </p>
      )}
      {over && <p className={ui.lede}>{war.end?.reason === "company-broken" ? `The ${COMPANY_NAMES[war.end.broken]} company could no longer take the field.` : "Winter ends the campaign."}</p>}
      <dl className={ui.facts}>
        <Fact label="Battles won" value={`${totals[0].battlesWon}–${totals[1].battlesWon}`} />
        <Fact label="Your losses" value={`${totals[0].casualties} fell, ${totals[0].deserters} left`} />
        <Fact label="Their losses" value={`${totals[1].casualties} fell, ${totals[1].deserters} left`} />
        <Fact label="Shots fired" value={`${totals[0].shots} to ${totals[1].shots}`} />
      </dl>
      {seasonSummaries(war).length > 0 && (
        <p className={ui.note}>
          {seasonSummaries(war)
            .map((s) => `${SEASON_NAMES[s.season]}: ${s.totals[0].battlesWon}–${s.totals[1].battlesWon} in ${s.battles} ${s.battles === 1 ? "battle" : "battles"}`)
            .join(" · ")}
        </p>
      )}
      <div className={ui.row}>
        {over ? (
          <button type="button" className={`${ui.button} ${ui.primary}`} onClick={onNew}>
            A new war
          </button>
        ) : (
          <button type="button" className={`${ui.button} ${ui.primary}`} onClick={onFight}>
            To the guns
          </button>
        )}
        <button type="button" className={ui.button} onClick={onBack}>
          Game menu
        </button>
        {!over && (
          <button type="button" className={ui.link} onClick={onAbandon}>
            Abandon this war
          </button>
        )}
      </div>
    </section>
  );
}

function WarBattle({ war, camera, guide, onDone, onMenu }: { war: War; camera: CameraMode; guide: boolean; onDone: (war: War) => void; onMenu: () => void }) {
  const opened = useMemo(() => openBattle(war), [war]);
  const seed = `${war.seed}/${opened.brief.index}`;
  const seats = useMemo<[Seat, Seat]>(() => [{ kind: "player" }, { kind: "cpu", commander: opened.brief.opponent }], [opened]);
  const [next, setNext] = useState<War | null>(null);

  const onOver = useCallback(
    (battle: Battle): Ending => {
      const after = recordWarBattle(war, battle);
      const over = warOver(after);
      const won = battle.outcome!.winner === 0;
      const unlocked = updateProgress((p) => {
        let progress: Progress = { ...p, plays: p.plays + 1, wins: p.wins + (won ? 1 : 0) };
        progress = commanderRecord(progress, opened.brief.opponent, won);
        const finished = over ? { fought: p.war.fought + 1, won: p.war.won + (warWinner(after) === 0 ? 1 : 0), unbroken: p.war.unbroken } : {};
        progress = { ...progress, war: { ...p.war, ...finished, current: over ? null : after } };
        return withAwards(progress, [...battleAwards({ battle, humans: [0], mode: "long-war" }), ...warAwards(after)]);
      });
      setNext(after);
      const totals = warTotals(after);
      return {
        title: battleHeadline(battle, seats),
        tone: won ? "win" : "loss",
        kicker: `The Long War · ${SEASON_NAMES[opened.brief.season]} · battles ${totals[0].battlesWon}–${totals[1].battlesWon}`,
        body: <p className={ui.note}>{battleToll(battle)}</p>,
        playAgainLabel: over ? "How the war ended" : "Back to the war",
        onPlayAgain: () => onDone(after),
        unlocked,
      };
    },
    [war, opened, seats, onDone],
  );

  return (
    <BattleScreen
      key={seed}
      seed={seed}
      opened={opened}
      seats={seats}
      label={`The Long War · ${SEASON_NAMES[opened.brief.season]} · battle ${opened.brief.index + 1} of ${TOTAL_BATTLES}`}
      camera={camera}
      guide={guide}
      onOver={onOver}
      onMenu={() => {
        if (next) onDone(next);
        onMenu();
      }}
    />
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className={ui.fact}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
