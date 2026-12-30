"use client";

import { useState } from "react";
import { MAX_TALISMANS, isQuirkTable, targetOf, type GameState, type ShopItem } from "@/lib/game";
import { FORTUNE_EMOJI, MAX_FORTUNES } from "@/lib/fortunes";
import { LEVEL_STEP } from "@/lib/hands";
import { describeItem } from "@/lib/i18n";
import { actions } from "@/lib/store";
import { TALISMANS } from "@/lib/talismans";
import { ItemInfo } from "./ItemInfo";
import { Modal, Rich } from "./ui";
import { useT } from "./useT";

/** "Taraba": between two tables. Buy talismans, lessons and fortune cards, change the offer, then go to the next table. */
export function Shop({ g }: { g: GameState }) {
  const t = useT();
  const [info, setInfo] = useState<number | null>(null);
  if (!g.shop) return null;
  const infoItem = info === null ? undefined : g.shop.items[info];
  const nameOf = (it: ShopItem) =>
    it.kind === "talisman"
      ? `${TALISMANS[it.id].emoji} ${t.talismans[it.id].name}`
      : it.kind === "fortune"
        ? `${FORTUNE_EMOJI[it.id]} ${t.fortunes[it.id].name}`
        : `📖 ${t.lesson(t.hands[it.hand])}`;
  const next = g.table + 1;
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto" data-testid="shop">
      <h2 className="text-center text-lg font-bold">🛒 {t.shop}</h2>
      <p className="text-center text-xs text-white/75">
        {t.shopHelp(MAX_TALISMANS, MAX_FORTUNES)}
      </p>

      <ul className="flex flex-col gap-2">
        {g.shop.items.map((it, i) => {
          const full =
            (it.kind === "talisman" && g.talismans.length >= MAX_TALISMANS) || (it.kind === "fortune" && g.fortunes.length >= MAX_FORTUNES);
          const blocked = it.sold || it.price > g.money || full;
          const reason = it.sold ? t.bought : full ? t.noRoom : it.price > g.money ? t.noMoney : null;
          const show =
            it.kind === "talisman"
              ? {
                  emoji: TALISMANS[it.id].emoji,
                  name: t.talismans[it.id].name,
                  kind: t.kindTalisman,
                  text: describeItem(t.talismans[it.id], TALISMANS[it.id].start),
                }
              : it.kind === "fortune"
                ? { emoji: FORTUNE_EMOJI[it.id], name: t.fortunes[it.id].name, kind: t.kindFortune, text: describeItem(t.fortunes[it.id]) }
                : {
                    emoji: "📖",
                    name: t.lesson(t.hands[it.hand]),
                    kind: null,
                    text: t.lessonText(t.hands[it.hand], g.levels[it.hand] + (it.sold ? 0 : 1), LEVEL_STEP.points, t.num(LEVEL_STEP.luck)),
                  };
          return (
            <li key={i} className={`flex items-center gap-3 rounded-xl p-2 ${it.sold ? "bg-black/20 opacity-60" : "bg-amber-50 text-rose-950"}`} data-shop-item={i}>
              <span className="text-3xl">{show.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="font-bold">{show.name}</div>
                {show.kind && <div className="text-[11px] opacity-60">{show.kind}</div>}
                <div className="text-xs">{show.text}</div>
              </div>
              <button
                type="button"
                onClick={() => setInfo(i)}
                aria-label={t.infoLabel(show.name)}
                data-testid={`info-${i}`}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-serif text-lg font-bold italic ${it.sold ? "bg-white/15" : "bg-rose-950/10"}`}
              >
                i
              </button>
              <button
                type="button"
                disabled={blocked}
                onClick={() => actions.buy(i)}
                data-testid={`buy-${i}`}
                className="min-h-11 min-w-20 rounded-lg bg-rose-800 px-2 text-sm font-bold text-white disabled:bg-zinc-400"
              >
                {reason ?? t.lei(it.price)}
              </button>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        disabled={g.money < g.shop.rerollCost}
        onClick={() => actions.reroll()}
        data-testid="reroll"
        className="min-h-11 rounded-lg bg-white/15 font-semibold disabled:opacity-40"
      >
        {t.reroll(g.shop.rerollCost)}
      </button>

      <div className="mt-auto rounded-xl bg-black/25 p-2 text-sm">
        <div>
          <Rich text={t.nextTarget(next, targetOf(next))} />
        </div>
        {isQuirkTable(next) && <div className="text-xs text-amber-200">{t.nextQuirk(next)}</div>}
      </div>
      <button type="button" onClick={() => actions.nextTable()} data-testid="next-table" className="min-h-12 rounded-lg bg-amber-400 font-bold text-rose-950">
        {t.goTo(next)}
      </button>

      {infoItem && (
        <Modal title={nameOf(infoItem)} onClose={() => setInfo(null)} testId="shop-info">
          <ItemInfo item={infoItem} levels={g.levels} />
        </Modal>
      )}
    </section>
  );
}
