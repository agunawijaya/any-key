"use client";

import { habitLine, habitName, shownHabits, type BullBill } from "@/lib/sol-y-sombra/bulls";
import { Contest, CONTEST_MOVE_LIST, CONTEST_MOVES } from "@/lib/sol-y-sombra/contest";
import { Course, RASET_LIST, RASETS, type RasetId } from "@/lib/sol-y-sombra/course";
import type { RecorteMove } from "@/lib/sol-y-sombra/rig/recortes";
import { QUALITIES, WORK, type Work } from "@/lib/sol-y-sombra/rules";
import { TRADITIONS, type TraditionId } from "@/lib/sol-y-sombra/traditions";
import { SWING, THRESHOLDS, type Cap, type Tier } from "@/lib/sol-y-sombra/verdict";
import panel from "../panel.module.css";
import { RasetIcon, RecorteIcon } from "./traditionIcons";
import styles from "./play.module.css";

/*
 * The printed cards for the Course Camarguaise and the Recortes: the bull's
 * bill, what is still on its horns (and what each prize stands at), the
 * jury's scores, the crowd's mood, and the choices with exactly the odds
 * the engine will roll. In the Arena, a pad over the ring to press on.
 */

const percent = (p: number) => `${Math.round(p * 100)}%`;
const signed = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(1)}`;

/** The bill for the bull: its name, its quality, the habits that matter in this tradition. */
export function BillCard({ bull, number, tradition, tourneur }: { bull: BullBill; number: number; tradition: TraditionId; tourneur?: Work }) {
  const q = QUALITIES[bull.quality];
  return (
    <section className={styles.card} aria-label={`The bull, ${bull.name}`}>
      <p className={panel.kicker}>
        {TRADITIONS[tradition].name} · No. {number}
      </p>
      <h2 className={styles.cardTitle}>{bull.name}</h2>
      <p className={styles.cardLine}>
        <strong>{q.name}.</strong> {q.line}
      </p>
      <ul className={styles.tells}>
        {shownHabits(bull, tradition).map((h) => (
          <li key={h}>
            <strong>{habitName(h)}.</strong> <span>{habitLine(h, tradition)}</span>
          </li>
        ))}
      </ul>
      <p className={styles.cardNumbers}>
        Danger ×{q.danger.toFixed(2)} · the crowd credits {q.credit === 0 ? "nothing" : `+${q.credit}`} for him
      </p>
      {tourneur && (
        <div className={styles.crews}>
          <p className={panel.kicker}>Your tourneur</p>
          <p className={styles.crewLine}>
            <strong>{WORK[tourneur].name}.</strong> {tourneurLine(tourneur)}
          </p>
        </div>
      )}
    </section>
  );
}

function tourneurLine(work: Work) {
  if (work <= 2) return "He sets the bull square to your line: rasets on his call snatch more often, and he draws it off you at the boards.";
  if (work === 3) return "He does what's needed, no more.";
  return "He leaves the bull badly placed: rasets on his call snatch less often, and he is slow to draw it off you.";
}

/** The crowd's mood for any tradition: the meter, where each award begins, the band the one roll will land in, and what makes it up. */
export function CrowdCard({ total, rows, cap, tradition, footer }: { total: number; rows: [string, number][]; cap: Cap; tradition: TraditionId; footer: string }) {
  const top = 30;
  const at = (v: number) => `${(Math.max(0, Math.min(top, v)) / top) * 100}%`;
  const tiers = TRADITIONS[tradition].tiers;
  const now = Math.min(tierAt(total), cap) as Tier;
  return (
    <section className={styles.card} aria-label={`The crowd's mood: ${total.toFixed(1)}`}>
      <p className={panel.kicker}>The crowd</p>
      <div className={styles.meter} aria-hidden="true">
        <div className={styles.meterFill} style={{ width: at(total) }} />
        <div className={styles.meterBand} style={{ left: at(total - SWING), width: `${((2 * SWING) / top) * 100}%` }} />
        {([1, 2, 3] as const).map((t) => (
          <div key={t} className={styles.meterMark} style={{ left: at(THRESHOLDS[t]) }} data-locked={t > cap}>
            <span>{TRADITIONS[tradition].short[t]}</span>
          </div>
        ))}
      </div>
      <p className={styles.meterTotal}>
        <strong>{total.toFixed(1)}</strong> · {tiers[now].name.toLowerCase()} if the crowd decided now
      </p>
      <dl className={styles.meterRows}>
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{signed(value)}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.cardNumbers}>{footer}</p>
    </section>
  );
}

const tierAt = (total: number) => (total >= THRESHOLDS[3] ? 3 : total >= THRESHOLDS[2] ? 2 : total >= THRESHOLDS[1] ? 1 : 0);


