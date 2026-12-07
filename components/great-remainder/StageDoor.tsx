"use client";

import { useState } from "react";
import { inksFor } from "./art/inks";
import { Magician } from "./art/magician/Magician";
import { POSES } from "./art/magician/rig";
import { VARIANTS } from "./art/magician/variants";
import { Stage } from "./art/Stage";
import { FONT_STACKS } from "./fonts";
import styles from "./GreatRemainder.module.css";
import { useDark, useEscBack, useStageVisible } from "./hooks";
import menu from "./menu.module.css";
import { breathe, useStageClock } from "./theatre/motion";
import { Line, Patter } from "./ui/Patter";
import { Scene } from "./ui/Scene";

/*
 * The stage door, where the player picks tonight's magician. All three stand
 * in a row; the one picked steps forward into the light. The choice lives in
 * the game's settings and can change any evening.
 */

/** The stage door: all three magicians in a row, and the player picks tonight's. */
export function StageDoor({ chosen, first, onChoose, onBack }: { chosen: string; first: boolean; onChoose: (id: string) => void; onBack?: () => void }) {
  const dark = useDark();
  const running = useStageVisible();
  const [pick, setPick] = useState(chosen);
  useEscBack(onBack ?? null);
  return <StageDoorView dark={dark} running={running} pick={pick} setPick={setPick} first={first} onChoose={onChoose} onBack={onBack} />;
}

const CAST_NOTES: Record<string, string> = {
  vesper: "Crimson tailcoat, gold braid, a top hat worn at an angle. Quick, warm, never misses a remainder.",
  orlando: "Forty years on the boards, a cape full of stars and a moustache with opinions. Kind to beginners.",
  marigold: "The youngest name on the bill, all quiff and green velvet. Treats every trick like a magic firework.",
};
const PLACES = [650, 960, 1270];
const LINEUP_POSES = [POSES.welcome, POSES.bow, POSES.concentrate];

function StageDoorView({
  dark,
  running,
  pick,
  setPick,
  first,
  onChoose,
  onBack,
}: {
  dark: boolean;
  running: boolean;
  pick: string;
  setPick: (id: string) => void;
  first: boolean;
  onChoose: (id: string) => void;
  onBack?: () => void;
}) {
  const time = useStageClock(running);
  const inks = inksFor(dark);
  const at = VARIANTS.findIndex((v) => v.id === pick);
  const theatre = (
    <Stage
      inks={inks}
      dark={dark}
      label="Three magicians stand in a row on the poster stage: Madame Vesper, The Old Professor and Kit Marigold."
      burst={{ x: PLACES[at] ?? 960, y: 520 }}
      burstTurn={time * 1.5}
      curtain={1}
      lighting={dark ? { kind: "spot", at: { x: PLACES[at] ?? 960, y: 600 }, radius: 300 } : { kind: "daylight" }}
      ribbon="WHO'S ON TONIGHT?"
      billing="Madame Vesper · The Old Professor · Kit Marigold"
      performer={
        <g>
          {VARIANTS.map((v, i) => (
            <g key={v.id} onClick={() => setPick(v.id)} style={{ cursor: "pointer" }} opacity={dark || v.id === pick ? 1 : 0.92}>
              <Magician variant={v} pose={breathe(v.id === pick ? POSES.welcome : LINEUP_POSES[i], time + i)} x={PLACES[i]} y={690} scale={0.66} ink={inks.ink} />
            </g>
          ))}
        </g>
      }
      air={
        <g>
          {VARIANTS.map((v, i) => (
            <text
              key={v.id}
              x={PLACES[i]}
              y={905}
              textAnchor="middle"
              fontFamily={FONT_STACKS.banner}
              fontSize={v.id === pick ? 29 : 24}
              fill={v.id === pick ? inks.goldLight : "#fbf0d4"}
              stroke={inks.ink}
              strokeWidth={7}
              paintOrder="stroke"
            >
              {v.label}
            </text>
          ))}
        </g>
      }
    />
  );
  return (
    <Scene theatre={theatre} label="Choose a magician">
      <p className={styles.kicker}>{first ? "Before the curtain rises" : "The stage door"}</p>
      <h2 className={styles.heading}>Who&rsquo;s on tonight?</h2>
      <Patter speaker="The stage manager">
        <Line>{first ? "Three magicians are waiting in the wings. Pick one to perform for you; you can swap them any time." : "Any of them knows every trick in the book."}</Line>
      </Patter>
      <div className={menu.cast} role="group" aria-label="Magicians">
        {VARIANTS.map((v) => (
          <button key={v.id} type="button" className={menu.castCard} aria-pressed={v.id === pick} onClick={() => setPick(v.id)}>
            <span className={menu.castName}>{v.label}</span>
            <span className={menu.castText}>{CAST_NOTES[v.id]}</span>
          </button>
        ))}
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.button} data-primary onClick={() => onChoose(pick)}>
          {first ? "Raise the curtain" : `Tonight: ${VARIANTS[at]?.label ?? ""}`}
        </button>
        {onBack && (
          <button type="button" className={styles.button} onClick={onBack}>
            ← Game menu <span className={styles.keyHint}>Esc</span>
          </button>
        )}
      </div>
    </Scene>
  );
}
