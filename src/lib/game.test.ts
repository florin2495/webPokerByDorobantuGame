import { describe, expect, it } from "vitest";
import { cardOf, makeRng, type Suit } from "./deck";
import {
  bestPlay,
  buy,
  canPlay,
  collect,
  continueEndless,
  discard,
  FINAL_TABLE,
  HAND_SIZE,
  HANDS_PER_TABLE,
  isQuirkTable,
  isValidGame,
  MAX_TALISMANS,
  migrateGame,
  newRun,
  nextTable,
  playFortune,
  playHand,
  reroll,
  scoreHand,
  sell,
  START_MONEY,
  targetOf,
  toggleSelect,
  type GameState,
} from "./game";
import { FORTUNE_IDS, type FortuneId } from "./fortunes";
import { PLAYS_PER_LEVEL } from "./hands";
import { ownedOf, TALISMANS, type TalismanId } from "./talismans";

const C = (s: string) =>
  s.split(" ").map((t) => {
    const suit = t.slice(-1) as Suit;
    const r = t.slice(0, -1);
    const rank = r === "A" ? 1 : r === "J" ? 11 : r === "Q" ? 12 : r === "K" ? 13 : Number(r);
    return cardOf(suit, rank);
  });

/** A run at table 1 with a chosen hand of 8 and the given cards selected. */
function withHand(hand: string, selected: string, patch: Partial<GameState> = {}): GameState {
  const s = newRun(1);
  const h = C(hand);
  const deck = s.deck.concat(s.hand).filter((c) => !h.includes(c));
  return { ...s, quirk: null, hand: h, deck, selected: selected ? C(selected) : [], ...patch };
}

const withTalismans = (ids: TalismanId[], s: GameState): GameState => ({ ...s, talismans: ids.map(ownedOf) });

describe("a new run", () => {
  it("deals 8 cards from a full deck and starts at table 1 with 4 lei", () => {
    const s = newRun(123);
    expect(s.hand).toHaveLength(HAND_SIZE);
    expect(s.deck).toHaveLength(52 - HAND_SIZE);
    expect(new Set([...s.hand, ...s.deck]).size).toBe(52);
    expect(s.table).toBe(1);
    expect(s.money).toBe(START_MONEY);
    expect(s.handsLeft).toBe(HANDS_PER_TABLE);
    expect(s.target).toBe(targetOf(1));
    expect(s.quirk).toBeNull();
    expect(isValidGame(s)).toBe(true);
  });

  it("is the same for the same seed", () => {
    expect(newRun(5)).toEqual(newRun(5));
  });

  it("targets grow every table and tables 3, 6 and 8 have a rule", () => {
    for (let t = 2; t <= 12; t++) expect(targetOf(t)).toBeGreaterThan(targetOf(t - 1));
    expect([1, 2, 3, 4, 5, 6, 7, 8].filter(isQuirkTable)).toEqual([3, 6, 8]);
  });
});

