"use client";

import { ForgetButton } from "@/components/kit/ForgetButton";
import { useHydrated } from "@/components/kit/hooks";
import { Stars } from "@/components/kit/Stars";
import { ARENA_IDS, arenaById, CELL, COLS, FIELD_H, FIELD_W, ROWS, type ArenaId } from "@/lib/five-tanks/arenas";
import { COMMANDERS, type CommanderId, type Skill } from "@/lib/five-tanks/commander";
import { fiveTanksManifest } from "@/lib/five-tanks/manifest";
import { CAMPAIGN, dailyBattle, stageOpen, type Opponent } from "@/lib/five-tanks/modes";
import { resetProgress, updateSettings, type Progress } from "@/lib/five-tanks/progress";
import ui from "./ui.module.css";

/*
 * The game menu and the screens it opens, laid over the live battlefield:
 * setting up a Classic or Arena battle, the Campaign map, today's Daily
 * Battle, the records, and the settings.
 */

/** A small plan of a field: brick, water and bushes on the sand, the two corners the sides start from. */
export function ArenaThumb({ id }: { id: ArenaId }) {
  const arena = arenaById(id);
  const cells: React.ReactNode[] = [];
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      const tile = arena.tiles[row * COLS + col];
      if (tile === "open") continue;
      const fill = tile === "brick" ? "#b3503a" : tile === "water" ? "#4a95ba" : "#4b7a2e";
      cells.push(<rect key={`${col}/${row}`} x={col * CELL} y={row * CELL} width={CELL} height={CELL} rx={tile === "brick" ? 4 : tile === "water" ? 8 : 22} fill={fill} />);
    }
  const [olive] = arena.spawns[0];
  const [rust] = arena.spawns[1];
  return (
    <svg className={ui.thumb} viewBox={`0 0 ${FIELD_W} ${FIELD_H}`} aria-hidden="true">
      <rect width={FIELD_W} height={FIELD_H} fill="#d6c08f" />
      {cells}
      <circle cx={olive.x} cy={olive.y} r={34} fill="#55702d" stroke="#fff" strokeWidth={8} />
      <circle cx={rust.x} cy={rust.y} r={34} fill="#ae5730" stroke="#fff" strokeWidth={8} />
    </svg>
  );
}

type MenuProps = {
  progress: Progress;
  onClassic: () => void;
  onArena: () => void;
  onCampaign: () => void;
  onDaily: () => void;
  onOriginal: () => void;
  onRecords: () => void;
  onSettings: () => void;
};

export function Menu({ progress, onClassic, onArena, onCampaign, onDaily, onOriginal, onRecords, onSettings }: MenuProps) {
  const hydrated = useHydrated();
  const today = hydrated ? dailyBattle() : null;
  const played = today ? progress.daily[today.key] : undefined;
  const stars = hydrated ? Object.values(progress.campaign).reduce<number>((sum, n) => sum + (n ?? 0), 0) : 0;
  const fieldsWon = hydrated ? CAMPAIGN.filter((_, i) => (progress.campaign[i] ?? 0) > 0).length : 0;

  return (
    <section className={ui.panel} aria-labelledby="ft-title">
      <p className={ui.kicker}>A tank duel · from a user-group disk, c. 1983</p>
      <h1 id="ft-title" className={ui.wordmark}>
        Five Tanks
      </h1>
      <p className={ui.lede}>Two commanders, one keyboard, a battlefield the size of a tabletop. Five tanks a side; the last one rolling wins.</p>
      <div className={ui.modes}>
        <button type="button" className={ui.mode} data-primary="true" onClick={onClassic}>
          <strong>Classic</strong>
          <span>Open ground, as in the original, against a commander or a friend</span>
        </button>
        <button type="button" className={ui.mode} onClick={onArena}>
          <strong>Arena</strong>
          <span>Pick a field of brick, water and hedge. Shells glance off walls</span>
        </button>
        <button type="button" className={ui.mode} onClick={onCampaign}>
          <strong>Campaign</strong>
          <span>{fieldsWon ? `${fieldsWon} of ${CAMPAIGN.length} fields won · ${stars} stars` : `${CAMPAIGN.length} fields against the three commanders`}</span>
        </button>
        <button type="button" className={ui.mode} onClick={onDaily}>
          <strong>{today ? `Daily Battle #${today.number}` : "Daily Battle"}</strong>
          <span>{played ? (played.won ? `Won today with ${played.left} ${played.left === 1 ? "tank" : "tanks"} left` : "Played today · lost") : "One field and one commander, the same for everyone today"}</span>
        </button>
        <button type="button" className={ui.mode} onClick={onOriginal}>
          <strong>The original</strong>
          <span>The 80-column screen and its rules, quirks and all, for two</span>
        </button>
      </div>
      <div className={ui.links}>
        <button type="button" className={ui.link} onClick={onRecords}>
          Records
        </button>
        <button type="button" className={ui.link} onClick={onSettings}>
          Settings
        </button>
      </div>
    </section>
  );
}

