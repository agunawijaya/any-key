"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { calibrate, fly, modelRelease, score, type MeterType } from "@/lib/dart-dare/meter";
import { averageOf, ORIGINAL_ODDS, RING_POINTS, STYLE_NAMES, THROW_STYLES, type Points, type ThrowStyle } from "@/lib/dart-dare/odds";
import { setPrefs } from "@/lib/kit/appearance";
import { createRng } from "@/lib/kit/rng";
import { roundFont, signFont } from "../fonts";
import { DEFAULT_DART, ThrowScene, type ThrowOutcome } from "../scene/ThrowScene";
import { useSceneCanvas } from "../scene/useSceneCanvas";
import { lanternFestival } from "../venues/lantern-festival/festival";
import { plainVenue } from "../venues/plain/plain";
import { recRoom } from "../venues/rec-room/recRoom";
import { spaceStation } from "../venues/space-station/station";
import type { Venue } from "../venues/venue";
import styles from "./MeterLab.module.css";

/*
 * The meter prototype: every throw style in both meter types, on a plain wall
 * or at the festival, with a running tally of what you scored against what
 * 1978 promised, and a button that throws a few thousand darts with the
 * average-timing model to show the calibration holds.
 */

const VENUES: Record<string, Venue> = { plain: plainVenue, festival: lanternFestival, "rec-room": recRoom, "space-station": spaceStation };
const OUTCOMES: Points[] = [40, 30, 20, 10, 0];

type Tally = Record<Points, number>;
const emptyTally = (): Tally => ({ 40: 0, 30: 0, 20: 0, 10: 0, 0: 0 });
const tallyKey = (style: ThrowStyle, type: MeterType) => `${style}/${type}`;

const HAND = { sleeve: "#2f6f9f", cuff: "#1f4766", skin: "#c58a5f", skinShadow: "#8f5a3a", skinLight: "#e2ad85", rim: null };
const HAND_NIGHT = { sleeve: "#2a5f8a", cuff: "#173651", skin: "#b07650", skinShadow: "#6e4029", skinLight: "#e8a874", rim: "rgba(255,190,120,0.7)" };

