"use client";

import { useEffect, useRef, useState } from "react";
import { usePlayScreen } from "@/components/kit/shell-context";
import { createRng } from "@/lib/kit/rng";
import { boomerangAnswer, BOOMERANG_DIVISORS } from "@/lib/great-remainder/boomerang";
import { addHeads, cardHead, SHOW_CARDS } from "@/lib/great-remainder/mind-cards";
import { afterPerformReveal, updateProgress } from "@/lib/great-remainder/progress";
import { middlePlace, SHOW_DECK, type Pile } from "@/lib/great-remainder/twenty-one";
import { useCardDeal } from "./acts/twenty-one/useCardDeal";
import { CURIOSITIES, DealtTable } from "./art/Deck";
import type { Inks } from "./art/inks";
import { MindCard, MIND_CARD } from "./art/MindCards";
import { POSES } from "./art/magician/rig";
import { Dial } from "./art/Props";
import { NumberTitle, ShowTitle } from "./art/Stage";
import { FONT_STACKS } from "./fonts";
import { useDark, useKeys, useMagician, useStageVisible } from "./hooks";
import perform from "./perform.module.css";
import { sfx } from "./sound";
import { ease, useMoment } from "./theatre/motion";
import { Theatre } from "./theatre/Theatre";
import { useHydrated } from "@/components/kit/hooks";

/*
 * Perform: the show for a real audience in the room. The whole screen is
 * the stage and its apparatus, as the magician's own props would look from
 * the stalls: the three dials, the six cards, the twenty-one cards on their
 * banners. The performer works them by keyboard or mouse; holding Shift
 * shows a small crib in the corner of the poster, and Space reveals. Nothing
 * is sent anywhere: the whole act happens in this browser.
 */

type Prop = "dials" | "cards" | "deal";

const PROPS: { id: Prop; name: string }[] = [
  { id: "dials", name: "Gear dials" },
  { id: "cards", name: "Six cards" },
  { id: "deal", name: "21 cards" },
];

const DIAL_X = [700, 960, 1220];
const CARD_SPOTS = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 700 + (i % 3) * 260, y: i < 3 ? 470 : 752 }));
let decks = 0;
const shuffled = (): Pile => createRng(`great-remainder/perform/${Date.now().toString(36)}/${(decks++).toString(36)}`).shuffle(Array.from({ length: SHOW_DECK }, (_, c) => c));

