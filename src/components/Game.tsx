"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { cardLabel, faceUrl } from "@/lib/cards";
import { sortCards } from "@/lib/deck";
import {
  canDiscard,
  canPlay,
  FINAL_TABLE,
  MAX_TALISMANS,
  minPlay,
  playFortune,
  scoreHand,
  type GameState,
  type ScoreResult,
} from "@/lib/game";
import { FORTUNE_EMOJI, MAX_FORTUNES, type FortuneId } from "@/lib/fortunes";
import { lineLabel } from "@/lib/i18n";
import { actions, getServerSnapshot, getSnapshot, subscribe, type Settings } from "@/lib/store";
import { sellPrice, TALISMANS, type Owned } from "@/lib/talismans";
import { canInstall, canInstallServer, promptInstall, subscribeInstall } from "@/lib/pwa";
import { Feedback } from "./Feedback";
import { HandRanks } from "./HandRanks";
import { ItemInfo } from "./ItemInfo";
import { Menu } from "./Menu";
import { Shop } from "./Shop";
import { UpdateButton } from "./UpdateButton";
import { btnPrimary, btnSecondary, Modal, Rich } from "./ui";
import { useLang, useT } from "./useT";

export function Game() {
  const t = useT();
  const lang = useLang();
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const installable = useSyncExternalStore(subscribeInstall, canInstall, canInstallServer);
  const [menu, setMenu] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [ranks, setRanks] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const [talisman, setTalisman] = useState<number | null>(null);
  const [fortune, setFortune] = useState<number | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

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
            {t.install}
          </button>
        )}
      </div>

      <Header g={g} onMenu={() => setMenu(true)} onRanks={() => setRanks(true)} onFeedback={() => setFeedback(true)} />
      <Items g={g} onTalisman={setTalisman} onFortune={setFortune} />

      {g.phase === "shop" ? (
        <Shop g={g} />
      ) : (
        <Table g={g} settings={settings} hint={snap.hint} />
      )}

      {g.phase === "cashout" && g.cashout && (
        <Modal title={t.wonTable(g.table)} onClose={() => actions.collect()} testId="cashout">
          <p className="mb-3 text-sm text-zinc-600">
            <Rich text={t.scoredOf(g.score, g.target)} />
          </p>
          <dl className="mb-4 grid grid-cols-[1fr_auto] gap-y-1 text-sm">
            <dt>{t.cashBase}</dt>
            <dd className="text-right font-semibold">{t.lei(g.cashout.base)}</dd>
            {g.cashout.hands > 0 && (
              <>
                <dt>{t.cashHands(g.cashout.hands)}</dt>
                <dd className="text-right font-semibold">{t.lei(g.cashout.hands)}</dd>
              </>
            )}
            {g.cashout.interest > 0 && (
              <>
                <dt>{t.cashInterest}</dt>
                <dd className="text-right font-semibold">{t.lei(g.cashout.interest)}</dd>
              </>
            )}
            {g.cashout.talismans > 0 && (
              <>
                <dt>{t.talismansTitle}</dt>
                <dd className="text-right font-semibold">{t.lei(g.cashout.talismans)}</dd>
              </>
            )}
            <dt className="border-t pt-1 font-bold">{t.total}</dt>
            <dd className="border-t pt-1 text-right font-bold">{t.lei(g.cashout.total)}</dd>
          </dl>
          <button type="button" className={`${btnPrimary} w-full`} onClick={() => actions.collect()} data-testid="collect">
            {g.table === FINAL_TABLE && !g.endless ? t.takeMoney : t.takeMoneyShop}
          </button>
        </Modal>
      )}

      {g.phase === "lost" && (
        <Modal title={t.lostTitle} onClose={() => undefined} testId="lost-dialog">
          <p className="mb-2">
            {t.lostText(g.table, g.score, g.target)}
          </p>
          <p className="mb-4 text-sm text-zinc-600">{t.lostBest(g.bestHand)}</p>
          <button type="button" className={`${btnPrimary} w-full`} onClick={() => actions.newRun()} data-testid="lost-new-run">
            {t.newRun}
          </button>
        </Modal>
      )}

      {g.phase === "victory" && (
        <Modal title={t.victoryTitle} onClose={() => undefined} testId="victory-dialog">
          <p className="mb-2">{t.victoryText(FINAL_TABLE)}</p>
          <p className="mb-4 text-sm text-zinc-600">
            {t.victoryBest(g.bestHand, g.money)}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={btnSecondary} onClick={() => actions.newRun()} data-testid="victory-new-run">
              {t.newRun}
            </button>
            <button type="button" className={btnPrimary} onClick={() => actions.continueEndless()} data-testid="victory-continue">
              {t.playOn}
            </button>
          </div>
        </Modal>
      )}

      {talisman !== null && g.talismans[talisman] && (
        <TalismanDialog
          o={g.talismans[talisman]}
          levels={g.levels}
          canSell={g.phase === "play" || g.phase === "shop"}
          onSell={() => {
            actions.sell(talisman);
            setTalisman(null);
          }}
          onClose={() => setTalisman(null)}
        />
      )}

      {fortune !== null && g.fortunes[fortune] && (
        <FortuneDialog
          id={g.fortunes[fortune]}
          levels={g.levels}
          canUse={playFortune(g, fortune) !== null}
          onUse={() => {
            actions.fortune(fortune);
            setFortune(null);
          }}
          onClose={() => setFortune(null)}
        />
      )}

      {ranks && <HandRanks levels={g.levels} onClose={() => setRanks(false)} />}
      {feedback && <Feedback onClose={() => setFeedback(false)} />}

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
          onFeedback={() => {
            setMenu(false);
            setFeedback(true);
          }}
        />
      )}

      {confirmNew && (
        <Modal title={t.confirmNewTitle} onClose={() => setConfirmNew(false)} testId="confirm-new">
          <p className="mb-4">{t.confirmNewText(g.table, g.money)}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={btnSecondary} onClick={() => setConfirmNew(false)}>
              {t.cancel}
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
              {t.newRun}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}

function Header({ g, onMenu, onRanks, onFeedback }: { g: GameState; onMenu: () => void; onRanks: () => void; onFeedback: () => void }) {
  const t = useT();
  const round = "flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-xl";
  const pct = g.target > 0 ? Math.min(100, Math.round((g.score / g.target) * 100)) : 0;
  return (
    <header className="flex flex-col gap-1.5 rounded-xl bg-black/25 p-2">
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-bold" data-testid="table">
          {t.table} {g.table}
          {g.endless ? "" : ` / ${FINAL_TABLE}`}
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-amber-300 px-2.5 py-0.5 text-sm font-bold text-rose-950" data-testid="money">
            {t.lei(g.money)}
          </span>
          <button type="button" onClick={onRanks} aria-label={t.handRanks} data-testid="ranks-open" className={`${round} font-serif font-bold italic`}>
            i
          </button>
          <button type="button" onClick={onFeedback} aria-label={t.feedback} data-testid="feedback-open" className={round}>
            💬
          </button>
          <button
            type="button"
            onClick={onMenu}
            aria-label={t.menu}
            data-testid="menu-open"
            className={round}
          >
            ☰
          </button>
        </div>
      </div>
      <div className="flex items-baseline justify-between text-sm">
        <span>
          {t.score} <b data-testid="score">{g.score}</b>
        </span>
        <span>
          {t.target} <b data-testid="target">{g.target}</b>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-black/30">
        <div className="h-full rounded-full bg-amber-300 transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
      {g.quirk && (
        <p className="rounded-lg bg-rose-950/70 px-2 py-1 text-xs" data-testid="quirk">
          <b>{t.hostTable(t.quirks[g.quirk].host)}</b> {t.quirks[g.quirk].rule}
        </p>
      )}
    </header>
  );
}

/** One row: the 5 talisman places, then the 2 places for fortune cards. */
function Items({ g, onTalisman, onFortune }: { g: GameState; onTalisman: (i: number) => void; onFortune: (i: number) => void }) {
  const t = useT();
  return (
    <div className="flex items-center gap-3">
      <section className="flex flex-5 items-center gap-1.5" aria-label={t.yourTalismans} data-testid="talismans">
        {Array.from({ length: MAX_TALISMANS }, (_, i) => {
          const o = g.talismans[i];
          return o ? (
            <button
              key={o.id}
              type="button"
              onClick={() => onTalisman(i)}
              data-talisman={o.id}
              aria-label={t.talismans[o.id].name}
              className="flex h-12 min-w-0 flex-1 flex-col items-center justify-center rounded-lg bg-amber-100 text-rose-950 shadow"
            >
              <span className="text-xl leading-none">{TALISMANS[o.id].emoji}</span>
              {(o.id === "sarmaua" || o.id === "carbune") && <span className="text-[10px] font-bold leading-none">{o.value}</span>}
            </button>
          ) : (
            <div key={`empty-${i}`} className="h-12 min-w-0 flex-1 rounded-lg border-2 border-dashed border-white/20" />
          );
        })}
      </section>
      <section className="flex flex-2 items-center gap-1.5" aria-label={t.yourFortunes} data-testid="fortunes">
        {Array.from({ length: MAX_FORTUNES }, (_, i) => {
          const id = g.fortunes[i];
          return id ? (
            <button
              key={id}
              type="button"
              onClick={() => onFortune(i)}
              data-fortune={id}
              aria-label={t.fortunes[id].name}
              className="flex h-12 min-w-0 flex-1 items-center justify-center rounded-lg bg-indigo-200 text-xl text-indigo-950 shadow"
            >
              {FORTUNE_EMOJI[id]}
            </button>
          ) : (
            <div key={`empty-${i}`} className="h-12 min-w-0 flex-1 rounded-lg border-2 border-dashed border-indigo-300/40" />
          );
        })}
      </section>
    </div>
  );
}

function TalismanDialog({
  o,
  levels,
  canSell,
  onSell,
  onClose,
}: {
  o: Owned;
  levels: GameState["levels"];
  canSell: boolean;
  onSell: () => void;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <Modal title={`${TALISMANS[o.id].emoji} ${t.talismans[o.id].name}`} onClose={onClose} testId="talisman-dialog">
      <ItemInfo item={{ kind: "talisman", id: o.id, value: o.value }} levels={levels} />
      {canSell && (
        <button type="button" className={`${btnSecondary} mt-4 w-full`} onClick={onSell} data-testid="talisman-sell">
          {t.sellFor(sellPrice(o.id))}
        </button>
      )}
    </Modal>
  );
}

function FortuneDialog({
  id,
  levels,
  canUse,
  onUse,
  onClose,
}: {
  id: FortuneId;
  levels: GameState["levels"];
  canUse: boolean;
  onUse: () => void;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <Modal title={`${FORTUNE_EMOJI[id]} ${t.fortunes[id].name}`} onClose={onClose} testId="fortune-dialog">
      <ItemInfo item={{ kind: "fortune", id }} levels={levels} />
      <p className="mt-2 mb-4 text-sm text-zinc-500">{canUse ? t.usedOnce : t.cannotUse}</p>
      <button type="button" className={`${btnPrimary} w-full`} disabled={!canUse} onClick={onUse} data-testid="fortune-use">
        {t.useCard}
      </button>
    </Modal>
  );
}

function Lines({ r }: { r: ScoreResult }) {
  const t = useT();
  return (
    <ul className="mt-1 flex flex-wrap gap-1 text-[11px]">
      {r.lines.map((l, i) => (
        <li key={i} className="rounded bg-black/25 px-1.5 py-0.5">
          {lineLabel(t, l.key, r.level)}
          {l.points ? ` +${l.points}` : ""}
          {l.luck ? ` +${t.num(l.luck)} ${t.luckShort}` : ""}
          {l.times ? ` ×${t.num(l.times)}` : ""}
        </li>
      ))}
    </ul>
  );
}

function ScoreBox({ title, r, preview }: { title: string; r: ScoreResult; preview: boolean }) {
  const t = useT();
  return (
    <div className="rounded-xl bg-black/25 p-2" data-testid={preview ? "preview" : "last-hand"}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-white/70">{title}</span>
        <span className="font-bold" data-testid={preview ? "preview-type" : "last-type"}>
          {t.hands[r.type]}
          {r.level > 1 && <span className="ml-1 text-xs text-amber-200">{t.levelShort(r.level)}</span>}
        </span>
      </div>
      <div className="mt-1 flex items-center justify-center gap-2 text-lg font-bold tabular-nums">
        <span className="rounded-md bg-sky-700 px-2">{r.points}</span>
        <span>×</span>
        <span className="rounded-md bg-rose-700 px-2">{t.num(r.luck)}</span>
        <span>=</span>
        <span className="text-amber-300" data-testid={preview ? "preview-total" : "last-total"}>
          {preview ? "≈ " : ""}
          {r.total}
        </span>
      </div>
      <Lines r={r} />
    </div>
  );
}

function Table({ g, settings, hint }: { g: GameState; settings: Settings; hint: number[] | null }) {
  const t = useT();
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
            <ScoreBox title={t.playedHand} r={g.last} preview={false} />
            <div className="mt-1 flex justify-center gap-1">
              {g.last.played.map((c) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={c}
                  src={faceUrl(c, settings.zoom)}
                  alt={cardLabel(c, t.suits)}
                  draggable={false}
                  className={`w-9 rounded-sm ${scoring.has(c) ? "" : "opacity-40"}`}
                />
              ))}
            </div>
          </div>
        )}
        {preview && <ScoreBox title={t.chosen(selected.length)} r={preview} preview />}
        {tooFew && <p className="text-center text-sm text-amber-200">{t.atLeast(minPlay(g))}</p>}
        {!preview && (g.boost.points > 0 || g.boost.luck > 0) && (
          <p className="text-center text-sm text-indigo-200" data-testid="boost">
            {t.boostReady}
            {g.boost.points > 0 && ` +${g.boost.points}`}
            {g.boost.luck > 0 && ` +${t.num(g.boost.luck)} ${t.luckShort}`}
          </p>
        )}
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
              aria-label={cardLabel(c, t.suits)}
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
        <span data-testid="hands-left">{t.handsLeft}: {g.handsLeft}</span>
        <span data-testid="discards-left">{t.swapsLeft}: {g.discardsLeft}</span>
        <span data-testid="deck-left">{t.deckLeft}: {g.deck.length}</span>
      </div>

      <div className="grid grid-cols-[auto_auto_1fr_1fr] gap-1.5">
        <button
          type="button"
          className="min-h-12 rounded-lg bg-white/15 px-2 text-xs leading-tight font-semibold"
          onClick={() => actions.updateSettings({ sortBy: settings.sortBy === "rank" ? "suit" : "rank" })}
          data-testid="sort"
          aria-label={t.sortLabel}
        >
          {settings.sortBy === "rank" ? t.byRank : t.bySuit}
        </button>
        <button type="button" className="min-h-12 rounded-lg bg-white/15 px-2 text-sm font-semibold" onClick={() => actions.hint()} data-testid="hint" disabled={g.phase !== "play"}>
          {t.hint}
        </button>
        <button
          type="button"
          className="min-h-12 rounded-lg bg-sky-700 px-2 font-bold disabled:opacity-40"
          disabled={!canDiscard(g)}
          onClick={() => actions.discard()}
          data-testid="discard"
        >
          {t.swap}
        </button>
        <button
          type="button"
          className="min-h-12 rounded-lg bg-amber-400 px-2 font-bold text-rose-950 disabled:opacity-40"
          disabled={!canPlay(g)}
          onClick={() => actions.play()}
          data-testid="play"
        >
          {t.play}
        </button>
      </div>
    </section>
  );
}