/** What is still on the horns, and the prize on each. */
export function HornsCard({ course }: { course: Course }) {
  const target = course.target;
  return (
    <section className={styles.card} aria-label="The attributes and their prizes">
      <p className={panel.kicker}>On the horns · {course.points} points won</p>
      <ul className={styles.prizes}>
        {course.attributes.map((a, i) => (
          <li key={i} data-taken={a.takenOn !== null || undefined} data-next={a === target || undefined}>
            <span>{a.name}</span>
            <strong>{a.takenOn !== null ? `taken, raset ${a.takenOn}` : `${a.prize} pts`}</strong>
          </li>
        ))}
      </ul>
      <p className={styles.cardNumbers}>
        {course.phase === "raset"
          ? `Raset ${course.rasets + 1} of 8 · past his ${course.nextSide}${course.catches ? " · shaken" : ""}`
          : `${course.rasets} rasets · ${course.coups} into the boards`}
      </p>
    </section>
  );
}

/** The jury's scores so far. */
export function JuryCard({ contest }: { contest: Contest }) {
  return (
    <section className={styles.card} aria-label={`The jury: ${contest.score.toFixed(1)}`}>
      <p className={panel.kicker}>The jury · out of ten a move</p>
      <ul className={styles.prizes}>
        {contest.history.map((r) => (
          <li key={r.number} data-taken={r.outcome !== "caught" || undefined}>
            <span>
              {r.number}. {CONTEST_MOVES[r.move].name}
              {r.outcome === "close" ? ", close" : r.outcome === "caught" ? ", caught" : ""}
            </span>
            <strong>{r.score.toFixed(1)}</strong>
          </li>
        ))}
        {contest.movesLeft > 0 && (
          <li data-next>
            <span>
              {contest.moves + 1}. next, by his {contest.nextSide}
            </span>
            <strong>…</strong>
          </li>
        )}
      </ul>
      <p className={styles.cardNumbers}>
        Total <strong>{contest.score.toFixed(1)}</strong> · {contest.movesLeft} of {contest.length} charges left{contest.catches ? " · shaken" : ""}
      </p>
    </section>
  );
}

function Odds({ label, value, tone }: { label: string; value: number; tone: "risk" | "good" }) {
  return (
    <div className={styles.odds} data-tone={tone}>
      <span>{label}</span>
      <span className={styles.oddsBar} aria-hidden="true">
        <span style={{ width: `${Math.max(2, Math.round(value * 100))}%` }} />
      </span>
      <strong>{percent(value)}</strong>
    </div>
  );
}

export function RasetTray({ course, onRaset }: { course: Course; onRaset: (line: RasetId) => void }) {
  const target = course.target;
  return (
    <div className={styles.tray} role="group" aria-label={`Choose the raset for ${target?.name.toLowerCase() ?? "the horns"}`}>
      {RASET_LIST.map((id, i) => {
        const spec = RASETS[id];
        const odds = course.rasetOdds(id);
        return (
          <button key={id} type="button" className={styles.choice} onClick={() => onRaset(id)} data-autofocus={i === 0 || undefined}>
            <span className={styles.choiceHead}>
              <kbd className={panel.key}>{i + 1}</kbd>
              <span className={styles.choiceName}>{spec.name}</span>
            </span>
            <RasetIcon line={id} />
            <span className={styles.choiceLine}>{spec.line}</span>
            <Odds label="Snatch" value={odds.snatch} tone="good" />
            <Odds label="Caught" value={odds.caught} tone="risk" />
            <span className={styles.choiceGain}>
              {target?.name ?? "—"}: {course.prize} pts · crowd +{spec.daring.toFixed(1)} for the run
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function RecorteTray({ contest, onMove }: { contest: Contest; onMove: (move: RecorteMove) => void }) {
  return (
    <div className={styles.tray} role="group" aria-label={`Choose the move for charge ${contest.moves + 1}`}>
      {CONTEST_MOVE_LIST.map((id, i) => {
        const spec = CONTEST_MOVES[id];
        const odds = contest.moveOdds(id);
        const score = contest.moveScore(id);
        return (
          <button key={id} type="button" className={styles.choice} onClick={() => onMove(id)} data-autofocus={i === 0 || undefined}>
            <span className={styles.choiceHead}>
              <kbd className={panel.key}>{i + 1}</kbd>
              <span className={styles.choiceName}>{spec.name}</span>
            </span>
            <RecorteIcon move={id} />
            <Odds label="Caught" value={odds.caught} tone="risk" />
            <Odds label="Close" value={odds.close * (1 - odds.caught)} tone="good" />
            <span className={styles.choiceGain}>
              Jury {score.clean.toFixed(1)}, close {score.close.toFixed(1)}
              {score.repeated ? " · seen already" : ""}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** The Arena: press anywhere on the ring (or Space) when the moment comes. */
export function PressPad({ onPress }: { onPress: () => void }) {
  return <div className={styles.arenaPad} aria-hidden="true" onPointerDown={() => onPress()} />;
}

export function PressHint({ line, assist }: { line: string; assist: boolean }) {
  return (
    <div className={styles.arenaHint} aria-live="polite">
      <p>
        {line} Press <kbd className={panel.key}>Space</kbd> or click the ring{assist ? " when the ring on the sand turns white" : ""}.
      </p>
    </div>
  );
}
