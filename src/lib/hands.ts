// Poker hand recognition for 1..5 played cards. Pure, unit-tested.
import { cardOf, highRank, rankOf, suitIndex, type Suit } from "./deck";

export const HAND_TYPES = ["high", "pair", "twoPair", "three", "straight", "flush", "full", "four", "straightFlush", "royal"] as const;
export type HandType = (typeof HAND_TYPES)[number];
export const isHandType = (x: unknown): x is HandType => typeof x === "string" && (HAND_TYPES as readonly string[]).includes(x);

const cards = (...list: [Suit, number][]) => list.map(([suit, rank]) => cardOf(suit, rank));

/** One example of every hand type, for the "i" dialog (names are in i18n.ts). */
export const HAND_EXAMPLE: Record<HandType, number[]> = {
  royal: cards(["H", 1], ["H", 13], ["H", 12], ["H", 11], ["H", 10]),
  straightFlush: cards(["D", 9], ["D", 8], ["D", 7], ["D", 6], ["D", 5]),
  four: cards(["C", 1], ["H", 1], ["S", 1], ["D", 1], ["C", 13]),
  full: cards(["H", 1], ["S", 1], ["D", 1], ["S", 13], ["H", 13]),
  flush: cards(["S", 1], ["S", 10], ["S", 7], ["S", 6], ["S", 3]),
  straight: cards(["D", 5], ["D", 4], ["S", 3], ["H", 2], ["C", 1]),
  three: cards(["H", 1], ["D", 1], ["S", 1], ["C", 13], ["C", 12]),
  twoPair: cards(["H", 1], ["S", 1], ["D", 13], ["C", 13], ["C", 12]),
  pair: cards(["H", 1], ["S", 1], ["H", 13], ["S", 12], ["D", 11]),
  high: cards(["H", 1], ["S", 13], ["D", 12], ["C", 11], ["C", 9]),
};

/** Points and luck ("Noroc") of a hand type at level 1. The score of a hand is (points + card values) × luck. */
export const HAND_BASE: Record<HandType, { points: number; luck: number }> = {
  high: { points: 10, luck: 1 },
  pair: { points: 20, luck: 1 },
  twoPair: { points: 35, luck: 2 },
  three: { points: 45, luck: 2 },
  straight: { points: 60, luck: 3 },
  flush: { points: 65, luck: 3 },
  full: { points: 80, luck: 3 },
  four: { points: 120, luck: 5 },
  straightFlush: { points: 160, luck: 6 },
  royal: { points: 220, luck: 8 },
};

/** What every level above 1 adds to a hand type ("Exersare" and lessons from the shop). */
export const LEVEL_STEP = { points: 10, luck: 0.5 };
/** A hand type gains a level every this many plays. */
export const PLAYS_PER_LEVEL = 3;

export function handBase(type: HandType, level: number): { points: number; luck: number } {
  const b = HAND_BASE[type];
  const up = Math.max(0, level - 1);
  return { points: b.points + up * LEVEL_STEP.points, luck: b.luck + up * LEVEL_STEP.luck };
}

/** Value a scoring card adds: 2..10 its number, J/Q/K 10, ace 11. */
export function cardValue(c: number): number {
  const r = rankOf(c);
  return r === 1 ? 11 : Math.min(r, 10);
}

export interface Evaluated {
  type: HandType;
  /** The played cards that make the hand (they add their value); the rest are played but count for nothing. */
  scoring: number[];
}

function isStraight(ranks: number[]): boolean {
  // `ranks` are 5 distinct high ranks sorted descending. A-2-3-4-5 counts (the ace low).
  if (ranks[0] - ranks[4] === 4) return true;
  return ranks[0] === 14 && ranks[1] === 5 && ranks[4] === 2;
}

export function evaluate(cards: readonly number[]): Evaluated {
  if (cards.length === 0) throw new Error("no cards");
  const sorted = [...cards].sort((a, b) => highRank(b) - highRank(a));
  const groups = new Map<number, number[]>();
  for (const c of sorted) groups.set(highRank(c), [...(groups.get(highRank(c)) ?? []), c]);
  // Biggest groups first, then higher rank.
  const byCount = [...groups.entries()].sort((a, b) => b[1].length - a[1].length || b[0] - a[0]).map(([, g]) => g);

  if (cards.length === 5) {
    const flush = new Set(cards.map(suitIndex)).size === 1;
    const distinct = groups.size === 5;
    const straight = distinct && isStraight(sorted.map(highRank));
    if (straight && flush) {
      const royal = highRank(sorted[0]) === 14 && highRank(sorted[4]) === 10;
      return { type: royal ? "royal" : "straightFlush", scoring: sorted };
    }
    if (byCount[0].length === 4) return { type: "four", scoring: byCount[0] };
    if (byCount[0].length === 3 && byCount[1]?.length === 2) return { type: "full", scoring: sorted };
    if (flush) return { type: "flush", scoring: sorted };
    if (straight) return { type: "straight", scoring: sorted };
  }
  if (byCount[0].length === 4) return { type: "four", scoring: byCount[0] };
  if (byCount[0].length === 3) return { type: "three", scoring: byCount[0] };
  if (byCount[0].length === 2 && byCount[1]?.length === 2) return { type: "twoPair", scoring: [...byCount[0], ...byCount[1]] };
  if (byCount[0].length === 2) return { type: "pair", scoring: byCount[0] };
  return { type: "high", scoring: [sorted[0]] };
}

export const handOrder = (t: HandType) => HAND_TYPES.indexOf(t);
export const isStraightKind = (t: HandType) => t === "straight" || t === "straightFlush" || t === "royal";
export const isFlushKind = (t: HandType) => t === "flush" || t === "straightFlush" || t === "royal";
