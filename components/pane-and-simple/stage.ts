import { createRng } from "@/lib/kit/rng";
import { Duel } from "@/lib/pane-and-simple/duel";
import { Puzzle } from "@/lib/pane-and-simple/puzzle";
import type { Rival } from "@/lib/pane-and-simple/rival";
import type { News, Note, Round } from "@/lib/pane-and-simple/round";
import type { Cell } from "@/lib/pane-and-simple/table";
import { advise, Timed } from "@/lib/pane-and-simple/timed";
import { PaneScene } from "./scene/scene";
import { GlassSound } from "./sound";

/*
 * One table for the whole game. It stays while the screens over it come and
 * go: behind the menu it plays by itself, and a screen that starts a round
 * puts its own on it. It owns the loop, the picture and the sound.
 */

type Playing = {
  round: Round;
  rivals: Rival[];
  /** Hears the round's news after the picture and the sound have. */
  onNews?: (news: News) => void;
  /** Runs after every frame, for a HUD that changes too often for React. */
  onFrame?: () => void;
};

type Tune = { notes: (Note & { when: number })[]; time: number; end: number; after: () => void };

const NOTES_IN_TUNE = 28;
const SLOW_FRAME = 0.026;
const MOST_GLASS_ON_MENU = 26;

export class Stage {
  readonly scene: PaneScene;
  readonly sound = new GlassSound();
  private guides = false;
  private pick: Cell | null = null;
  private playing: Playing | null = null;
  private paused = false;
  private tune: Tune | null = null;
  private stopListening = () => {};
  private frameId = 0;
  private last = performance.now();
  private slowFrames = 0;
  private seen = -1;
  private readonly idle = createRng("pane-and-simple/menu");

  constructor(canvas: HTMLCanvasElement) {
    this.scene = new PaneScene(canvas);
    this.rest();
    this.frameId = requestAnimationFrame(this.frame);
  }

  dispose() {
    cancelAnimationFrame(this.frameId);
    this.stopListening();
    this.sound.stop();
    this.scene.dispose();
  }

  play(playing: Playing) {
    this.playing = playing;
    this.tune = null;
    this.paused = false;
    this.pick = null;
    const { round } = playing;
    this.follow(round, (news) => {
      this.sound.hear(news, round);
      playing.onNews?.(news);
    });
  }

  /** Back to playing by itself, silently, behind a menu. */
  rest() {
    this.playing = null;
    this.tune = null;
    this.pick = null;
    this.seen = -1;
    this.follow(new Timed("classic", "steady", `menu/${this.idle.int(1, 1e6)}`));
  }

  private round!: Round;

  private follow(round: Round, hear?: (news: News) => void) {
    this.stopListening();
    this.round = round;
    this.scene.follow(round);
    this.stopListening = round.listen((news) => {
      this.scene.show(news);
      if (round instanceof Puzzle && round.plan.coloured && news.what === "knock") this.scene.setHue(round.hue);
      hear?.(news);
    });
  }

  setCalm(calm: boolean) {
    this.scene.calm = calm;
  }

  setGuides(guides: boolean) {
    this.guides = guides;
  }

  /** The cell to outline, while a puzzle is being thought about. */
  setPick(cell: Cell | null) {
    this.pick = cell;
  }

  setPaused(paused: boolean) {
    this.paused = paused;
  }

  /** Plays back every pane the marble struck, in time, with the long gaps drawn in. */
  playTune(after: () => void) {
    const song = this.round.song.slice(-NOTES_IN_TUNE);
    let when = 0.5;
    let previous = song[0]?.step ?? 0;
    const notes = song.map((note) => {
      when += Math.min(3, note.step - previous) * 0.13;
      previous = note.step;
      return { ...note, when };
    });
    this.tune = { notes, time: 0, end: when + (notes.length ? 1 : 0.4), after };
  }

  private stepTune(dt: number) {
    const tune = this.tune!;
    tune.time += dt;
    while (tune.notes.length && tune.notes[0].when <= tune.time) {
      const note = tune.notes.shift()!;
      this.scene.ring(note);
      this.sound.pane(note, 1.1);
    }
    if (tune.time < tune.end) return;
    this.tune = null;
    tune.after();
  }

  private frame = (now: number) => {
    this.frameId = requestAnimationFrame(this.frame);
    const real = (now - this.last) / 1000;
    this.last = now;
    this.easeOff(real);
    this.step(Math.min(0.05, real));
  };

  /** One frame's worth of play and one picture of it. */
  step(dt: number) {
    if (this.paused) dt = 0;
    const { round, playing } = this;
    if (!playing) this.playAlone();
    if (playing && round instanceof Duel) for (const rival of playing.rivals) rival.think(round, dt);
    round.update(dt);
    if (this.tune) this.stepTune(dt);
    this.scene.frame(dt, { guides: this.guides && !!playing, pick: this.pick, aside: !playing });
    playing?.onFrame?.();
  }

  /** A little careless, so that glass piles up and there is something to look at. */
  private playAlone() {
    const round = this.round as Timed;
    if (round.over) return this.rest();
    if (round.steps === this.seen || round.marble.part < 0.3) return;
    this.seen = round.steps;
    const lean = advise(round) ?? (round.panes.size < MOST_GLASS_ON_MENU && this.idle.float() < 0.16 ? this.idle.pick(["/", "\\"] as const) : null);
    if (lean) round.lean(lean);
  }

  /** Slow for a second or two: draw fewer pixels rather than fewer frames. */
  private easeOff(seconds: number) {
    // A tab that was in the background comes back with one very long frame; that says nothing.
    if (seconds > 0.5) return;
    this.slowFrames = seconds > SLOW_FRAME ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
    if (this.slowFrames < 80) return;
    this.slowFrames = 0;
    this.scene.easeOff();
  }
}
