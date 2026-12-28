// Cards and randomness. Cards are 0..51: suit = floor(c / 13) in S, H, C, D order, rank = c % 13 + 1 (1 = ace).
// Same encoding as Classic Solitaire, so the card art in cards.ts is shared.

export const SUITS = ["S", "H", "C", "D"] as const;
export type Suit = (typeof SUITS)[number];

export const suitIndex = (c: number) => Math.floor(c / 13);
export const suitOf = (c: number): Suit => SUITS[suitIndex(c)];
export const rankOf = (c: number) => (c % 13) + 1;
export const isRed = (c: number) => suitIndex(c) % 2 === 1;
export const cardOf = (suit: Suit, rank: number) => SUITS.indexOf(suit) * 13 + rank - 1;
export const isCard = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) < 52;

/** Rank for comparisons: 2..14, the ace is high. */
export const highRank = (c: number) => (rankOf(c) === 1 ? 14 : rankOf(c));

/**
 * A seeded generator whose whole state is one uint32 (mulberry32), so the state is saved with the game and a reload
 * continues the same sequence. `state()` gives the value to save.
 */
export function makeRng(seed: number): { next: () => number; int: (n: number) => number; state: () => number } {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, int: (n: number) => Math.floor(next() * n), state: () => a };
}

export function shuffle<T>(items: readonly T[], rng: { int: (n: number) => number }): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const fullDeck = (): number[] => Array.from({ length: 52 }, (_, i) => i);

export function randomSeed(): number {
  return Math.floor(Math.random() * 2_000_000_000) + 1;
}

/** Display order of a hand: by rank (ace high, then suit) or by suit (then rank). */
export function sortCards(cards: readonly number[], by: "rank" | "suit"): number[] {
  return [...cards].sort((a, b) =>
    by === "rank" ? highRank(b) - highRank(a) || suitIndex(a) - suitIndex(b) : suitIndex(a) - suitIndex(b) || highRank(b) - highRank(a),
  );
}
