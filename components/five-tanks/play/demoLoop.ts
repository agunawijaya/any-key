import { prefersReducedMotion } from "@/lib/kit/appearance";
import { arenaById, type ArenaId } from "@/lib/five-tanks/arenas";
import { createCommander } from "@/lib/five-tanks/commander";
import { RULES_ARENA, startWorld, stepWorld, TICK, type World } from "@/lib/five-tanks/world";
import { Painter } from "../scene/painter";
import type { Theme } from "../scene/palette";

/*
 * Two computer commanders fighting on their own: behind the game menu and
 * on the Hall's card. When one side wins, the next field. It draws at a
 * modest rate, rests while its canvas is out of view, and for reduced
 * motion shows one still from partway through a battle.
 */

const FIELDS: readonly ArenaId[] = ["brickyard", "orchard", "millpond", "ruins", "canal", "fortress"];
const AFTER_BATTLE = 3;
const STILL_AT = 24;

/** `fill`: crop the board to cover the canvas, for the Hall card. */
type Options = { seed: string; fps: number; maxRatio: number; theme: Theme; miniature: boolean; fill?: boolean };

export function startDemoLoop(canvas: HTMLCanvasElement, options: Options) {
  let round = 0;
  let theme = options.theme;
  let world: World;
  let commanders: ReturnType<typeof createCommander>[];
  let painter: Painter;
  let afterBattle = 0;
  let visible = true;
  let raf = 0;
  let last = performance.now();
  let since = 0;
  const still = prefersReducedMotion();

  function stage() {
    const arena = arenaById(FIELDS[round % FIELDS.length]);
    const seed = `${options.seed}/${round}`;
    world = startWorld(arena, RULES_ARENA);
    commanders = [createCommander("cunning", "regular", 0, seed), createCommander("aggressive", "regular", 1, seed)];
    painter = new Painter(seed, arena);
    painter.setTheme(theme);
    fit();
  }

  function fit() {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(options.maxRatio, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(box.width * ratio));
    canvas.height = Math.max(1, Math.round(box.height * ratio));
    painter.resize(Math.max(1, box.width), Math.max(1, box.height), ratio, undefined, options.fill);
  }

  function advance(seconds: number) {
    for (let t = 0; t < seconds; t += TICK) {
      stepWorld(world, [commanders[0].think(world), commanders[1].think(world)]);
      if (world.events.length) painter.onEvents(world.events, { shake: false, reduced: true });
    }
  }

  function draw(dt: number) {
    const ctx = canvas.getContext("2d");
    if (ctx) painter.frame(ctx, world, dt, { humans: [], reduced: still, miniature: options.miniature, shake: false });
  }

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    if (!visible) {
      last = now;
      return;
    }
    since += (now - last) / 1000;
    last = now;
    if (since < 1 / options.fps) return;
    const dt = Math.min(0.2, since);
    since = 0;
    advance(dt);
    if (world.winner !== undefined) {
      afterBattle += dt;
      if (afterBattle > AFTER_BATTLE) {
        afterBattle = 0;
        round++;
        stage();
      }
    }
    draw(dt);
  }

  stage();
  const watcher = new IntersectionObserver((entries) => (visible = entries.some((e) => e.isIntersecting)));
  watcher.observe(canvas);
  const sizing = new ResizeObserver(() => {
    fit();
    if (still) draw(0);
  });
  sizing.observe(canvas);

  if (still) {
    advance(STILL_AT);
    for (let i = 0; i < 30; i++) draw(1 / 30);
  } else raf = requestAnimationFrame(loop);

  return {
    setTheme(next: Theme) {
      theme = next;
      painter.setTheme(next);
      if (still) draw(0);
    },
    stop() {
      cancelAnimationFrame(raf);
      watcher.disconnect();
      sizing.disconnect();
    },
  };
}
