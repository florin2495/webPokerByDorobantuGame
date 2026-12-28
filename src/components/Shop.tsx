"use client";

import { MAX_TALISMANS, isQuirkTable, targetOf, type GameState } from "@/lib/game";
import { HAND_NAME, LEVEL_STEP } from "@/lib/hands";
import { actions } from "@/lib/store";
import { TALISMANS } from "@/lib/talismans";

/** "Taraba": between two tables. Buy talismans and lessons, change the offer, then go to the next table. */
export function Shop({ g }: { g: GameState }) {
  if (!g.shop) return null;
  const full = g.talismans.length >= MAX_TALISMANS;
  const next = g.table + 1;
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto" data-testid="shop">
      <h2 className="text-center text-lg font-bold">🛒 Taraba</h2>
      <p className="text-center text-xs text-white/75">
        Atinge un talisman de sus ca să-l vinzi. Ai loc pentru {MAX_TALISMANS} talismane.
      </p>

      <ul className="flex flex-col gap-2">
        {g.shop.items.map((it, i) => {
          const blocked = it.sold || it.price > g.money || (it.kind === "talisman" && full);
          const reason = it.sold ? "Cumpărat" : it.kind === "talisman" && full ? "Nu mai ai loc" : it.price > g.money ? "Nu ajung banii" : null;
          return (
            <li key={i} className={`flex items-center gap-3 rounded-xl p-2 ${it.sold ? "bg-black/20 opacity-60" : "bg-amber-50 text-rose-950"}`} data-shop-item={i}>
              <span className="text-3xl">{it.kind === "talisman" ? TALISMANS[it.id].emoji : "📖"}</span>
              <div className="min-w-0 flex-1">
                <div className="font-bold">{it.kind === "talisman" ? TALISMANS[it.id].name : `Lecție: ${HAND_NAME[it.hand]}`}</div>
                <div className="text-xs">
                  {it.kind === "talisman"
                    ? TALISMANS[it.id].desc.replace("{v}", String(TALISMANS[it.id].start ?? 0))
                    : `Urcă ${HAND_NAME[it.hand]} la nivelul ${g.levels[it.hand] + 1}: +${LEVEL_STEP.points} puncte și +${String(LEVEL_STEP.luck).replace(".", ",")} Noroc.`}
                </div>
              </div>
              <button
                type="button"
                disabled={blocked}
                onClick={() => actions.buy(i)}
                data-testid={`buy-${i}`}
                className="min-h-11 min-w-20 rounded-lg bg-rose-800 px-2 text-sm font-bold text-white disabled:bg-zinc-400"
              >
                {reason ?? `${it.price} lei`}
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
        🔄 Alte talismane ({g.shop.rerollCost} lei)
      </button>

      <div className="mt-auto rounded-xl bg-black/25 p-2 text-sm">
        <div>
          Masa {next}: țintă <b>{targetOf(next)}</b>
        </div>
        {isQuirkTable(next) && <div className="text-xs text-amber-200">Masa {next} are un nărav: îl afli când te așezi. Plătește 2 lei în plus.</div>}
      </div>
      <button type="button" onClick={() => actions.nextTable()} data-testid="next-table" className="min-h-12 rounded-lg bg-amber-400 font-bold text-rose-950">
        La masa {next} →
      </button>
    </section>
  );
}