describe("scoring", () => {
  it("(hand points + card values) × luck", () => {
    const s = withHand("KH KS 2C 4D 6H 8S 9C JD", "KH KS");
    const r = scoreHand(s, C("KH KS"));
    expect(r.type).toBe("pair");
    expect(r.points).toBe(20 + 10 + 10);
    expect(r.luck).toBe(1);
    expect(r.total).toBe(40);
  });

  it("cards that do not make the hand add nothing", () => {
    const s = withHand("KH KS 2C 4D 6H 8S 9C JD", "");
    expect(scoreHand(s, C("KH KS 2C")).total).toBe(scoreHand(s, C("KH KS")).total);
  });

  it("talismans: + points, then + luck, then × luck", () => {
    const s = withTalismans(["ie", "potcoava", "opinca"], withHand("5H 6C 7S 8D 9H KS KC 2D", ""));
    // Straight: 60 + 35 cards + 50 Opinca = 145 points; luck 3 + 3 Potcoava = 6; Ia cu altiță only for Full or better.
    const r = scoreHand(s, C("5H 6C 7S 8D 9H"));
    expect(r.points).toBe(145);
    expect(r.luck).toBe(6);
    expect(r.total).toBe(870);
  });

  it("each talisman does what its text says", () => {
    const base = withHand("AH 2H 3H 4H 6S KS KC QD", "");
    const gain = (id: TalismanId, cards: string, patch: Partial<GameState> = {}) =>
      scoreHand(withTalismans([id], { ...base, ...patch }), C(cards)).total - scoreHand({ ...base, ...patch }, C(cards)).total;
    expect(gain("ghiocel", "KS KC")).toBe(40);
    expect(gain("ghiocel", "AH 2H 3H 4H")).toBe(0);
    expect(gain("busuioc", "KS KC")).toBe((20 + 20 + 30) * 3 - 40);
    expect(gain("toaca", "KS KC")).toBe(40 * 5 - 40);
    expect(gain("cocos", "AH")).toBeGreaterThan(0);
    expect(gain("cocos", "KS")).toBe(0);
    expect(gain("dochia", "KS KC", { handsLeft: 1 })).toBe(40);
    expect(gain("dochia", "KS KC", { handsLeft: 2 })).toBe(0);
    expect(gain("cojoc", "KS KC")).toBe(20);
    expect(gain("felinar", "KS KC", { money: 9 })).toBe(80);
    expect(gain("plosca", "2H 3H 4H 6S")).toBe(12); // high card: only the 6 scores
    expect(gain("plosca", "KS KC")).toBe(0);
    expect(gain("sarmaua", "KS KC")).toBe(80);
  });

  it("the numbers in the detailed explanations (i18n.ts) are right", () => {
    const s = withHand("KH KS KC AH AS AD 9C 4D", "");
    const total = (ids: TalismanId[], cards: string, patch: Partial<GameState> = {}) =>
      scoreHand(withTalismans(ids, { ...s, ...patch }), C(cards)).total;
    expect(total([], "AH AS AD KH KS")).toBe(399);
    expect(total(["ie"], "AH AS AD KH KS")).toBe(798);
    expect(total(["ie"], "KH KS")).toBe(40);
    expect(total(["potcoava"], "KH KS")).toBe(160);
    expect(total(["potcoava", "palarie"], "KH KS")).toBe(192);
    expect(total(["martisor"], "KH KS")).toBe(100);
    expect(total(["cocos"], "KH KS AD")).toBe(200);
    expect(total(["cireasa"], "KH KS")).toBe(280);
    expect(total(["plosca"], "4D 4H")).toBe(52);
    expect(total(["opinca"], "5H 6C 7S 8D 9H")).toBe(435);
    expect(total([], "5H 6C 7S 8D 9H", { boost: { points: 60, luck: 0 } })).toBe(465);
  });

  it("Zarul vechi doubles the luck only when the roll hits", () => {
    const s = withTalismans(["zar"], withHand("KH KS 2C 4D 6H 8S 9C JD", ""));
    expect(scoreHand(s, C("KH KS"), true).total).toBe(80);
    expect(scoreHand(s, C("KH KS"), false).total).toBe(40);
    expect(scoreHand(s, C("KH KS"), null).total).toBe(40);
  });

  it("Pălăria counts the other talismans", () => {
    const s = withTalismans(["palarie", "ghiocel", "busuioc"], withHand("KH KS 2C 4D 6H 8S 9C JD", ""));
    const r = scoreHand(s, C("KH KS"));
    expect(r.luck).toBe(Math.round((1 + 2) * 1.4 * 100) / 100);
  });

  it("table rules: aces or hearts worth nothing, first hand halved", () => {
    const s = withHand("AH AS 2C 4D 6H 8S 9C JD", "");
    expect(scoreHand({ ...s, quirk: "noAces" }, C("AH AS")).total).toBe(20);
    expect(scoreHand({ ...s, quirk: "noHearts" }, C("AH AS")).total).toBe(31);
    expect(scoreHand({ ...s, quirk: "halfFirst" }, C("AH AS")).total).toBe(21);
    expect(scoreHand({ ...s, quirk: "halfFirst", handsPlayed: 1 }, C("AH AS")).total).toBe(42);
  });

  it("the same hand type again at the table adds luck (Seria), at most +3", () => {
    const s = withHand("KH KS 2C 4D 6H 8S 9C JD", "");
    expect(scoreHand({ ...s, streak: { type: "pair", count: 1 } }, C("KH KS")).luck).toBe(2);
    expect(scoreHand({ ...s, streak: { type: "pair", count: 9 } }, C("KH KS")).luck).toBe(4);
    expect(scoreHand({ ...s, streak: { type: "three", count: 2 } }, C("KH KS")).luck).toBe(1);
  });
});

