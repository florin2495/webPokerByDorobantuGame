"use client";

import { cardLabel, faceUrl } from "@/lib/cards";
import { evaluate, handBase, HAND_EXAMPLE, type HandType } from "@/lib/hands";
import { useT } from "./useT";

/** One poker hand: name, points × Luck at `level`, and an example (cards that don't count are faded). */
export function HandRow({ type, level }: { type: HandType; level: number }) {
  const t = useT();
  const cards = HAND_EXAMPLE[type];
  const { scoring } = evaluate(cards);
  const base = handBase(type, level);
  return (
    <li className="flex items-center justify-between gap-2 py-1.5" data-hand-rank={type}>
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
}
