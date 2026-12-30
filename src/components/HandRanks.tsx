"use client";

import type { GameState } from "@/lib/game";
import { HAND_TYPES } from "@/lib/hands";
import { HandRow } from "./HandRow";
import { Modal } from "./ui";
import { useT } from "./useT";

/** The "i" button's dialog: every poker hand with an example, best first. */
export function HandRanks({ levels, onClose }: { levels: GameState["levels"]; onClose: () => void }) {
  const t = useT();
  return (
    <Modal title={t.handRanks} onClose={onClose} testId="hand-ranks">
      <p className="mb-2 text-xs text-zinc-500">{t.handRanksHelp}</p>
      <ul className="flex flex-col divide-y divide-zinc-100">
        {[...HAND_TYPES].reverse().map((type) => (
          <HandRow key={type} type={type} level={levels[type]} />
        ))}
      </ul>
    </Modal>
  );
}
