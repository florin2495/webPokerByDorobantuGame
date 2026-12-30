import { describe, expect, it } from "vitest";
import { collect, newRun, playHand, type GameState } from "./game";
import { cardOf } from "./deck";
import { DEFAULT_SETTINGS, EMPTY_STATS, parseSettings, parseStats, updateStats } from "./store";

describe("settings and statistics from storage", () => {
  it("fills in defaults for anything missing or wrong", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings({ sortBy: "suit", zoom: 2 })).toEqual({ sortBy: "suit", zoom: 2, lang: "en" });
    expect(parseSettings({ lang: "ro" }).lang).toBe("ro");
    expect(parseSettings({ lang: "de" }).lang).toBe("en");
    expect(parseSettings({ sortBy: "x", zoom: 7 })).toEqual(DEFAULT_SETTINGS);
    expect(parseStats({ runs: 3, nightsWon: -1, bestTable: "x", bestHand: 12.7 })).toEqual({ runs: 3, nightsWon: 0, bestTable: 0, bestHand: 12 });
  });
});

describe("updateStats", () => {
  const pairHand = (patch: Partial<GameState>): GameState => {
    const s = newRun(1);
    const hand = [cardOf("H", 13), cardOf("S", 13), ...s.hand.filter((c) => c % 13 !== 12).slice(0, 6)];
    const deck = [...s.deck, ...s.hand].filter((c) => !hand.includes(c));
    return { ...s, quirk: null, hand, deck, selected: hand.slice(0, 2), ...patch };
  };

  it("a run counts as played at its first move, the best hand is kept", () => {
    const s = pairHand({});
    const n = playHand(s)!;
    const st = updateStats(EMPTY_STATS, s, n);
    expect(st.runs).toBe(1);
    expect(st.bestHand).toBe(n.last!.total);
    expect(updateStats(st, n, playHand({ ...n, selected: [n.hand[0]] })!).runs).toBe(1);
  });

  it("a won table raises the best table, a won night is counted once", () => {
    const s = pairHand({ table: 8, target: 10, started: true });
    const won = playHand(s)!;
    const st = updateStats(EMPTY_STATS, s, won);
    expect(st.bestTable).toBe(8);
    const v = collect(won)!;
    expect(updateStats(st, won, v).nightsWon).toBe(1);
    expect(updateStats(updateStats(st, won, v), v, v).nightsWon).toBe(1);
  });
});
