"use client";

import type { GameState } from "@/lib/game";
import { handBase, type HandType } from "@/lib/hands";
import { describeItem } from "@/lib/i18n";
import type { FortuneId } from "@/lib/fortunes";
import { TALISMAN_HANDS, TALISMANS, type TalismanId } from "@/lib/talismans";
import { HandRow } from "./HandRow";
import { Rich } from "./ui";
import { useT } from "./useT";

export type InfoItem = { kind: "talisman"; id: TalismanId; value?: number } | { kind: "fortune"; id: FortuneId } | { kind: "lesson"; hand: HandType; sold?: boolean };

/** The full explanation of something from the shop: what it does, an example with numbers, the hands it is about. */
export function ItemInfo({ item, levels }: { item: InfoItem; levels: GameState["levels"] }) {
  const t = useT();
  let short: string | null = null;
  let detail: string[];
  let hands: readonly HandType[] = [];
  if (item.kind === "talisman") {
    short = describeItem(t.talismans[item.id], item.value ?? TALISMANS[item.id].start);
    detail = t.talismanDetails[item.id];
    hands = TALISMAN_HANDS[item.id] ?? [];
  } else if (item.kind === "fortune") {
    short = describeItem(t.fortunes[item.id]);
    detail = t.fortuneDetails[item.id];
  } else {
    // A bought lesson already raised the level: keep explaining the step it made.
    const level = levels[item.hand] - (item.sold ? 1 : 0);
    const show = (n: number) => {
      const b = handBase(item.hand, n);
      return `${b.points} × ${t.num(b.luck)}`;
    };
    detail = t.lessonDetails(t.hands[item.hand], level, show(level), show(level + 1));
    hands = [item.hand];
  }
  return (
    <div className="flex flex-col gap-2 text-sm" data-testid="item-info">
      {short && <p className="text-base font-semibold">{short}</p>}
      {detail.map((text, i) => (
        <p key={i} className="text-zinc-700">
          <Rich text={text} />
        </p>
      ))}
      {hands.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-zinc-500">{t.infoHands}</h3>
          <ul className="flex flex-col divide-y divide-zinc-100">
            {hands.map((h) => (
              <HandRow key={h} type={h} level={levels[h]} />
            ))}
          </ul>
        </div>
      )}
      <p className="rounded-lg bg-zinc-100 p-2 text-xs text-zinc-600">
        <Rich text={t.infoFormula} />
      </p>
    </div>
  );
}