describe("playing a table", () => {
  it("select up to 5 cards, only from the hand", () => {
    let s = withHand("KH KS 2C 4D 6H 8S 9C JD", "");
    for (const c of C("KH KS 2C 4D 6H")) s = toggleSelect(s, c)!;
    expect(s.selected).toHaveLength(5);
    expect(toggleSelect(s, C("8S")[0])).toBeNull();
    expect(toggleSelect(s, C("AS")[0])).toBeNull();
    expect(toggleSelect(s, C("KH")[0])!.selected).toHaveLength(4);
  });

  it("a hand adds its score, uses a hand and draws back up to 8", () => {
    const s = withHand("KH KS 2C 4D 6H 8S 9C JD", "KH KS");
    const n = playHand(s)!;
    expect(n.score).toBe(40);
    expect(n.handsLeft).toBe(s.handsLeft - 1);
    expect(n.hand).toHaveLength(HAND_SIZE);
    expect(n.hand).not.toContain(C("KH")[0]);
    expect(n.deck).toHaveLength(s.deck.length - 2);
    expect(n.last?.total).toBe(40);
    expect(n.started).toBe(true);
  });

  it("a change uses a change, not a hand, and Cărbunele grows", () => {
    const s = withTalismans(["carbune"], withHand("KH KS 2C 4D 6H 8S 9C JD", "2C 4D 6H"));
    const n = discard(s)!;
    expect(n.discardsLeft).toBe(s.discardsLeft - 1);
    expect(n.handsLeft).toBe(s.handsLeft);
    expect(n.hand).toHaveLength(HAND_SIZE);
    expect(n.talismans[0].value).toBe(9);
    expect(discard({ ...n, discardsLeft: 0, selected: C("KH") })).toBeNull();
  });

  it("Sarmaua shrinks after every hand and is gone at 0", () => {
    let s = withTalismans(["sarmaua"], withHand("KH KS 2C 4D 6H 8S 9C JD", "2C", { target: 999999, handsLeft: 99 }));
    for (let i = 0; i < 7; i++) s = playHand({ ...s, selected: [s.hand[0]] })!;
    expect(s.talismans[0].value).toBe(10);
    s = playHand({ ...s, selected: [s.hand[0]] })!;
    expect(s.talismans).toHaveLength(0);
  });

  it("reaching the target ends the table with lei; running out of hands loses", () => {
    const s = withHand("KH KS 2C 4D 6H 8S 9C JD", "KH KS", { target: 40, money: 12 });
    const won = playHand(s)!;
    expect(won.phase).toBe("cashout");
    // 3 for the table, +1 per hand left (3), +2 interest on 12 lei.
    expect(won.cashout).toEqual({ base: 3, hands: 3, interest: 2, talismans: 0, total: 8 });
    const lost = playHand({ ...s, target: 1000, handsLeft: 1 })!;
    expect(lost.phase).toBe("lost");
  });

  it("Pușculița pays for the changes left", () => {
    const s = withTalismans(["pusculita"], withHand("KH KS 2C 4D 6H 8S 9C JD", "KH KS", { target: 10, discardsLeft: 2 }));
    expect(playHand(s)!.cashout?.talismans).toBe(4);
  });

  it("a hand type levels up after a few plays", () => {
    let s = withHand("KH KS 2C 4D 6H 8S 9C JD", "", { target: 999999, handsLeft: 99 });
    for (let i = 0; i < PLAYS_PER_LEVEL; i++) s = playHand({ ...s, selected: [s.hand[0]] })!;
    expect(s.levels.high).toBe(2);
    expect(s.plays.high).toBe(PLAYS_PER_LEVEL);
  });

  it("rules: at least 3 cards, one hand less, no changes", () => {
    const s = withHand("KH KS 2C 4D 6H 8S 9C JD", "KH KS");
    expect(canPlay({ ...s, quirk: "min3" })).toBe(false);
    expect(canPlay({ ...s, quirk: "min3", selected: C("KH KS 2C") })).toBe(true);
    // Find seeds whose table 3 gets each rule, and check the counters.
    let found = 0;
    for (let seed = 1; seed < 400 && found < 2; seed++) {
      const at3 = nextTable({ ...newRun(seed), table: 2, phase: "shop", shop: { items: [], rerollCost: 2 } })!;
      if (at3.quirk === "lessHand") {
        expect(at3.handsLeft).toBe(HANDS_PER_TABLE - 1);
        found++;
      }
      if (at3.quirk === "noDiscards") expect(at3.discardsLeft).toBe(0);
    }
    expect(found).toBeGreaterThan(0);
  });

  it("Cireașa amară takes a hand every table", () => {
    const s = withTalismans(["cireasa"], { ...newRun(3), phase: "shop", shop: { items: [], rerollCost: 2 } });
    const n = nextTable(s)!;
    expect(n.handsLeft).toBe(HANDS_PER_TABLE - 1 - (n.quirk === "lessHand" ? 1 : 0));
  });

  it("the hint picks a hand at least as good as any single card or pair", () => {
    const s = withHand("KH KS KC 4D 6H 8S 9C JD", "");
    const best = bestPlay(s)!;
    expect(scoreHand(s, best).type).toBe("three");
  });
});