const OPPONENTS: { id: Opponent; name: string; line: string }[] = [
  ...(["cautious", "aggressive", "cunning"] as CommanderId[]).map((id) => ({ id, name: COMMANDERS[id].name.replace("The ", ""), line: COMMANDERS[id].line })),
  { id: "friend", name: "A friend", line: "Two at this keyboard, or two gamepads" },
];

const SKILLS: { id: Skill; name: string; line: string }[] = [
  { id: "rookie", name: "Rookie", line: "Slow to react, forgets you fast" },
  { id: "regular", name: "Regular", line: "A fair fight" },
  { id: "veteran", name: "Veteran", line: "Quick, sharp, remembers" },
];

/** Who to fight, how good they are, and for Arena which field. */
export function SkirmishSetup({ kind, progress, onStart, onBack }: { kind: "classic" | "arena"; progress: Progress; onStart: () => void; onBack: () => void }) {
  const s = progress.settings;
  return (
    <section className={`${ui.panel} ${kind === "arena" ? ui.extraWide : ui.wide}`} aria-labelledby="ft-setup">
      <p className={ui.kicker}>{kind === "classic" ? "Classic" : "Arena"}</p>
      <h2 id="ft-setup" className={ui.title}>
        {kind === "classic" ? "Open ground, five tanks each" : "Choose the field"}
      </h2>
      <div className={ui.scroll}>
        {kind === "arena" && (
          <fieldset className={ui.group}>
            <legend>Field</legend>
            <div className={ui.arenas}>
              {ARENA_IDS.map((id) => {
                const arena = arenaById(id);
                return (
                  <button key={id} type="button" className={ui.arena} aria-pressed={s.arena === id} onClick={() => updateSettings({ arena: id })} title={arena.note}>
                    <ArenaThumb id={id} />
                    {arena.name}
                    <small>{arena.note}</small>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
        <fieldset className={ui.group}>
          <legend>Against</legend>
          <div className={ui.chips}>
            {OPPONENTS.map((o) => (
              <button key={o.id} type="button" className={ui.chip} aria-pressed={s.opponent === o.id} onClick={() => updateSettings({ opponent: o.id })}>
                {o.name}
                <small>{o.line}</small>
              </button>
            ))}
          </div>
        </fieldset>
        {s.opponent !== "friend" && (
          <fieldset className={ui.group}>
            <legend>Commander&rsquo;s skill</legend>
            <div className={ui.chips}>
              {SKILLS.map((k) => (
                <button key={k.id} type="button" className={ui.chip} aria-pressed={s.skill === k.id} onClick={() => updateSettings({ skill: k.id })}>
                  {k.name}
                  <small>{k.line}</small>
                </button>
              ))}
            </div>
          </fieldset>
        )}
      </div>
      <div className={ui.row}>
        <button type="button" className={`${ui.button} ${ui.primary}`} onClick={onStart}>
          Roll out
        </button>
        <button type="button" className={ui.button} onClick={onBack}>
          Back
        </button>
      </div>
    </section>
  );
}

export function CampaignMap({ progress, onPlay, onBack }: { progress: Progress; onPlay: (index: number) => void; onBack: () => void }) {
  const hydrated = useHydrated();
  const stars = hydrated ? progress.campaign : {};
  const total = Object.values(stars).reduce<number>((sum, n) => sum + (n ?? 0), 0);
  return (
    <section className={`${ui.panel} ${ui.extraWide}`} aria-labelledby="ft-campaign">
      <p className={ui.kicker}>Campaign · {total} of {CAMPAIGN.length * 3} stars</p>
      <h2 id="ft-campaign" className={ui.title}>
        Twelve fields, three commanders
      </h2>
      <p className={ui.lede}>Win a field to open the next. One star for a win, two with three tanks left, three for losing none.</p>
      <div className={ui.scroll}>
        <div className={ui.stages}>
          {CAMPAIGN.map((stage, i) => {
            const open = stageOpen(stars, i);
            return (
              <button key={stage.arena} type="button" className={ui.stage} disabled={!open} onClick={() => onPlay(i)} aria-label={`Field ${i + 1}, ${arenaById(stage.arena).name}, against ${COMMANDERS[stage.commander].name}, ${stage.skill}${open ? `, ${stars[i] ?? 0} stars` : ", not open yet"}`}>
                <span className={ui.stageTop}>
                  <span>Field {i + 1}</span>
                  <Stars value={stars[i] ?? 0} size={14} />
                </span>
                <ArenaThumb id={stage.arena} />
                {arenaById(stage.arena).name}
                <small>
                  {COMMANDERS[stage.commander].name.replace("The ", "")} · {stage.skill}
                </small>
              </button>
            );
          })}
        </div>
      </div>
      <div className={ui.row}>
        <button type="button" className={ui.button} onClick={onBack}>
          Back
        </button>
      </div>
    </section>
  );
}

export function DailyBriefing({ progress, onStart, onBack }: { progress: Progress; onStart: () => void; onBack: () => void }) {
  const today = dailyBattle();
  const played = progress.daily[today.key];
  const arena = arenaById(today.arena);
  return (
    <section className={ui.panel} aria-labelledby="ft-daily">
      <p className={ui.kicker}>Daily Battle #{today.number}</p>
      <h2 id="ft-daily" className={ui.title}>
        {arena.name}
      </h2>
      <p className={ui.lede}>
        The same field and the same enemy for everyone today: {COMMANDERS[today.commander].name.toLowerCase()}, {today.skill}. {arena.note}.
      </p>
      <ArenaThumb id={today.arena} />
      {played && <p className={ui.note}>{played.won ? `You won it with ${played.left} ${played.left === 1 ? "tank" : "tanks"} left.` : "You lost today’s battle. Fight it again if you like; the first result is the one that counts."}</p>}
      <div className={ui.row}>
        <button type="button" className={`${ui.button} ${ui.primary}`} onClick={onStart}>
          {played ? "Fight it again" : "Roll out"}
        </button>
        <button type="button" className={ui.button} onClick={onBack}>
          Back
        </button>
      </div>
    </section>
  );
}

export function Records({ progress, onBack }: { progress: Progress; onBack: () => void }) {
  const dailies = Object.values(progress.daily);
  const stars = Object.values(progress.campaign).reduce<number>((sum, n) => sum + (n ?? 0), 0);
  const record = (r: { played: number; won: number }) => (r.played ? `${r.won} of ${r.played}` : "none yet");
  return (
    <section className={`${ui.panel} ${ui.wide}`} aria-labelledby="ft-records">
      <p className={ui.kicker}>Records</p>
      <h2 id="ft-records" className={ui.title}>
        The war so far
      </h2>
      <p className={ui.lede}>Kept in this browser only.</p>
      <dl className={ui.facts}>
        <Fact label="Classic won" value={record(progress.classic)} />
        <Fact label="Arena won" value={record(progress.arena)} />
        <Fact label="Campaign stars" value={`${stars} of ${CAMPAIGN.length * 3}`} />
        <Fact label="Daily Battles won" value={dailies.length ? `${dailies.filter((d) => d.won).length} of ${dailies.length}` : "none yet"} />
        <Fact label="Original battles" value={progress.original.battles ? String(progress.original.battles) : "none yet"} />
      </dl>
      <h3 className={ui.kicker}>The commanders beaten</h3>
      <dl className={ui.facts}>
        {(["cautious", "aggressive", "cunning"] as const).map((id) => (
          <Fact key={id} label={COMMANDERS[id].name.replace("The ", "")} value={progress.beaten[id] ? `${progress.beaten[id]} ${progress.beaten[id] === 1 ? "time" : "times"}` : "not yet"} />
        ))}
      </dl>
      <div className={ui.row}>
        <button type="button" className={ui.button} onClick={onBack}>
          Back
        </button>
      </div>
    </section>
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

export function Settings({ progress, onBack }: { progress: Progress; onBack: () => void }) {
  const s = progress.settings;
  return (
    <section className={`${ui.panel} ${ui.wide}`} aria-labelledby="ft-settings">
      <p className={ui.kicker}>Settings</p>
      <h2 id="ft-settings" className={ui.title}>
        Keys and the look of the model
      </h2>
      <fieldset className={ui.group}>
        <legend>Left player&rsquo;s keys</legend>
        <div className={ui.chips}>
          <button type="button" className={ui.chip} aria-pressed={s.layout === "1982"} onClick={() => updateSettings({ layout: "1982" })}>
            As in the original
            <small>W A X D drive, S fires</small>
          </button>
          <button type="button" className={ui.chip} aria-pressed={s.layout === "modern"} onClick={() => updateSettings({ layout: "modern" })}>
            Modern
            <small>W A S D drive, Space fires</small>
          </button>
        </div>
      </fieldset>
      <fieldset className={ui.group}>
        <legend>Miniature look</legend>
        <div className={ui.chips}>
          <button type="button" className={ui.chip} aria-pressed={s.miniature} onClick={() => updateSettings({ miniature: true })}>
            On
            <small>The board&rsquo;s far and near edges go soft, like a photo of a model</small>
          </button>
          <button type="button" className={ui.chip} aria-pressed={!s.miniature} onClick={() => updateSettings({ miniature: false })}>
            Off
            <small>Everything sharp</small>
          </button>
        </div>
      </fieldset>
      <fieldset className={ui.group}>
        <legend>Shake</legend>
        <div className={ui.chips}>
          <button type="button" className={ui.chip} aria-pressed={s.shake} onClick={() => updateSettings({ shake: true })}>
            On
            <small>The board jolts when a tank goes up</small>
          </button>
          <button type="button" className={ui.chip} aria-pressed={!s.shake} onClick={() => updateSettings({ shake: false })}>
            Off
            <small>Always off when your system asks for less motion</small>
          </button>
        </div>
      </fieldset>
      <div className={ui.row}>
        <button type="button" className={ui.button} onClick={onBack}>
          Back
        </button>
        <ForgetButton className={ui.button} gameTitle={fiveTanksManifest.title} onForget={resetProgress} />
      </div>
    </section>
  );
}
