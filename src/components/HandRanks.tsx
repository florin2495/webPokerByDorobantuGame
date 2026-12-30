"use client";

import { cardLabel, faceUrl } from "@/lib/cards";
import type { GameState } from "@/lib/game";
import { evaluate, handBase, HAND_EXAMPLE, HAND_TYPES } from "@/lib/hands";
import { Modal } from "./ui";
import { useT } from "./useT";

/** The "i" button's dialog: every poker hand with an example, best first. */
export function HandRanks({ levels, onClose }: { levels: GameState["levels"]; onClose: () => void }) {
  const t = useT();
  return (
    <Modal title={t.handRanks} onClose={onClose} testId="hand-ranks">
      <p className="mb-2 text-xs text-zinc-500">{t.handRanksHelp}</p>
      <ul className="flex flex-col divide-y divide-zinc-100">
        {[...HAND_TYPES].reverse().map((type) => {
          const cards = HAND_EXAMPLE[type];
          const { scoring } = evaluate(cards);
          const base = handBase(type, levels[type]);
          return (
            <li key={type} className="flex items-center justify-between gap-2 py-1.5" data-hand-rank={type}>
              <div className="min-w-0">
                <div className="text-sm leading-tight font-bold">{t.hands[type]}</div>
                <div className="text-xs text-zinc-500 tabular-nums">
                  {base.points} × {t.num(base.luck)}
                </div>
              </div>
              <div className="flex shrink-0 gap-0.5">
                {cards.map((c) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={c}
                    src={faceUrl(c, 2)}
                    alt={cardLabel(c, t.suits)}
                    draggable={false}
                    className={`w-9 rounded-sm ${scoring.includes(c) ? "" : "opacity-40"}`}
                  />
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