describe("shop", () => {
  function atShop(seed = 11, money = 20): GameState {
    const s = withHand("KH KS 2C 4D 6H 8S 9C JD", "KH KS", { target: 10, money });
    return collect(playHand({ ...s, rng: seed })!)!;
  }

  it("collecting the lei opens the shop with 3 talismans, a lesson and a fortune card", () => {
    const s = atShop();
    expect(s.phase).toBe("shop");
    expect(s.shop!.items.filter((i) => i.kind === "talisman")).toHaveLength(3);
    expect(s.shop!.items.filter((i) => i.kind === "lesson")).toHaveLength(1);
    expect(s.shop!.items.filter((i) => i.kind === "fortune")).toHaveLength(1);
    expect(isValidGame(s)).toBe(true);
  });

  it("buying costs lei, a talisman is added, a lesson raises a level", () => {
    const s = atShop();
    const tIndex = s.shop!.items.findIndex((i) => i.kind === "talisman");
    const item = s.shop!.items[tIndex];
    const n = buy(s, tIndex)!;
    expect(n.money).toBe(s.money - item.price);
    expect(n.talismans).toHaveLength(1);
    expect(buy(n, tIndex)).toBeNull();
    const lIndex = s.shop!.items.findIndex((i) => i.kind === "lesson");
    const lesson = s.shop!.items[lIndex];
    if (lesson.kind !== "lesson") throw new Error("no lesson");
    expect(buy(s, lIndex)!.levels[lesson.hand]).toBe(2);
    expect(buy({ ...s, money: 0 }, tIndex)).toBeNull();
  });

  it("no more than 5 talismans; selling gives half the price back", () => {
    const s = atShop(11, 100);
    const full = withTalismans(["potcoava", "ghiocel", "cocos", "opinca", "felinar"], s);
    const tIndex = full.shop!.items.findIndex((i) => i.kind === "talisman");
    expect(full.talismans).toHaveLength(MAX_TALISMANS);
    expect(buy(full, tIndex)).toBeNull();
    const sold = sell(full, 0)!;
    expect(sold.talismans).toHaveLength(4);
    expect(sold.money).toBe(full.money + Math.floor(TALISMANS.potcoava.price / 2));
  });

  it("the shop never offers a talisman you have", () => {
    for (let seed = 1; seed < 60; seed++) {
      const s = withTalismans(["potcoava", "ghiocel"], atShop(seed));
      const again = reroll({ ...s, money: 100 })!;
      for (const it of again.shop!.items) if (it.kind === "talisman") expect(["potcoava", "ghiocel"]).not.toContain(it.id);
    }
  });

  it("changing the offer costs more every time", () => {
    const s = atShop(11, 20);
    const a = reroll(s)!;
    expect(a.money).toBe(s.money - 2);
    expect(a.shop!.rerollCost).toBe(3);
    expect(reroll({ ...a, money: 2 })).toBeNull();
  });

  it("the next table resets the score and deals again", () => {
    const s = atShop();
    const n = nextTable(s)!;
    expect(n.table).toBe(2);
    expect(n.score).toBe(0);
    expect(n.phase).toBe("play");
    expect(n.hand).toHaveLength(HAND_SIZE);
    expect(n.target).toBe(targetOf(2));
  });
});

