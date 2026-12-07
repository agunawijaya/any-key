"use client";

import { ACTS, type ActId } from "@/lib/great-remainder/acts";
import type { Progress } from "@/lib/great-remainder/progress";
import { usePlayScreen } from "@/components/kit/shell-context";
import { POSES } from "./art/magician/rig";
import { CardFan } from "./art/Props";
import styles from "./GreatRemainder.module.css";
import { useDark, useEscBack, useMagician, useStageVisible } from "./hooks";
import { CheckIcon, LockIcon, StarIcon } from "./icons";
import menu from "./menu.module.css";
import { Theatre } from "./theatre/Theatre";
import { Line, Patter } from "./ui/Patter";
import { Scene } from "./ui/Scene";

/*
 * The book of tricks: the contents page. Every built act can be watched from
 * the start; the ones later prompts will add are printed as "coming". The
 * next act in story order is marked, but nothing is locked away.
 */

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];

export function Book({ progress, onAct, onMenu }: { progress: Progress; onAct: (id: ActId) => void; onMenu: () => void }) {
  const dark = useDark();
  const magician = useMagician();
  const running = useStageVisible();
  usePlayScreen(null);
  useEscBack(onMenu);
  const unseen = ACTS.find((a) => a.ready && !progress.acts[a.id].showSeen);
  const suggested = unseen ?? ACTS.find((a) => a.ready && !progress.acts[a.id].mastered);

  const theatre = (
    <Theatre
      dark={dark}
      variant={magician}
      pose={POSES.present}
      curtain={0}
      running={running}
      label={`${magician.label} before the closed curtain, presenting the book of tricks.`}
      ribbon="THE BOOK OF TRICKS"
      billing="Seven tricks · each one shown, explained and taught"
      inLeft={(inks) => <CardFan inks={inks} />}
    />
  );

  return (
    <Scene theatre={theatre} label="The book of tricks">
      <p className={styles.kicker}>The Show</p>
      <h2 className={styles.heading}>The book of tricks</h2>
      <Patter speaker={magician.label}>
        <Line>
          {unseen
            ? `Every trick in three parts: I perform it, I show you how, then you perform it. Shall we begin with ${unseen.title}?`
            : "You have seen every trick I can do tonight. Practise them until the crowd can't tell us apart."}
        </Line>
      </Patter>
      <ol className={menu.contents}>
        {ACTS.map((act) => {
          const p = progress.acts[act.id];
          return (
            <li key={act.id}>
              <button type="button" className={menu.act} disabled={!act.ready} aria-current={act === suggested ? "true" : undefined} onClick={() => onAct(act.id)}>
                <span className={menu.actNumber} aria-hidden>
                  {ROMAN[act.number - 1]}
                </span>
                <span className={menu.actTitle}>{act.title}</span>
                <span className={menu.actSecret}>{act.ready ? act.teaser : `Coming soon · ${act.secret}`}</span>
                {act.ready ? (
                  <span className={menu.marks}>
                    <Mark done={p.showSeen}>Show</Mark>
                    <Mark done={p.revealSeen}>Reveal</Mark>
                    <Mark done={p.mastered} star>
                      {p.mastered ? "Mastered" : `Apprentice ${Math.min(p.cleanPerformances, 3)}/3`}
                    </Mark>
                  </span>
                ) : (
                  <span className={menu.marks}>
                    <span className={menu.markChip}>
                      <LockIcon size={12} /> In rehearsal
                    </span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={onMenu}>
          ← Game menu <span className={styles.keyHint}>Esc</span>
        </button>
      </div>
    </Scene>
  );
}

function Mark({ done, star = false, children }: { done: boolean; star?: boolean; children: React.ReactNode }) {
  return (
    <span className={menu.markChip} data-done={done ? "" : undefined}>
      {done && (star ? <StarIcon size={12} /> : <CheckIcon size={12} />)} {children}
    </span>
  );
}
