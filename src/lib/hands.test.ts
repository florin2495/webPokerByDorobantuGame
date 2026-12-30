import { describe, expect, it } from "vitest";
import { cardOf, makeRng, shuffle, fullDeck, sortCards, type Suit } from "./deck";
import { cardValue, evaluate, handBase, HAND_BASE, HAND_EXAMPLE, HAND_TYPES, type HandType } from "./hands";

/** "AS KH 10D 2C" -> cards. */
const C = (s: string) =>
  s.split(" ").map((t) => {
    const suit = t.slice(-1) as Suit;
    const r = t.slice(0, -1);
    const rank = r === "A" ? 1 : r === "J" ? 11 : r === "Q" ? 12 : r === "K" ? 13 : Number(r);
    return cardOf(suit, rank);
  });

const typeOf = (s: string): HandType => evaluate(C(s)).type;

describe("evaluate", () => {
  it("recognises every hand type", () => {
    expect(typeOf("AS")).toBe("high");
    expect(typeOf("2H 9C KD 5S 7H")).toBe("high");
    expect(typeOf("9H 9C")).toBe("pair");
    expect(typeOf("9H 9C 3S 3D")).toBe("twoPair");
    expect(typeOf("9H 9C 9S")).toBe("three");
    expect(typeOf("5H 6C 7S 8D 9H")).toBe("straight");
    expect(typeOf("2H 7H 9H JH KH")).toBe("flush");
    expect(typeOf("9H 9C 9S 3D 3H")).toBe("full");
    expect(typeOf("9H 9C 9S 9D")).toBe("four");
    expect(typeOf("9H 9C 9S 9D 2C")).toBe("four");
    expect(typeOf("5S 6S 7S 8S 9S")).toBe("straightFlush");
    expect(typeOf("10D JD QD KD AD")).toBe("royal");
  });

  it("counts the ace low in A-2-3-4-5, but not round the corner", () => {
    expect(typeOf("AS 2H 3C 4D 5S")).toBe("straight");
    expect(typeOf("AH 2H 3H 4H 5H")).toBe("straightFlush");
    expect(typeOf("QS KH AC 2D 3S")).toBe("high");
  });

  it("the example of every hand is that hand", () => {
    for (const t of HAND_TYPES) {
      expect(HAND_EXAMPLE[t]).toHaveLength(5);
      expect(evaluate(HAND_EXAMPLE[t]).type).toBe(t);
    }
  });

  it("needs five cards for straights and flushes", () => {
    expect(typeOf("2H 7H 9H JH")).toBe("high");
    expect(typeOf("5H 6C 7S 8D")).toBe("high");
  });

  it("scores only the cards that make the hand", () => {
    expect(evaluate(C("9H 9C KS")).scoring.sort()).toEqual(C("9H 9C").sort());
    expect(evaluate(C("2H 9C KD")).scoring).toEqual(C("KD"));
    expect(evaluate(C("AS 2H")).scoring).toEqual(C("AS"));
    expect(evaluate(C("9H 9C 3S 3D KH")).scoring).toHaveLength(4);
    expect(evaluate(C("9H 9C 9S 3D 3H")).scoring).toHaveLength(5);
    expect(evaluate(C("9H 9C 9S 9D 2C")).scoring).toHaveLength(4);
  });

  it("the best hand of any 1-5 random cards has scoring cards out of the played ones", () => {
    const rng = makeRng(42);
    for (let i = 0; i < 2000; i++) {
      const cards = shuffle(fullDeck(), rng).slice(0, 1 + rng.int(5));
      const ev = evaluate(cards);
      expect(HAND_TYPES).toContain(ev.type);
      expect(ev.scoring.length).toBeGreaterThan(0);
      for (const c of ev.scoring) expect(cards).toContain(c);
    }
  });
});

describe("values", () => {
  it("cards: number, figures 10, ace 11", () => {
    expect(C("2S 10H JC QD KS AH").map(cardValue)).toEqual([2, 10, 10, 10, 10, 11]);
  });

  it("better hands are worth more at level 1, levels add points and luck", () => {
    for (let i = 1; i < HAND_TYPES.length; i++) {
      const a = HAND_BASE[HAND_TYPES[i - 1]];
      const b = HAND_BASE[HAND_TYPES[i]];
      expect(b.points * b.luck).toBeGreaterThan(a.points * a.luck);
    }
    expect(handBase("pair", 1)).toEqual(HAND_BASE.pair);
    expect(handBase("pair", 3)).toEqual({ points: HAND_BASE.pair.points + 20, luck: HAND_BASE.pair.luck + 1 });
  });
});

describe("deck", () => {
  it("the same seed shuffles the same way", () => {
    expect(shuffle(fullDeck(), makeRng(7))).toEqual(shuffle(fullDeck(), makeRng(7)));
    expect(shuffle(fullDeck(), makeRng(7))).not.toEqual(shuffle(fullDeck(), makeRng(8)));
    expect([...shuffle(fullDeck(), makeRng(7))].sort((a, b) => a - b)).toEqual(fullDeck());
  });

  it("the generator continues from its saved state", () => {
    const a = makeRng(99);
    a.next();
    const saved = a.state();
    const b = makeRng(saved);
    expect(b.next()).toBe(a.next());
  });

  it("sorts by rank (ace high) or by suit", () => {
    expect(sortCards(C("2H AS KD 2S"), "rank")).toEqual(C("AS KD 2S 2H"));
    expect(sortCards(C("2H AS KD 2S"), "suit")).toEqual(C("AS 2S 2H KD"));
  });
});
