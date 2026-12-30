"use client";

import { useState, useSyncExternalStore } from "react";
import { APP_VERSION, canInstall, canInstallServer, promptInstall, subscribeInstall } from "@/lib/pwa";
import { DISCARDS_PER_TABLE, FINAL_TABLE, HANDS_PER_TABLE, MAX_PLAY, MAX_TALISMANS, type GameState } from "@/lib/game";
import { MAX_FORTUNES } from "@/lib/fortunes";
import { handBase, HAND_TYPES, PLAYS_PER_LEVEL } from "@/lib/hands";
import { actions, type Settings, type Stats } from "@/lib/store";
import { btnPrimary, btnSecondary, Choice, Modal, Rich } from "./ui";
import { useT } from "./useT";

const subscribeNothing = () => () => {};
const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches;

export function Menu({
  settings,
  stats,
  game,
  onClose,
  onNewRun,
  onFeedback,
}: {
  settings: Settings;
  stats: Stats;
  game: GameState;
  onClose: () => void;
  onNewRun: () => void;
  onFeedback: () => void;
}) {
  const t = useT();
  const installable = useSyncExternalStore(subscribeInstall, canInstall, canInstallServer);
  const standalone = useSyncExternalStore(subscribeNothing, isStandalone, () => false);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <>
      <Modal title={t.menu} onClose={onClose} testId="menu">
        <div className="flex flex-col gap-5">
          <button type="button" className={btnPrimary} onClick={onNewRun} data-testid="menu-new-run">
            {t.newRun}
          </button>

          <Choice
            label={t.language}
            testId="setting-lang"
            value={settings.lang}
            options={[
              { value: "en", label: "English" },
              { value: "ro", label: "Română" },
            ]}
            onChange={(v) => actions.updateSettings({ lang: v })}
          />

          <section className="flex flex-col gap-1">
            <Choice
              label={t.zoom}
              testId="setting-zoom"
              value={settings.zoom}
              options={[
                { value: 0, label: t.zoomOff },
                { value: 1, label: "1x" },
                { value: 2, label: "2x" },
              ]}
              onChange={(v) => actions.updateSettings({ zoom: v })}
            />
            <p className="text-xs text-zinc-500">{t.zoomHelp}</p>
          </section>

          <section data-testid="levels">
            <h3 className="mb-2 text-sm font-semibold text-zinc-600">{t.levelsTitle}</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-zinc-500">
                  <th className="font-normal">{t.colHand}</th>
                  <th className="text-right font-normal">{t.colLevel}</th>
                  <th className="text-right font-normal">{t.colValue}</th>
                  <th className="text-right font-normal">{t.colPlayed}</th>
                </tr>
              </thead>
              <tbody>
                {[...HAND_TYPES].reverse().map((type) => {
                  const b = handBase(type, game.levels[type]);
                  return (
                    <tr key={type} className="border-t border-zinc-100">
                      <td>{t.hands[type]}</td>
                      <td className="text-right font-semibold">{game.levels[type]}</td>
                      <td className="text-right tabular-nums">
                        {b.points} × {t.num(b.luck)}
                      </td>
                      <td className="text-right tabular-nums">{game.plays[type]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          <section data-testid="stats">
            <h3 className="mb-2 text-sm font-semibold text-zinc-600">{t.stats}</h3>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              <dt>{t.statRuns}</dt>
              <dd className="text-right font-semibold" data-testid="stat-runs">{stats.runs}</dd>
              <dt>{t.statWon}</dt>
              <dd className="text-right font-semibold" data-testid="stat-won">{stats.nightsWon}</dd>
              <dt>{t.statTable}</dt>
              <dd className="text-right font-semibold">{stats.bestTable ? t.statTableValue(stats.bestTable) : "–"}</dd>
              <dt>{t.statHand}</dt>
              <dd className="text-right font-semibold">{stats.bestHand || "–"}</dd>
            </dl>
            <button type="button" className="mt-2 text-xs font-semibold text-zinc-500 underline" onClick={() => setConfirmReset(true)} data-testid="stats-reset">
              {t.resetStats}
            </button>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-zinc-600">{t.app}</h3>
            {standalone ? (
              <p className="text-sm">{t.appInstalled}</p>
            ) : installable ? (
              <button type="button" className={btnPrimary} onClick={() => void promptInstall()} data-testid="menu-install">
                {t.appInstall}
              </button>
            ) : (
              <p className="text-sm text-zinc-700">
                <Rich text={t.appHelp} />
              </p>
            )}
          </section>

          <details className="rounded-lg bg-zinc-50 p-3 text-sm" data-testid="rules">
            <summary className="cursor-pointer font-semibold">{t.rulesTitle}</summary>
            <div className="mt-2 flex flex-col gap-2 text-zinc-700">
              {t
                .rules({
                  tables: FINAL_TABLE,
                  hands: HANDS_PER_TABLE,
                  maxPlay: MAX_PLAY,
                  swaps: DISCARDS_PER_TABLE,
                  perLevel: PLAYS_PER_LEVEL,
                  talismans: MAX_TALISMANS,
                  fortunes: MAX_FORTUNES,
                })
                .map((text, i) => (
                  <p key={i}>
                    <Rich text={text} />
                  </p>
                ))}
            </div>
          </details>

          <button type="button" className={btnSecondary} onClick={onFeedback} data-testid="menu-feedback">
            💬 {t.feedback}
          </button>

          <div className="flex items-center justify-between text-sm">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="font-semibold text-rose-800 underline">
              {t.allGames}
            </a>
            <span className="text-zinc-500" data-testid="app-version">
              {t.version} {APP_VERSION}
            </span>
          </div>
        </div>
      </Modal>

      {confirmReset && (
        <Modal title={t.resetTitle} onClose={() => setConfirmReset(false)} testId="confirm-reset">
          <p className="mb-4">{t.resetText}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={btnSecondary} onClick={() => setConfirmReset(false)} data-testid="confirm-reset-no">
              {t.cancel}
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
              {t.resetYes}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