export function MeterLab() {
  const [style, setStyle] = useState<ThrowStyle>("fast");
  const [type, setType] = useState<MeterType>("one-click");
  const [steady, setSteady] = useState(false);
  const [follow, setFollow] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [venueId, setVenueId] = useState("plain");
  const [tallies, setTallies] = useState<Record<string, Tally>>({});
  const [last, setLast] = useState<ThrowOutcome | null>(null);
  const [skill, setSkill] = useState(1);
  const [modelled, setModelled] = useState<Record<ThrowStyle, Tally> | null>(null);

  const settings = useRef({ style, type, steady });
  useEffect(() => {
    settings.current = { style, type, steady };
  }, [style, type, steady]);

  const [scene] = useState(() => {
    const s = new ThrowScene(plainVenue, { seed: "lab", follow: true, reducedMotion: false });
    s.beginAim("fast", "one-click");
    return s;
  });

  // Tally each landed throw, then hand the player the next dart.
  useEffect(
    () =>
      scene.listen((outcome) => {
        setLast(outcome);
        setTallies((all) => {
          const key = tallyKey(outcome.style, settings.current.type);
          const t = { ...(all[key] ?? emptyTally()) };
          t[outcome.scored.points] += 1;
          return { ...all, [key]: t };
        });
        window.setTimeout(() => {
          const { style: st, type: ty, steady: sh } = settings.current;
          if (!scene.aiming && !scene.inFlight) scene.beginAim(st, ty, sh ? { auto: { release: true } } : {});
        }, 750);
      }),
    [scene],
  );

  // Venues and options switch live.
  useEffect(() => scene.setVenue(VENUES[venueId]), [scene, venueId]);
  useEffect(() => scene.configure({ follow, reducedMotion: reduced }), [scene, follow, reduced]);

  const canvasRef = useSceneCanvas(scene, { onFrame: (s) => s.dress(s.dark ? HAND_NIGHT : HAND, DEFAULT_DART) });

  const restartAim = useCallback(
    (next: Partial<{ style: ThrowStyle; type: MeterType; steady: boolean }> = {}) => {
      const st = next.style ?? settings.current.style;
      const ty = next.type ?? settings.current.type;
      const sh = next.steady ?? settings.current.steady;
      if (!scene.inFlight) scene.beginAim(st, ty, sh ? { auto: { release: true } } : {});
    },
    [scene],
  );

  const pickStyle = useCallback(
    (next: ThrowStyle) => {
      setStyle(next);
      restartAim({ style: next });
    },
    [restartAim],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
      if (event.key === "1" || event.key === "2" || event.key === "3") {
        pickStyle(THROW_STYLES[Number(event.key) - 1]);
      } else if (event.key === " " || event.key === "Enter") {
        if (event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        scene.press();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scene, pickStyle]);

  const runModel = () => {
    const out = {} as Record<ThrowStyle, Tally>;
    for (const st of THROW_STYLES) {
      const cal = calibrate(st, type, reduced);
      const rng = createRng(`lab-model/${st}/${type}/${skill}`);
      const t = emptyTally();
      for (let i = 0; i < 5000; i++) t[score(cal, fly(cal, modelRelease(cal, rng, skill), rng)).points] += 1;
      out[st] = t;
    }
    setModelled(out);
  };

  const current = tallies[tallyKey(style, type)] ?? emptyTally();
  const thrown = OUTCOMES.reduce<number>((n, p) => n + current[p], 0);

  return (
    <div className={`${styles.lab} ${signFont.variable} ${roundFont.variable}`}>
      <div className={styles.stage}>
        <canvas ref={canvasRef} className={styles.canvas} onPointerDown={() => scene.press()} aria-label="Throw meter: click, Space or Enter to throw" />
        {last && (
          <p className={styles.result} aria-live="polite">
            {last.scored.points === 0 ? "Miss" : `${last.scored.points} points`}
          </p>
        )}
      </div>
      <aside className={styles.panel}>
        <h1 className={styles.title}>Dart Dare · meter lab</h1>
        <fieldset className={styles.group}>
          <legend>Throw (1–3)</legend>
          {THROW_STYLES.map((st, i) => (
            <button key={st} type="button" aria-pressed={style === st} onClick={() => pickStyle(st)}>
              <kbd>{i + 1}</kbd> {STYLE_NAMES[st]}
            </button>
          ))}
        </fieldset>
        <fieldset className={styles.group}>
          <legend>Meter</legend>
          {(["one-click", "pro"] as const).map((ty) => (
            <button
              key={ty}
              type="button"
              aria-pressed={type === ty}
              onClick={() => {
                setType(ty);
                restartAim({ type: ty });
              }}
            >
              {ty === "one-click" ? "One-click" : "Pro two-click"}
            </button>
          ))}
        </fieldset>
        <div className={styles.toggles}>
          <label>
            <input
              type="checkbox"
              checked={steady}
              onChange={(e) => {
                setSteady(e.target.checked);
                restartAim({ steady: e.target.checked });
              }}
            />
            Steady hands
          </label>
          <label>
            <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} /> Follow the dart
          </label>
          <label>
            <input
              type="checkbox"
              checked={reduced}
              onChange={(e) => {
                setReduced(e.target.checked);
                scene.configure({ reducedMotion: e.target.checked });
                restartAim();
              }}
            />
            Reduced motion
          </label>
          <label>
            Venue{" "}
            <select value={venueId} onChange={(e) => setVenueId(e.target.value)}>
              {Object.entries(VENUES).map(([id, v]) => (
                <option key={id} value={id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <span className={styles.themes}>
            <button type="button" onClick={() => setPrefs({ theme: "light" })}>
              Light
            </button>
            <button type="button" onClick={() => setPrefs({ theme: "dark" })}>
              Dark
            </button>
          </span>
        </div>

        <h2 className={styles.subhead}>
          Your {STYLE_NAMES[style]} throws ({type === "pro" ? "Pro" : "one-click"}): {thrown}
        </h2>
        <OddsTable rows={[{ label: "1978", tally: null, style }, { label: "You", tally: current, style }]} />

        <h2 className={styles.subhead}>Average-timing model, 5,000 throws each</h2>
        <label className={styles.skill}>
          Timing spread × {skill.toFixed(2)} <span>(1 is average, lower is sharper)</span>
          <input type="range" min={0.4} max={2.5} step={0.05} value={skill} onChange={(e) => setSkill(Number(e.target.value))} />
        </label>
        <button type="button" className={styles.run} onClick={runModel}>
          Throw them
        </button>
        {modelled && <OddsTable rows={THROW_STYLES.map((st) => ({ label: STYLE_NAMES[st], tally: modelled[st], style: st }))} />}
        <p className={styles.help}>Click the scene, Space or Enter to stop the needle. Pro: first stop sets power, second sets aim.</p>
      </aside>
    </div>
  );
}

function OddsTable({ rows }: { rows: { label: string; tally: Tally | null; style: ThrowStyle }[] }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col" />
          {RING_POINTS.map((p) => (
            <th key={p} scope="col">
              {p}
            </th>
          ))}
          <th scope="col">Miss</th>
          <th scope="col">Avg</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ label, tally, style }) => {
          const n = tally ? OUTCOMES.reduce<number>((sum, p) => sum + tally[p], 0) : 0;
          const share = (p: Points) => (tally ? (n ? Math.round((100 * tally[p]) / n) : 0) : ORIGINAL_ODDS[style][p]);
          const avg = tally ? (n ? OUTCOMES.reduce<number>((sum, p) => sum + p * tally[p], 0) / n : 0) : averageOf(ORIGINAL_ODDS[style]);
          return (
            <tr key={label}>
              <th scope="row">{label}</th>
              {OUTCOMES.map((p) => (
                <td key={p}>{share(p)}%</td>
              ))}
              <td>{avg.toFixed(1)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