describe("fortune cards", () => {
  const HAND = "KH KS 2C 4D 6H 8S 9C JD";
  const holding = (id: FortuneId, patch: Partial<GameState> = {}) => withHand(HAND, "", { fortunes: [id], target: 1000, ...patch });

  it("each one does what its text says and is used up", () => {
    for (const id of FORTUNE_IDS) {
      const n = playFortune(holding(id, { last: scoreHand(withHand(HAND, ""), C("KH KS")) }), 0)!;
      expect(n.fortunes).toEqual([]);
      expect(isValidGame(n)).toBe(true);
    }
    const s = holding("drumul");
    expect(playFortune(s, 0)!.handsLeft).toBe(s.handsLeft + 1);
    expect(playFortune(holding("vantul"), 0)!.discardsLeft).toBe(s.discardsLeft + 2);
    expect(playFortune(holding("punga"), 0)!.money).toBe(s.money + 6);
    expect(playFortune(holding("podul"), 0)!.target).toBe(850);
    const fresh = playFortune(holding("rascrucea"), 0)!;
    expect(fresh.hand).toHaveLength(HAND_SIZE);
    expect(fresh.hand.some((c) => C(HAND).includes(c))).toBe(false);
    expect(fresh.discardsLeft).toBe(s.discardsLeft);
    expect(playFortune(holding("dascalul", { last: scoreHand(s, C("KH KS")) }), 0)!.levels.pair).toBe(2);
  });

  it("the Star and the Mountain help one hand only", () => {
    const star = playFortune(holding("steaua"), 0)!;
    expect(scoreHand(star, C("KH KS")).total).toBe(40 * 6);
    const mountain = playFortune(holding("muntele"), 0)!;
    expect(scoreHand(mountain, C("KH KS")).total).toBe(100);
    expect(playHand({ ...star, selected: C("KH KS") })!.boost).toEqual({ points: 0, luck: 0 });
  });

  it("is kept when it would do nothing", () => {
    expect(playFortune(holding("dascalul"), 0)).toBeNull();
    expect(playFortune(holding("vantul", { quirk: "noDiscards" }), 0)).toBeNull();
    expect(playFortune(holding("drumul", { phase: "lost" }), 0)).toBeNull();
    expect(playFortune(holding("drumul"), 1)).toBeNull();
  });

  it("the Bridge wins the table when the score is already enough", () => {
    expect(playFortune(holding("podul", { score: 900 }), 0)!.phase).toBe("cashout");
  });

  it("at most two are held", () => {
    const s = { ...withHand(HAND, "KH KS", { target: 10, money: 20 }) };
    const shop = collect(playHand(s)!)!;
    const i = shop.shop!.items.findIndex((it) => it.kind === "fortune");
    expect(buy(shop, i)!.fortunes).toHaveLength(1);
    expect(buy({ ...shop, fortunes: ["drumul", "vantul"] }, i)).toBeNull();
  });
});

describe("the end of the night", () => {
  it("winning the last table wins the night; you may play on", () => {
    const s = withHand("KH KS 2C 4D 6H 8S 9C JD", "KH KS", { table: FINAL_TABLE, target: 10 });
    const v = collect(playHand(s)!)!;
    expect(v.phase).toBe("victory");
    const more = continueEndless(v)!;
    expect(more.phase).toBe("shop");
    expect(more.endless).toBe(true);
    expect(nextTable(more)!.table).toBe(FINAL_TABLE + 1);
  });

  it("random runs played with the hint never break the state", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = makeRng(seed * 7);
      let s = newRun(seed);
      for (let step = 0; step < 400 && s.phase !== "lost" && s.phase !== "victory"; step++) {
        if (s.phase === "play") {
          if (s.discardsLeft > 0 && rng.int(4) === 0) {
            s = discard({ ...s, selected: s.hand.slice(0, 1 + rng.int(5)) })!;
          } else {
            s = playHand({ ...s, selected: bestPlay(s)! })!;
          }
        } else if (s.phase === "cashout") s = collect(s)!;
        else if (s.phase === "shop") {
          const i = s.shop!.items.findIndex((it) => !it.sold && it.price <= s.money);
          s = (i >= 0 && buy(s, i)) || nextTable(s)!;
        }
        expect(isValidGame(s)).toBe(true);
        expect(new Set([...s.hand, ...s.deck]).size).toBe(s.hand.length + s.deck.length);
      }
    }
  });
});

describe("saved games", () => {
  it("a run saved by 0.1.0 (no fortune cards) goes on", () => {
    const old: Record<string, unknown> = { ...newRun(1) };
    delete old.fortunes;
    delete old.boost;
    expect(isValidGame(old)).toBe(false);
    expect(isValidGame(migrateGame(old))).toBe(true);
  });

  it("rejects anything that does not fit", () => {
    const s = newRun(1);
    expect(isValidGame(JSON.parse(JSON.stringify(s)))).toBe(true);
    expect(isValidGame(null)).toBe(false);
    expect(isValidGame({ ...s, v: 2 })).toBe(false);
    expect(isValidGame({ ...s, hand: [99] })).toBe(false);
    expect(isValidGame({ ...s, talismans: [{ id: "nimic", value: 0 }] })).toBe(false);
    expect(isValidGame({ ...s, phase: "cashout", cashout: null })).toBe(false);
  });
});
