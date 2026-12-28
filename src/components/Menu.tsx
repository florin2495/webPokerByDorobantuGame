"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { APP_VERSION, BASE_PATH, canInstall, canInstallServer, promptInstall, subscribeInstall } from "@/lib/pwa";
import { DISCARDS_PER_TABLE, FINAL_TABLE, HANDS_PER_TABLE, MAX_PLAY, MAX_TALISMANS, type GameState } from "@/lib/game";
import { handBase, HAND_NAME, HAND_TYPES, PLAYS_PER_LEVEL } from "@/lib/hands";
import { actions, type Settings, type Stats } from "@/lib/store";
import { btnPrimary, btnSecondary, Choice, Modal } from "./ui";

const subscribeNothing = () => () => {};
const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches;
const fmt = (x: number) => String(x).replace(".", ",");

export function Menu({
  settings,
  stats,
  game,
  onClose,
  onNewRun,
}: {
  settings: Settings;
  stats: Stats;
  game: GameState;
  onClose: () => void;
  onNewRun: () => void;
}) {
  const installable = useSyncExternalStore(subscribeInstall, canInstall, canInstallServer);
  const standalone = useSyncExternalStore(subscribeNothing, isStandalone, () => false);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <>
      <Modal title="Meniu" onClose={onClose} testId="menu">
        <div className="flex flex-col gap-5">
          <button type="button" className={btnPrimary} onClick={onNewRun} data-testid="menu-new-run">
            Seară nouă
          </button>

          <section className="flex flex-col gap-1">
            <Choice
              label="Zoom in"
              testId="setting-zoom"
              value={settings.zoom}
              options={[
                { value: 0, label: "Fără" },
                { value: 1, label: "1x" },
                { value: 2, label: "2x" },
              ]}
              onChange={(v) => actions.updateSettings({ zoom: v })}
            />
            <p className="text-xs text-zinc-500">Cifre și semne mai mari pe cărți. Se ține minte pe telefonul acesta.</p>
          </section>

          <section data-testid="levels">
            <h3 className="mb-2 text-sm font-semibold text-zinc-600">Mâinile tale în seara asta</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-zinc-500">
                  <th className="font-normal">Mâna</th>
                  <th className="text-right font-normal">Niv.</th>
                  <th className="text-right font-normal">Puncte × Noroc</th>
                  <th className="text-right font-normal">Jucată</th>
                </tr>
              </thead>
              <tbody>
                {[...HAND_TYPES].reverse().map((t) => {
                  const b = handBase(t, game.levels[t]);
                  return (
                    <tr key={t} className="border-t border-zinc-100">
                      <td>{HAND_NAME[t]}</td>
                      <td className="text-right font-semibold">{game.levels[t]}</td>
                      <td className="text-right tabular-nums">
                        {b.points} × {fmt(b.luck)}
                      </td>
                      <td className="text-right tabular-nums">{game.plays[t]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          <section data-testid="stats">
            <h3 className="mb-2 text-sm font-semibold text-zinc-600">Statistici</h3>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              <dt>Seri începute</dt>
              <dd className="text-right font-semibold" data-testid="stat-runs">{stats.runs}</dd>
              <dt>Seri câștigate</dt>
              <dd className="text-right font-semibold" data-testid="stat-won">{stats.nightsWon}</dd>
              <dt>Cea mai departe</dt>
              <dd className="text-right font-semibold">{stats.bestTable ? `masa ${stats.bestTable}` : "–"}</dd>
              <dt>Cea mai bună mână</dt>
              <dd className="text-right font-semibold">{stats.bestHand || "–"}</dd>
            </dl>
            <button type="button" className="mt-2 text-xs font-semibold text-zinc-500 underline" onClick={() => setConfirmReset(true)} data-testid="stats-reset">
              Șterge statisticile
            </button>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-zinc-600">Aplicația pe telefon</h3>
            {standalone ? (
              <p className="text-sm">Jocul rulează ca aplicație instalată ✓. Merge și fără internet.</p>
            ) : installable ? (
              <button type="button" className={btnPrimary} onClick={() => void promptInstall()} data-testid="menu-install">
                📲 Instalează PokerByDorobantu pe telefon
              </button>
            ) : (
              <p className="text-sm text-zinc-700">
                În Chrome: apasă meniul <b>⋮</b> (sus, dreapta), apoi <b>Instalează aplicația</b> sau <b>Adaugă pe ecranul
                de pornire</b>. Pe iPhone (Safari): butonul <b>Partajează</b>, apoi <b>Adaugă pe ecranul principal</b>.
              </p>
            )}
          </section>

          <details className="rounded-lg bg-zinc-50 p-3 text-sm" data-testid="rules">
            <summary className="cursor-pointer font-semibold">Cum se joacă</summary>
            <div className="mt-2 flex flex-col gap-2 text-zinc-700">
              <p>
                O seară are {FINAL_TABLE} mese. La fiecare masă primești 8 cărți dintr-un pachet amestecat și trebuie să
                strângi scorul țintă în cel mult {HANDS_PER_TABLE} mâini.
              </p>
              <p>
                Alegi 1-{MAX_PLAY} cărți și apeși <b>Joacă</b>. Se recunoaște cea mai bună mână de poker din ele (Pereche,
                Chintă, Full…). Scorul = (puncte de mână + valoarea cărților care fac mâna) × <b>Noroc</b>. Cărțile valorează
                cât scrie pe ele, figurile 10, Asul 11.
              </p>
              <p>
                <b>Schimbă</b> aruncă cărțile alese și îți dă altele ({DISCARDS_PER_TABLE} schimburi pe masă). <b>Sfat</b>{" "}
                alege mâna cea mai bună din ce ai.
              </p>
              <p>
                <b>Exersarea:</b> la fiecare {PLAYS_PER_LEVEL} mâini de același fel, mâna urcă un nivel. <b>Seria:</b> aceeași
                mână jucată din nou la aceeași masă dă +1 Noroc (cel mult +3).
              </p>
              <p>
                Mesele 3, 6 și 8 au un <b>nărav</b>, o regulă care te încurcă, dar plătesc mai bine. După fiecare masă iei lei
                (plus 1 leu pentru fiecare mână nefolosită și dobândă) și treci pe la <b>tarabă</b>: talismane (cel mult{" "}
                {MAX_TALISMANS}) și lecții care urcă o mână un nivel.
              </p>
              <p>Talismanele adună întâi puncte, apoi Noroc, apoi înmulțesc Norocul, deci ordinea lor nu contează. Jocul se salvează singur.</p>
            </div>
          </details>

          <FeedbackForm />

          <div className="flex items-center justify-between text-sm">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="font-semibold text-rose-800 underline">
              ← Toate jocurile
            </a>
            <span className="text-zinc-500" data-testid="app-version">
              Versiunea {APP_VERSION}
            </span>
          </div>
        </div>
      </Modal>

      {confirmReset && (
        <Modal title="Ștergi statisticile?" onClose={() => setConfirmReset(false)} testId="confirm-reset">
          <p className="mb-4">Serile, recordurile și cea mai bună mână se pun pe zero. Nu se mai pot aduce înapoi.</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={btnSecondary} onClick={() => setConfirmReset(false)} data-testid="confirm-reset-no">
              Renunță
            </button>
            <button
              type="button"
              className={btnPrimary}
              onClick={() => {
                actions.resetStats();
                setConfirmReset(false);
              }}
              data-testid="confirm-reset-yes"
            >
              Șterge
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

function FeedbackForm() {
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${BASE_PATH}/api/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, website }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Nu am putut trimite mesajul. Încearcă din nou.");
      }
      setMessage("");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nu am putut trimite mesajul. Încearcă din nou.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="rounded-lg bg-zinc-50 p-3 text-sm">
      <summary className="cursor-pointer font-semibold">💬 Trimite o părere</summary>
      {sent ? (
        <p role="status" className="py-4 text-center font-semibold">
          Mulțumim! Mesajul a ajuns.
        </p>
      ) : (
        <form onSubmit={(e) => void submit(e)} className="mt-2 flex flex-col gap-2">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={1000}
            rows={4}
            required
            aria-label="Mesaj"
            placeholder="Ce problemă ai găsit sau ce am putea îmbunătăți?"
            className="rounded-lg border border-zinc-300 bg-white p-2 text-base"
          />
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />
          {error && <p className="text-sm font-semibold text-red-700">{error}</p>}
          <button type="submit" className={btnSecondary} disabled={busy || message.trim().length === 0}>
            {busy ? "Se trimite…" : "Trimite"}
          </button>
        </form>
      )}
    </details>
  );
}