export function Perform({ onMenu }: { onMenu: () => void }) {
  const dark = useDark();
  const magician = useMagician();
  const visible = useStageVisible();
  const hydrated = useHydrated();
  const wrap = useRef<HTMLDivElement>(null);
  const [prop, setProp] = useState<Prop>("dials");
  const [paused, setPaused] = useState(false);
  const [crib, setCrib] = useState(false);
  const [revealed, setRevealed] = useState(0);
  const [dials, setDials] = useState([0, 0, 0]);
  const [focus, setFocus] = useState(0);
  const [lit, setLit] = useState<boolean[]>(() => Array(SHOW_CARDS).fill(false));
  const [firstPile, setFirstPile] = useState(shuffled);
  const deal = useCardDeal({ start: firstPile, running: visible && !paused, brisk: false, active: prop === "deal" });
  const moment = useMoment(revealed, visible);
  const running = visible && !paused;

  const answer =
    prop === "dials" ? boomerangAnswer(dials) : prop === "cards" ? addHeads(lit.flatMap((on, i) => (on ? [SHOW_CARDS - 1 - i] : []))) : deal.phase === "done" ? deal.pile[middlePlace(SHOW_DECK)] : null;
  const cribText = answer === null ? "" : prop === "deal" ? CURIOSITIES[answer] : String(answer);
  const showing = revealed > 0;

  const reset = (to: Prop = prop) => {
    setProp(to);
    setRevealed(0);
    setDials([0, 0, 0]);
    setLit(Array(SHOW_CARDS).fill(false));
    if (to === "deal") {
      const fresh = shuffled();
      setFirstPile(fresh);
      deal.restart(fresh);
    }
    sfx.page();
  };

  const reveal = () => {
    if (showing || answer === null || (prop === "cards" && answer === 0)) return;
    setRevealed((r) => r + 1);
    sfx.drumRoll(0.8);
    sfx.cymbal(0.8);
    window.setTimeout(() => {
      sfx.chime();
      sfx.applause();
    }, 900);
    updateProgress(afterPerformReveal);
  };

  usePlayScreen({
    screen: "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [
      ...PROPS.map((p) => ({
        label: p.name,
        onSelect: () => {
          setPaused(false);
          reset(p.id);
        },
      })),
      {
        label: "Clear the stage",
        onSelect: () => {
          setPaused(false);
          reset();
        },
      },
    ],
    onMenu,
  });

  // The crib shows only while Shift is held down, and never sticks.
  useEffect(() => {
    const down = (event: KeyboardEvent) => event.key === "Shift" && setCrib(true);
    const up = (event: KeyboardEvent) => event.key === "Shift" && setCrib(false);
    const off = () => setCrib(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", off);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", off);
    };
  }, []);

  useKeys((event) => {
    if (paused) return;
    if (event.key === " " || event.key === "Enter") {
      // Space reveals even with a tab focused; choosing the tab already showing does nothing.
      if ((event.target as HTMLElement)?.closest?.("[data-fullscreen]")) return;
      event.preventDefault();
      reveal();
      return;
    }
    if (event.key === "Backspace") {
      reset();
      return;
    }
    if (prop === "dials") {
      if (event.key === "ArrowLeft") setFocus((f) => (f + 2) % 3);
      else if (event.key === "ArrowRight") setFocus((f) => (f + 1) % 3);
      else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        turnDial(focus, event.key === "ArrowUp" ? 1 : -1);
      } else if (/^[0-9]$/.test(event.key)) setDial(focus, Number(event.key));
    } else if (prop === "cards") {
      const k = Number(event.key);
      if (k >= 1 && k <= SHOW_CARDS) toggleCard(k - 1);
    } else if (prop === "deal" && deal.phase === "choose") {
      const k = Number(event.key);
      if (k >= 1 && k <= 3) deal.choose(k - 1);
    }
  }, running);

  function setDial(i: number, value: number) {
    const d = BOOMERANG_DIVISORS[i];
    if (value >= d) return sfx.boing();
    setDials((v) => v.map((x, j) => (j === i ? value : x)));
    setRevealed(0);
    sfx.tick(d);
  }
  function turnDial(i: number, by: number) {
    const d = BOOMERANG_DIVISORS[i];
    setFocus(i);
    setDial(i, (dials[i] + by + d) % d);
  }
  function toggleCard(i: number) {
    setLit((l) => l.map((on, j) => (j === i ? !on : on)));
    setRevealed(0);
    sfx.flip();
  }

  const appear = showing ? ease(moment / 0.9) : 0;
  const theatre = (
    <Theatre
      dark={dark}
      variant={magician}
      pose={POSES.welcome}
      magician={false}
      curtain={1}
      focus={{ x: 960, y: 600 }}
      spotRadius={620}
      running={running}
      label={prop === "dials" ? "Three brass dials, by three, five and seven." : prop === "cards" ? "Six numbered cards." : "Twenty-one picture cards on three velvet banners."}
      ribbon={showing ? "YOUR NUMBER WAS…" : prop === "dials" ? "THREE REMAINDERS, PLEASE" : prop === "cards" ? "WHICH CARDS IS IT ON?" : deal.phase === "choose" ? "WHICH COLUMN?" : "PICK A CARD · ANY CARD"}
      billing="An evening of arithmetical marvels · tonight, in this very room"
      title={(inks) =>
        showing && prop !== "deal" && answer !== null ? (
          <>
            <ShowTitle inks={inks} opacity={1 - appear} />
            <NumberTitle inks={inks} text={String(answer)} appear={appear} />
          </>
        ) : undefined
      }
      props={(inks, time) => (
        <g>
          {prop === "dials" &&
            BOOMERANG_DIVISORS.map((d, i) => (
              <g key={d} onClick={() => turnDial(i, 1)} style={{ cursor: "pointer" }}>
                <Dial inks={inks} x={DIAL_X[i]} y={620} divisor={d} value={dials[i]} size={1.9} />
                {/* A small mark under the dial the keys turn, for the performer's eye. */}
                {focus === i && <path d={`M${DIAL_X[i] - 10} 838l10 -12l10 12Z`} fill={inks.goldShade} opacity={0.8} />}
              </g>
            ))}
          {prop === "cards" &&
            CARD_SPOTS.map((spot, i) => {
              const place = SHOW_CARDS - 1 - i;
              const flare = showing && lit[i] ? appear : lit[i] ? 0.35 : 0;
              return (
                <g key={place} transform={`translate(${spot.x} ${spot.y}) scale(1.15)`} onClick={() => toggleCard(i)} style={{ cursor: "pointer" }}>
                  <MindCard inks={inks} place={place} look={lit[i] ? "chosen" : showing ? "passed" : "plain"} amount={lit[i] ? Math.max(0.35, flare) : showing ? appear : 0} />
                  <rect x={-MIND_CARD.w / 2} y={-MIND_CARD.h / 2} width={MIND_CARD.w} height={MIND_CARD.h} fill="transparent" aria-label={`The ${cardHead(place)} card`} />
                </g>
              );
            })}
          {prop === "deal" && (
            <DealtTable
              inks={inks}
              size={SHOW_DECK}
              pile={deal.pile}
              dealt={deal.dealt}
              gather={deal.gathered}
              lit={deal.lit}
              rising={showing && answer !== null ? { card: answer, amount: ease(moment / 1.4), turn: ease((moment - 0.6) / 0.6) } : null}
              onColumn={deal.phase === "choose" ? (c) => deal.choose(c) : undefined}
              time={time}
            />
          )}
        </g>
      )}
      air={(inks) => (crib && cribText ? <Crib inks={inks} text={cribText} /> : null)}
    />
  );

  return (
    <div className={perform.wrap} ref={wrap}>
      <div className={perform.stage}>{hydrated && theatre}</div>
      <div className={perform.bar}>
        <div className={perform.props} role="tablist" aria-label="Apparatus">
          {PROPS.map((p) => (
            <button key={p.id} type="button" role="tab" aria-selected={prop === p.id} className={perform.tab} onClick={() => p.id !== prop && reset(p.id)}>
              {p.name}
            </button>
          ))}
        </div>
        <p className={perform.help}>{help(prop, deal.phase)} Hold Shift for your crib · Space to reveal · Backspace to clear. Nothing leaves this device.</p>
        <button type="button" className={perform.tab} data-fullscreen onClick={() => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen?.())}>
          Full screen
        </button>
      </div>
    </div>
  );
}

function help(prop: Prop, phase: string) {
  if (prop === "dials") return "← → pick a dial, ↑ ↓ or a digit sets it, or click a dial.";
  if (prop === "cards") return "Keys 1 to 6, or a click, mark the cards the volunteer names.";
  return phase === "choose" ? "Keys 1 to 3, or a click on its banner, for the volunteer's column." : "Deal in progress.";
}

/**
 * The performer's crib: small print low on the right-hand drape, where the
 * stalls will take it for a stage mark. It stays inside the part of the
 * poster every screen shape shows.
 */
function Crib({ inks, text }: { inks: Inks; text: string }) {
  return (
    <text x={1572} y={902} textAnchor="end" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={24} fill={inks.goldLight} stroke={inks.ink} strokeWidth={3} paintOrder="stroke" opacity={0.9}>
      {text}
    </text>
  );
}
