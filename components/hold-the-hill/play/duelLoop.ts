import { prefersReducedMotion } from "@/lib/kit/appearance";
import { kitRandom } from "@/lib/hold-the-hill/basic";
import { fire, startBattle, type Battle } from "@/lib/hold-the-hill/battle";
import { commanderView } from "@/lib/hold-the-hill/commander";
import { commanderFor, RULES_CLASSIC } from "@/lib/hold-the-hill/session";
import type { Theme } from "../scene/palette";
import { Theatre } from "./theatre";

/*
 * Two computer commanders duelling across the hill on their own: behind the
 * game menu, and on the Hall's card. The whole field is in view; when one
 * of them wins, a new hill. It draws at a modest rate, rests while its
 * canvas is out of view, and stands still for reduced motion.
 */

/** A pause between shots, as a commander thinks; a longer one when a battle is won. */
const BETWEEN_SHOTS = 1.2;
const AFTER_BATTLE = 3;

export function startDuelLoop(canvas: HTMLCanvasElement, options: { seed: string; fps: number; maxRatio: number; theme: Theme }) {
  let round = 0;
  let theme = options.theme;
  const commanders = [commanderFor("methodical", options.seed), commanderFor("aggressive", options.seed)];
  let random = kitRandom(`${options.seed}/${round}`);
  let battle: Battle = startBattle(random, RULES_CLASSIC, { kind: "fixed" }, 0);
  let theatre = stage();
  let waiting = BETWEEN_SHOTS;

  function stage() {
    const t = new Theatre(`${options.seed}/${round}`, battle, "field");
    t.theme = theme;
    t.showGuide = false;
    return t;
  }

  function fit() {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(options.maxRatio, window.devicePixelRatio || 1);
    canvas.width = Math.round(box.width * ratio);
    canvas.height = Math.round(box.height * ratio);
    theatre.resize(Math.max(1, box.width), Math.max(1, box.height), ratio);
    theatre.draw(canvas.getContext("2d")!);
  }

  function nextBattle() {
    round += 1;
    random = kitRandom(`${options.seed}/${round}`);
    battle = startBattle(random, RULES_CLASSIC, { kind: "fixed" }, round % 2 === 0 ? 0 : 1);
    theatre = stage();
    fit();
  }

  function advance(seconds: number) {
    theatre.step(seconds);
    if (theatre.director.busy) return;
    waiting -= seconds;
    if (waiting > 0) return;
    waiting = BETWEEN_SHOTS;
    if (battle.outcome) return nextBattle();
    const aim = commanders[battle.turn](commanderView(battle, battle.turn));
    const after = fire(battle, random, aim);
    const shot = after.shots.at(-1);
    if (!shot || after === battle) return;
    theatre.play(shot, after, () => {
      battle = after;
      if (after.outcome) waiting = AFTER_BATTLE;
    });
  }

  let visible = true;
  let raf = 0;
  let last = performance.now();
  let owed = 0;
  const loop = (now: number) => {
    raf = 0;
    if (!visible) return;
    owed += Math.min(0.25, (now - last) / 1000);
    last = now;
    if (owed >= 1 / options.fps) {
      advance(owed);
      owed = 0;
      theatre.draw(canvas.getContext("2d")!);
    }
    if (!prefersReducedMotion()) raf = requestAnimationFrame(loop);
  };
  const sized = new ResizeObserver(fit);
  sized.observe(canvas);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  });
  seen.observe(canvas);
  fit();
  raf = requestAnimationFrame(loop);

  return {
    setTheme(next: Theme) {
      theme = next;
      theatre.theme = next;
      theatre.draw(canvas.getContext("2d")!);
    },
    stop() {
      cancelAnimationFrame(raf);
      sized.disconnect();
      seen.disconnect();
    },
  };
}
