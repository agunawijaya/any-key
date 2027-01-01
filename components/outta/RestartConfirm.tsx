"use client";

import { useEffect } from "react";
import { Dialog } from "@/components/kit/Dialog";
import styles from "./RestartConfirm.module.css";

/** What a restart question asks, so the three game screens word it the same way. */
export type RestartAsk = { title: string; body: string; confirmLabel: string };

type Props = RestartAsk & {
  /** The key that asked; pressing it again confirms. */
  repeatKey: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/*
 * Asks before a restart throws progress away. The kit only asks before leaving
 * a round, so the game does it itself with the kit's own confirm dialog.
 * The dialog claims Esc with preventDefault, the shell's convention, so the
 * pause menu doesn't open behind it.
 */
export function RestartConfirm({ title, body, confirmLabel, repeatKey, onConfirm, onCancel }: Props) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") {
        e.preventDefault();
        if (!e.repeat) onCancel();
      } else if (e.key.toLowerCase() === repeatKey) {
        // A held key would otherwise confirm the moment its own auto-repeat fires.
        e.preventDefault();
        if (!e.repeat) onConfirm();
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [onCancel, onConfirm, repeatKey]);

  return (
    <Dialog title={title} size="confirm" role="alertdialog">
      <p className={styles.text}>{body}</p>
      <div className={styles.actions}>
        <button type="button" className={styles.keep} data-autofocus onClick={onCancel}>
          Keep going <kbd>Esc</kbd>
        </button>
        <button type="button" className={styles.restart} onClick={onConfirm}>
          {confirmLabel} <kbd>{repeatKey.toUpperCase()}</kbd>
        </button>
      </div>
    </Dialog>
  );
}
