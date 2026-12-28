"use client";

import { useState, useSyncExternalStore } from "react";
import { cardLabel, faceUrl } from "@/lib/cards";
import { sortCards } from "@/lib/deck";
import {
  canDiscard,
  canPlay,
  FINAL_TABLE,
  MAX_TALISMANS,
  minPlay,
  QUIRK_INFO,
  scoreHand,
  type GameState,
  type ScoreLine,
  type ScoreResult,
} from "@/lib/game";
import { HAND_NAME } from "@/lib/hands";
import { actions, getServerSnapshot, getSnapshot, subscribe, type Settings } from "@/lib/store";
import { sellPrice, talismanText, TALISMANS, type Owned } from "@/lib/talismans";
import { canInstall, canInstallServer, promptInstall, subscribeInstall } from "@/lib/pwa";
import { Menu } from "./Menu";
import { Shop } from "./Shop";
import { UpdateButton } from "./UpdateButton";
import { btnPrimary, btnSecondary, Modal } from "./ui";

/** Noroc with at most two decimals, Romanian comma: 4.5 -> "4,5". */
export const fmtLuck = (x: number) => String(Math.round(x * 100) / 100).replace(".", ",");

export function Game() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const installable = useSyncExternalStore(subscribeInstall, canInstall, canInstallServer);
  const [menu, setMenu] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [talisman, setTalisman] = useState<number | null>(null);

  if (!snap) return <main className="h-full" />;
  const { game: g, settings, stats } = snap;

  const askNewRun = () => {
    if (g.started && g.phase !== "lost" && g.phase !== "victory") setConfirmNew(true);
    else actions.newRun();
  };

  return (
    <main className="mx-auto flex h-full max-w-xl flex-col gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <div className="flex min-h-0 flex-wrap items-center justify-center gap-2 empty:hidden">
        <UpdateButton />
        {installable && (
          <button type="button" data-testid="install" onClick={() => void promptInstall()} className="min-h-9 rounded-full bg-white/90 px-3 text-sm font-bold text-rose-950">
            📲 Instalează pe telefon
          </button>
        )}
      </div>

      <Header g={g} onMenu={() => setMenu(true)} />
      <Talismans list={g.talismans} onOpen={setTalisman} />

      {g.phase === "shop" ? (
        <Shop g={g} />
      ) : (
        <Table g={g} settings={settings} hint={snap.hint} />
      )}

      {g.phase === "cashout" && g.cashout && (
        <Modal title={`Masa ${g.table} e a ta!`} onClose={() => actions.collect()} testId="cashout">
          <p className="mb-3 text-sm text-zinc-600">
            Ai făcut <b>{g.score}</b> din {g.target}.
          </p>
          <dl className="mb-4 grid grid-cols-[1fr_auto] gap-y-1 text-sm">
            <dt>Câștig pe masă</dt>
            <dd className="text-right font-semibold">{g.cashout.base} lei</dd>
            {g.cashout.hands > 0 && (
              <>
                <dt>Mâini nefolosite ({g.cashout.hands})</dt>
                <dd className="text-right font-semibold">{g.cashout.hands} lei</dd>
              </>
            )}
            {g.cashout.interest > 0 && (
              <>
                <dt>Dobândă (1 leu la 5 lei)</dt>
                <dd className="text-right font-semibold">{g.cashout.interest} lei</dd>
              </>
            )}
            {g.cashout.talismans > 0 && (
              <>
                <dt>Talismane</dt>
                <dd className="text-right font-semibold">{g.cashout.talismans} lei</dd>
              </>
            )}
            <dt className="border-t pt-1 font-bold">Total</dt>
            <dd className="border-t pt-1 text-right font-bold">{g.cashout.total} lei</dd>
          </dl>
          <button type="button" className={`${btnPrimary} w-full`} onClick={() => actions.collect()} data-testid="collect">
            {g.table === FINAL_TABLE && !g.endless ? "Ia banii" : "Ia banii și mergi la tarabă"}
          </button>
        </Modal>
      )}

      {g.phase === "lost" && (
        <Modal title="S-a terminat seara" onClose={() => undefined} testId="lost-dialog">
          <p className="mb-2">
            La masa {g.table} ai strâns {g.score} din {g.target}.
          </p>
          <p className="mb-4 text-sm text-zinc-600">Cea mai bună mână din seara asta: {g.bestHand} puncte.</p>
          <button type="button" className={`${btnPrimary} w-full`} onClick={() => actions.newRun()} data-testid="lost-new-run">
            Seară nouă
          </button>
        </Modal>
      )}

      {g.phase === "victory" && (
        <Modal title="Ai câștigat seara! 🎉" onClose={() => undefined} testId="victory-dialog">
          <p className="mb-2">Ai trecut de toate cele {FINAL_TABLE} mese. Dorobanțu își scoate pălăria.</p>
          <p className="mb-4 text-sm text-zinc-600">
            Cea mai bună mână: {g.bestHand} puncte. Ai {g.money} lei.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={btnSecondary} onClick={() => actions.newRun()} data-testid="victory-new-run">
              Seară nouă
            </button>
            <button type="button" className={btnPrimary} onClick={() => actions.continueEndless()} data-testid="victory-continue">
              Mai joc
            </button>
          </div>
        </Modal>
      )}

      {talisman !== null && g.talismans[talisman] && (
        <TalismanDialog
          t={g.talismans[talisman]}
          canSell={g.phase === "play" || g.phase === "shop"}
          onSell={() => {
            actions.sell(talisman);
            setTalisman(null);
          }}
          onClose={() => setTalisman(null)}
        />
      )}

      {menu && (
        <Menu
          settings={settings}
          stats={stats}
          game={g}
          onClose={() => setMenu(false)}
          onNewRun={() => {
            setMenu(false);
            askNewRun();
          }}
        />
      )}

      {confirmNew && (
        <Modal title="Începi o seară nouă?" onClose={() => setConfirmNew(false)} testId="confirm-new">
          <p className="mb-4">Seara de acum (masa {g.table}, {g.money} lei, talismanele) se pierde.</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={btnSecondary} onClick={() => setConfirmNew(false)}>
              Renunță
            </button>
            <button
              type="button"
              className={btnPrimary}
              data-testid="confirm-new-yes"
              onClick={() => {
                actions.newRun();
                setConfirmNew(false);
              }}
            >
              Seară nouă
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}

function Header({ g, onMenu }: { g: GameState; onMenu: () => void }) {
  const pct = g.target > 0 ? Math.min(100, Math.round((g.score / g.target) * 100)) : 0;
  return (
    <header className="flex flex-col gap-1.5 rounded-xl bg-black/25 p-2">
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-bold" data-testid="table">
          Masa {g.table}
          {g.endless ? "" : ` / ${FINAL_TABLE}`}
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-amber-300 px-2.5 py-0.5 text-sm font-bold text-rose-950" data-testid="money">
            {g.money} lei
          </span>
          <button
            type="button"
            onClick={onMenu}
            aria-label="Meniu"
            data-testid="menu-open"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-xl"
          >
            ☰
          </button>
        </div>
      </div>
      <div className="flex items-baseline justify-between text-sm">
        <span>
          Scor <b data-testid="score">{g.score}</b>
        </span>
        <span>
          Țintă <b data-testid="target">{g.target}</b>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-black/30">
        <div className="h-full rounded-full bg-amber-300 transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
      {g.quirk && (
        <p className="rounded-lg bg-rose-950/70 px-2 py-1 text-xs" data-testid="quirk">
          <b>Masa lui {QUIRK_INFO[g.quirk].host}:</b> {QUIRK_INFO[g.quirk].rule}
        </p>
      )}
    </header>
  );
}

function Talismans({ list, onOpen }: { list: Owned[]; onOpen: (i: number) => void }) {
  return (
    <section className="flex items-center gap-1.5" aria-label="Talismanele tale" data-testid="talismans">
      {Array.from({ length: MAX_TALISMANS }, (_, i) => {
        const t = list[i];
        return t ? (
          <button
            key={t.id}
            type="button"
            onClick={() => onOpen(i)}
            data-talisman={t.id}
            aria-label={TALISMANS[t.id].name}
            className="flex h-12 flex-1 flex-col items-center justify-center rounded-lg bg-amber-100 text-rose-950 shadow"
          >
            <span className="text-xl leading-none">{TALISMANS[t.id].emoji}</span>
            {(t.id === "sarmaua" || t.id === "carbune") && <span className="text-[10px] font-bold leading-none">{t.value}</span>}
          </button>
        ) : (
          <div key={`empty-${i}`} className="h-12 flex-1 rounded-lg border-2 border-dashed border-white/20" />
        );
      })}
    </section>
  );
}

function TalismanDialog({ t, canSell, onSell, onClose }: { t: Owned; canSell: boolean; onSell: () => void; onClose: () => void }) {
  const d = TALISMANS[t.id];
  return (
    <Modal title={`${d.emoji} ${d.name}`} onClose={onClose} testId="talisman-dialog">
      <p className="mb-4">{talismanText(t)}</p>
      {canSell && (
        <button type="button" className={`${btnSecondary} w-full`} onClick={onSell} data-testid="talisman-sell">
          Vinde pe {sellPrice(t.id)} lei
        </button>
      )}
    </Modal>
  );
}

function Lines({ lines }: { lines: ScoreLine[] }) {
  return (
    <ul className="mt-1 flex flex-wrap gap-1 text-[11px]">
      {lines.map((l, i) => (
        <li key={i} className="rounded bg-black/25 px-1.5 py-0.5">
          {l.label}
          {l.points ? ` +${l.points}` : ""}
          {l.luck ? ` +${fmtLuck(l.luck)} N` : ""}
          {l.times ? ` ×${fmtLuck(l.times)}` : ""}
        </li>
      ))}
    </ul>
  );
}

function ScoreBox({ title, r, preview }: { title: string; r: ScoreResult; preview: boolean }) {
  return (
    <div className="rounded-xl bg-black/25 p-2" data-testid={preview ? "preview" : "last-hand"}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-white/70">{title}</span>
        <span className="font-bold" data-testid={preview ? "preview-type" : "last-type"}>
          {HAND_NAME[r.type]}
          {r.level > 1 && <span className="ml-1 text-xs text-amber-200">niv. {r.level}</span>}
        </span>
      </div>
      <div className="mt-1 flex items-center justify-center gap-2 text-lg font-bold tabular-nums">
        <span className="rounded-md bg-sky-700 px-2">{r.points}</span>
        <span>×</span>
        <span className="rounded-md bg-rose-700 px-2">{fmtLuck(r.luck)}</span>
        <span>=</span>
        <span className="text-amber-300" data-testid={preview ? "preview-total" : "last-total"}>
          {preview ? "≈ " : ""}
          {r.total}
        </span>
      </div>
      <Lines lines={r.lines} />
    </div>
  );
}

function Table({ g, settings, hint }: { g: GameState; settings: Settings; hint: number[] | null }) {
  const hand = sortCards(g.hand, settings.sortBy);
  const selected = g.hand.filter((c) => g.selected.includes(c));
  const preview = g.phase === "play" && selected.length > 0 ? scoreHand(g, selected) : null;
  const scoring = new Set(g.last?.scoring ?? []);
  const tooFew = g.phase === "play" && selected.length > 0 && selected.length < minPlay(g);

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-2" data-testid="board">
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-2">
        {g.last && (
          <div>
            <ScoreBox title="Mâna jucată" r={g.last} preview={false} />
            <div className="mt-1 flex justify-center gap-1">
              {g.last.played.map((c) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={c}
                  src={faceUrl(c, settings.zoom)}
                  alt={cardLabel(c)}
                  draggable={false}
                  className={`w-9 rounded-sm ${scoring.has(c) ? "" : "opacity-40"}`}
                />
              ))}
            </div>
          </div>
        )}
        {preview && <ScoreBox title={`Ai ales ${selected.length} ${selected.length === 1 ? "carte" : "cărți"}`} r={preview} preview />}
        {tooFew && <p className="text-center text-sm text-amber-200">La masa asta joci cel puțin {minPlay(g)} cărți.</p>}
      </div>

      <div className="grid grid-cols-8 gap-1 pt-4" data-testid="hand">
        {hand.map((c) => {
          const sel = g.selected.includes(c);
          return (
            <button
              key={c}
              type="button"
              onClick={() => actions.toggle(c)}
              aria-pressed={sel}
              aria-label={cardLabel(c)}
              data-card={c}
              data-selected={sel}
              className={`relative transition-transform duration-150 ${sel ? "-translate-y-4" : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={faceUrl(c, settings.zoom)}
                alt=""
                draggable={false}
                className={`w-full rounded-md shadow ${sel ? (hint?.includes(c) ? "ring-3 ring-sky-300" : "ring-3 ring-amber-300") : ""}`}
              />
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-xs text-white/80">
        <span data-testid="hands-left">Mâini: {g.handsLeft}</span>
        <span data-testid="discards-left">Schimburi: {g.discardsLeft}</span>
        <span data-testid="deck-left">Pachet: {g.deck.length}</span>
      </div>

      <div className="grid grid-cols-[auto_auto_1fr_1fr] gap-1.5">
        <button
          type="button"
          className="min-h-12 rounded-lg bg-white/15 px-2 text-xs leading-tight font-semibold"
          onClick={() => actions.updateSettings({ sortBy: settings.sortBy === "rank" ? "suit" : "rank" })}
          data-testid="sort"
          aria-label="Sortează cărțile"
        >
          {settings.sortBy === "rank" ? "După număr" : "După culoare"}
        </button>
        <button type="button" className="min-h-12 rounded-lg bg-white/15 px-2 text-sm font-semibold" onClick={() => actions.hint()} data-testid="hint" disabled={g.phase !== "play"}>
          Sfat
        </button>
        <button
          type="button"
          className="min-h-12 rounded-lg bg-sky-700 px-2 font-bold disabled:opacity-40"
          disabled={!canDiscard(g)}
          onClick={() => actions.discard()}
          data-testid="discard"
        >
          Schimbă
        </button>
        <button
          type="button"
          className="min-h-12 rounded-lg bg-amber-400 px-2 font-bold text-rose-950 disabled:opacity-40"
          disabled={!canPlay(g)}
          onClick={() => actions.play()}
          data-testid="play"
        >
          Joacă
        </button>
      </div>
    </section>
  );
}
