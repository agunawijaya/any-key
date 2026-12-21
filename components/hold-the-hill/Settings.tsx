"use client";

import { ForgetButton } from "@/components/kit/ForgetButton";
import { holdTheHillManifest } from "@/lib/hold-the-hill/manifest";
import { resetProgress, updateSettings, type Progress } from "@/lib/hold-the-hill/progress";
import ui from "./ui.module.css";

/* The game's own settings: how the camera watches, the arc guide, and the 1982 screen's background. */

type Props = { progress: Progress; onBack: () => void };

export function Settings({ progress, onBack }: Props) {
  const s = progress.settings;
  return (
    <section className={ui.panel} aria-labelledby="hh-settings">
      <p className={ui.kicker}>Settings</p>
      <h2 id="hh-settings" className={ui.title}>
        How the battle is watched
      </h2>

      <fieldset className={ui.group}>
        <legend>Camera</legend>
        <div className={ui.chips}>
          <button type="button" className={ui.chip} aria-pressed={s.camera === "auto"} onClick={() => updateSettings({ camera: "auto" })}>
            By the mode
            <small>Whole field for the 1982 rules, following elsewhere</small>
          </button>
          <button type="button" className={ui.chip} aria-pressed={s.camera === "follow"} onClick={() => updateSettings({ camera: "follow" })}>
            Follow the shot
            <small>Close on the gun, over the hill, at the burst</small>
          </button>
          <button type="button" className={ui.chip} aria-pressed={s.camera === "field"} onClick={() => updateSettings({ camera: "field" })}>
            Whole field
            <small>Everything in view, always</small>
          </button>
        </div>
      </fieldset>

      <fieldset className={ui.group}>
        <legend>Arc guide</legend>
        <div className={ui.chips}>
          <button type="button" className={ui.chip} aria-pressed={s.guide} onClick={() => updateSettings({ guide: true })}>
            On
            <small>Your last shot&rsquo;s arc stays faintly in the sky</small>
          </button>
          <button type="button" className={ui.chip} aria-pressed={!s.guide} onClick={() => updateSettings({ guide: false })}>
            Off
            <small>Remember it yourself, as in 1982</small>
          </button>
        </div>
      </fieldset>

      <fieldset className={ui.group}>
        <legend>1982 screen</legend>
        <div className={ui.chips}>
          <button type="button" className={ui.chip} aria-pressed={s.background === "black"} onClick={() => updateSettings({ background: "black" })}>
            Black background
          </button>
          <button type="button" className={ui.chip} aria-pressed={s.background === "blue"} onClick={() => updateSettings({ background: "blue" })}>
            Blue background
          </button>
        </div>
      </fieldset>

      <div className={ui.row}>
        <button type="button" className={ui.button} onClick={onBack}>
          Back
        </button>
        <ForgetButton className={ui.button} gameTitle={holdTheHillManifest.title} onForget={resetProgress} />
      </div>
    </section>
  );
}
