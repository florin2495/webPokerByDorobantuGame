// PokerByDorobantu rules. Pure functions (no React, no storage), unit-tested.
//
// A run is a night of 8 tables ("mese"). At every table you get 8 cards from a fresh shuffled deck and must reach the
// table's target score with a few hands. A hand is 1-5 of your cards; it scores (hand points + values of the cards that
// make it) × Noroc, plus whatever your talismans add. "Schimb" changes up to 5 cards. Tables 3, 6 and 8 have a
// "nărav", a rule that makes them harder. Between tables you spend your lei at the shop ("Taraba") on talismans and
// lessons. Reach the target of table 8 and the night is won; you can keep playing after that.
import { fullDeck, isCard, makeRng, rankOf, shuffle, suitOf } from "./deck";
import { cardValue, evaluate, handBase, HAND_TYPES, isHandType, PLAYS_PER_LEVEL, type HandType } from "./hands";
import {
  afterDiscard,
  afterHand,
  effectOf,
  handPenalty,
  isTalismanId,
  ownedOf,
  sellPrice,
  tableEndMoney,
  TALISMAN_IDS,
  TALISMANS,
  type Owned,
  type TalismanId,
} from "./talismans";

export const HAND_SIZE = 8;
export const MAX_PLAY = 5;
export const HANDS_PER_TABLE = 4;
export const DISCARDS_PER_TABLE = 3;
export const MAX_TALISMANS = 5;
export const START_MONEY = 4;
export const FINAL_TABLE = 8;
export const LESSON_PRICE = 3;
export const REROLL_START = 2;
export const SHOP_TALISMANS = 3;

// ---------------------------------------------------------------------------------------------------------------
// Table rules ("năravuri") and targets

export const QUIRKS = ["noAces", "noHearts", "lessHand", "noDiscards", "min3", "halfFirst"] as const;
export type Quirk = (typeof QUIRKS)[number];
const isQuirk = (x: unknown): x is Quirk => typeof x === "string" && (QUIRKS as readonly string[]).includes(x);

/** Who sits at a table with a rule, and the rule. The characters are made up for this game. */
export const QUIRK_INFO: Record<Quirk, { host: string; rule: string }> = {
  noAces: { host: "Nea Costel", rule: "Așii nu valorează nimic." },
  noHearts: { host: "Tanti Veta", rule: "Inimile roșii nu valorează nimic." },
  lessHand: { host: "Moș Gheorghe", rule: "Ai o mână mai puțin." },
  noDiscards: { host: "Fane Grăbitul", rule: "Nu ai voie să schimbi cărți." },
  min3: { host: "Coana Mița", rule: "Joci cel puțin 3 cărți odată." },
  halfFirst: { host: "Domnul Profesor", rule: "Prima mână se punctează pe jumătate." },
};

export const isQuirkTable = (table: number) => table % 3 === 0 || table === FINAL_TABLE;

/** Target score of a table: grows about 55% a table, tables with a rule ask 30% more. Rounded to tens. */
export function targetOf(table: number): number {
  const base = 110 * Math.pow(1.55, table - 1);
  return Math.round((isQuirkTable(table) ? base * 1.3 : base) / 10) * 10;
}

// ---------------------------------------------------------------------------------------------------------------
// State

export type Phase = "play" | "cashout" | "shop" | "lost" | "victory";

export type ShopItem =
  | { kind: "talisman"; id: TalismanId; price: number; sold: boolean }
  | { kind: "lesson"; hand: HandType; price: number; sold: boolean };

export interface ScoreLine {
  label: string;
  points?: number;
  luck?: number;
  times?: number;
}

export interface ScoreResult {
  type: HandType;
  level: number;
  played: number[];
  scoring: number[];
  points: number;
  luck: number;
  total: number;
  lines: ScoreLine[];
}

export interface Cashout {
  base: number;
  hands: number;
  interest: number;
  talismans: number;
  total: number;
}

export interface GameState {
  v: 1;
  seed: number;
  /** State of the seeded generator (deck shuffles, shop, Zarul vechi): a reload continues the same sequence. */
  rng: number;
  phase: Phase;
  table: number;
  target: number;
  quirk: Quirk | null;
  score: number;
  handsLeft: number;
  discardsLeft: number;
  handsPlayed: number;
  deck: number[];
  hand: number[];
  selected: number[];
  money: number;
  talismans: Owned[];
  levels: Record<HandType, number>;
  plays: Record<HandType, number>;
  /** Same hand type played again at the same table: +1 Noroc per repeat ("Seria"), at most +3. */
  streak: { type: HandType | null; count: number };
  last: ScoreResult | null;
  cashout: Cashout | null;
  shop: { items: ShopItem[]; rerollCost: number } | null;
  /** The night was won and the player chose to keep going. */
  endless: boolean;
  /** A hand or a change happened (counts the run as played in the statistics). */
  started: boolean;
  bestHand: number;
}

const perType = (v: number) => Object.fromEntries(HAND_TYPES.map((t) => [t, v])) as Record<HandType, number>;

function quirkFor(table: number, rng: ReturnType<typeof makeRng>): Quirk | null {
  return isQuirkTable(table) ? QUIRKS[rng.int(QUIRKS.length)] : null;
}

/** Sets up table `table`: fresh shuffled deck, 8 cards dealt, hands and changes counted (rule and talismans). */
function setUpTable(s: GameState, table: number): GameState {
  const rng = makeRng(s.rng);
  const quirk = quirkFor(table, rng);
  const deck = shuffle(fullDeck(), rng);
  const hand = deck.splice(0, HAND_SIZE);
  const hands = Math.max(1, HANDS_PER_TABLE - handPenalty(s.talismans) - (quirk === "lessHand" ? 1 : 0));
  return {
    ...s,
    rng: rng.state(),
    phase: "play",
    table,
    target: targetOf(table),
    quirk,
    score: 0,
    handsLeft: hands,
    discardsLeft: quirk === "noDiscards" ? 0 : DISCARDS_PER_TABLE,
    handsPlayed: 0,
    deck,
    hand,
    selected: [],
    streak: { type: null, count: 0 },
    last: null,
    cashout: null,
    shop: null,
  };
}

export function newRun(seed: number): GameState {
  const blank: GameState = {
    v: 1,
    seed,
    rng: seed >>> 0,
    phase: "play",
    table: 1,
    target: 0,
    quirk: null,
    score: 0,
    handsLeft: 0,
    discardsLeft: 0,
    handsPlayed: 0,
    deck: [],
    hand: [],
    selected: [],
    money: START_MONEY,
    talismans: [],
    levels: perType(1),
    plays: perType(0),
    streak: { type: null, count: 0 },
    last: null,
    cashout: null,
    shop: null,
    endless: false,
    started: false,
    bestHand: 0,
  };
  return setUpTable(blank, 1);
}

// ---------------------------------------------------------------------------------------------------------------
// Scoring

/** Card value under the table's rule. */
function valueAt(c: number, quirk: Quirk | null): number {
  if (quirk === "noAces" && rankOf(c) === 1) return 0;
  if (quirk === "noHearts" && suitOf(c) === "H") return 0;
  return cardValue(c);
}

const round1 = (x: number) => Math.round(x * 100) / 100;

/**
 * The score of playing `played` now. `diceHit` is the Zarul vechi roll (null in the preview: counted as a miss).
 * Never changes the state.
 */
export function scoreHand(s: GameState, played: readonly number[], diceHit: boolean | null = null): ScoreResult {
  const ev = evaluate(played);
  const level = s.levels[ev.type];
  const base = handBase(ev.type, level);
  // Cards a rule makes worth nothing do not count as scoring for the talismans either.
  const scoring = ev.scoring.filter((c) => valueAt(c, s.quirk) > 0);
  const cardsSum = ev.scoring.reduce((a, c) => a + valueAt(c, s.quirk), 0);
  const lines: ScoreLine[] = [{ label: level > 1 ? `Nivel ${level}` : "Mâna", points: base.points, luck: base.luck }];
  if (cardsSum > 0) lines.push({ label: "Cărțile", points: cardsSum });

  const sameAsBefore = s.streak.type === ev.type ? Math.min(3, s.streak.count) : 0;
  if (sameAsBefore > 0) lines.push({ label: "Seria", luck: sameAsBefore });

  const ctx = {
    type: ev.type,
    played: [...played],
    scoring,
    isLastHand: s.handsLeft === 1,
    money: s.money,
    talismanCount: s.talismans.length,
    diceHit,
  };
  const effects = s.talismans.map((t) => ({ t, e: effectOf(t, ctx) }));
  let points = base.points + cardsSum;
  let luck = base.luck + sameAsBefore;
  for (const { t, e } of effects) {
    if (e.points) {
      points += e.points;
      lines.push({ label: TALISMANS[t.id].name, points: e.points });
    }
  }
  for (const { t, e } of effects) {
    if (e.luck) {
      luck += e.luck;
      lines.push({ label: TALISMANS[t.id].name, luck: e.luck });
    }
  }
  for (const { t, e } of effects) {
    if (e.times) {
      luck *= e.times;
      lines.push({ label: TALISMANS[t.id].name, times: e.times });
    }
  }
  luck = round1(luck);
  let total = Math.round(points * luck);
  if (s.quirk === "halfFirst" && s.handsPlayed === 0) {
    total = Math.floor(total / 2);
    lines.push({ label: "Prima mână: jumătate", times: 0.5 });
  }
  return { type: ev.type, level, played: [...played], scoring: ev.scoring, points, luck, total, lines };
}

// ---------------------------------------------------------------------------------------------------------------
// Moves. Each returns the new state, or null when the move is not allowed.

export function toggleSelect(s: GameState, card: number): GameState | null {
  if (s.phase !== "play" || !s.hand.includes(card)) return null;
  if (s.selected.includes(card)) return { ...s, selected: s.selected.filter((c) => c !== card) };
  if (s.selected.length >= MAX_PLAY) return null;
  return { ...s, selected: [...s.selected, card] };
}

export function clearSelection(s: GameState): GameState | null {
  return s.selected.length ? { ...s, selected: [] } : null;
}

export const minPlay = (s: GameState) => (s.quirk === "min3" ? 3 : 1);

export function canPlay(s: GameState): boolean {
  return s.phase === "play" && s.handsLeft > 0 && s.selected.length >= minPlay(s) && s.selected.length <= MAX_PLAY;
}

export function canDiscard(s: GameState): boolean {
  return s.phase === "play" && s.discardsLeft > 0 && s.selected.length > 0;
}

/** Remove the selected cards from the hand and draw back up to 8. */
function refill(s: GameState): Pick<GameState, "hand" | "deck" | "selected"> {
  const kept = s.hand.filter((c) => !s.selected.includes(c));
  const need = Math.max(0, HAND_SIZE - kept.length);
  return { hand: [...kept, ...s.deck.slice(0, need)], deck: s.deck.slice(need), selected: [] };
}

export function playHand(s: GameState): GameState | null {
  if (!canPlay(s)) return null;
  const rng = makeRng(s.rng);
  const hasDice = s.talismans.some((t) => t.id === "zar");
  const diceHit = hasDice ? rng.int(3) === 0 : null;
  const played = s.hand.filter((c) => s.selected.includes(c));
  const result = scoreHand(s, played, diceHit);

  const plays = { ...s.plays, [result.type]: s.plays[result.type] + 1 };
  const levelUp = plays[result.type] % PLAYS_PER_LEVEL === 0;
  const levels = levelUp ? { ...s.levels, [result.type]: s.levels[result.type] + 1 } : s.levels;
  const streak = s.streak.type === result.type ? { type: result.type, count: s.streak.count + 1 } : { type: result.type, count: 1 };

  const next: GameState = {
    ...s,
    ...refill(s),
    rng: rng.state(),
    score: s.score + result.total,
    handsLeft: s.handsLeft - 1,
    handsPlayed: s.handsPlayed + 1,
    talismans: afterHand(s.talismans),
    plays,
    levels,
    streak,
    last: result,
    started: true,
    bestHand: Math.max(s.bestHand, result.total),
  };
  if (next.score >= next.target) return toCashout(next, s.discardsLeft);
  if (next.handsLeft === 0) return { ...next, phase: "lost" };
  return next;
}

export function discard(s: GameState): GameState | null {
  if (!canDiscard(s)) return null;
  return {
    ...s,
    ...refill(s),
    discardsLeft: s.discardsLeft - 1,
    talismans: afterDiscard(s.talismans, s.selected.length),
    started: true,
  };
}

/** Lei for a won table: 3 (+2 at a table with a rule), +1 per hand left, +1 per 5 lei you had (at most +5), talismans. */
function toCashout(s: GameState, discardsLeft: number): GameState {
  const base = 3 + (s.quirk ? 2 : 0);
  const hands = s.handsLeft;
  const interest = Math.min(5, Math.floor(s.money / 5));
  const talismans = s.talismans.reduce((a, t) => a + tableEndMoney(t, discardsLeft), 0);
  const total = base + hands + interest + talismans;
  return { ...s, phase: "cashout", selected: [], cashout: { base, hands, interest, talismans, total } };
}

function pickWeighted(ids: TalismanId[], rng: ReturnType<typeof makeRng>): TalismanId {
  const sum = ids.reduce((a, id) => a + TALISMANS[id].weight, 0);
  let x = rng.next() * sum;
  for (const id of ids) {
    x -= TALISMANS[id].weight;
    if (x < 0) return id;
  }
  return ids[ids.length - 1];
}

/** Three talismans you don't have (weighted by rarity) and one lesson. */
function stockShop(s: GameState, rng: ReturnType<typeof makeRng>): ShopItem[] {
  const owned = new Set(s.talismans.map((t) => t.id));
  let pool = TALISMAN_IDS.filter((id) => !owned.has(id));
  const items: ShopItem[] = [];
  for (let i = 0; i < SHOP_TALISMANS && pool.length > 0; i++) {
    const id = pickWeighted(pool, rng);
    pool = pool.filter((x) => x !== id);
    items.push({ kind: "talisman", id, price: TALISMANS[id].price, sold: false });
  }
  items.push({ kind: "lesson", hand: HAND_TYPES[1 + rng.int(HAND_TYPES.length - 2)], price: LESSON_PRICE, sold: false });
  return items;
}

/** Take the lei and go to the shop (or to the "night won" screen after the last table). */
export function collect(s: GameState): GameState | null {
  if (s.phase !== "cashout" || !s.cashout) return null;
  const paid = { ...s, money: s.money + s.cashout.total, cashout: null };
  if (s.table === FINAL_TABLE && !s.endless) return { ...paid, phase: "victory" };
  return openShop(paid);
}

function openShop(s: GameState): GameState {
  const rng = makeRng(s.rng);
  const items = stockShop(s, rng);
  return { ...s, rng: rng.state(), phase: "shop", shop: { items, rerollCost: REROLL_START } };
}

/** After the night is won: keep going, tables get harder. */
export function continueEndless(s: GameState): GameState | null {
  if (s.phase !== "victory") return null;
  return openShop({ ...s, endless: true });
}

export function buy(s: GameState, index: number): GameState | null {
  const item = s.phase === "shop" ? s.shop?.items[index] : undefined;
  if (!item || item.sold || item.price > s.money || !s.shop) return null;
  if (item.kind === "talisman" && s.talismans.length >= MAX_TALISMANS) return null;
  const items = s.shop.items.map((it, i) => (i === index ? { ...it, sold: true } : it));
  const base = { ...s, money: s.money - item.price, shop: { ...s.shop, items } };
  if (item.kind === "talisman") return { ...base, talismans: [...s.talismans, ownedOf(item.id)] };
  return { ...base, levels: { ...s.levels, [item.hand]: s.levels[item.hand] + 1 } };
}

export function sell(s: GameState, index: number): GameState | null {
  if (s.phase !== "shop" && s.phase !== "play") return null;
  const t = s.talismans[index];
  if (!t) return null;
  return { ...s, money: s.money + sellPrice(t.id), talismans: s.talismans.filter((_, i) => i !== index) };
}

export function reroll(s: GameState): GameState | null {
  if (s.phase !== "shop" || !s.shop || s.money < s.shop.rerollCost) return null;
  const rng = makeRng(s.rng);
  const paid = { ...s, money: s.money - s.shop.rerollCost };
  const talismans = stockShop(paid, rng).filter((it) => it.kind === "talisman");
  // The lesson stays: only the talismans are changed.
  const lesson = s.shop.items.filter((it) => it.kind === "lesson");
  return { ...paid, rng: rng.state(), shop: { items: [...talismans, ...lesson], rerollCost: s.shop.rerollCost + 1 } };
}

export function nextTable(s: GameState): GameState | null {
  if (s.phase !== "shop") return null;
  return setUpTable(s, s.table + 1);
}

/** The best hand you could play now out of the 8 cards (for the hint). Ties: fewer cards. */
export function bestPlay(s: GameState): number[] | null {
  if (s.phase !== "play" || s.hand.length === 0) return null;
  const n = s.hand.length;
  let best: { cards: number[]; total: number } | null = null;
  for (let mask = 1; mask < 1 << n; mask++) {
    const cards = s.hand.filter((_, i) => mask & (1 << i));
    if (cards.length > MAX_PLAY || cards.length < minPlay(s)) continue;
    const total = scoreHand(s, cards).total;
    if (!best || total > best.total || (total === best.total && cards.length < best.cards.length)) best = { cards, total };
  }
  return best?.cards ?? null;
}

// ---------------------------------------------------------------------------------------------------------------
// Saved games: anything that does not fit is thrown away (a new run starts).

const isInt = (x: unknown, min = 0) => Number.isInteger(x) && (x as number) >= min;
const isCards = (x: unknown) => Array.isArray(x) && x.every(isCard);
const isPerType = (x: unknown) => !!x && typeof x === "object" && HAND_TYPES.every((t) => isInt((x as Record<string, unknown>)[t]));

export function isValidGame(x: unknown): x is GameState {
  if (!x || typeof x !== "object") return false;
  const g = x as Record<string, unknown>;
  const phases: Phase[] = ["play", "cashout", "shop", "lost", "victory"];
  if (g.v !== 1 || !phases.includes(g.phase as Phase)) return false;
  if (!isInt(g.seed) || !isInt(g.rng) || !isInt(g.table, 1) || !isInt(g.target) || !isInt(g.score)) return false;
  if (!isInt(g.handsLeft) || !isInt(g.discardsLeft) || !isInt(g.handsPlayed) || !isInt(g.money) || !isInt(g.bestHand)) return false;
  if (g.quirk !== null && !isQuirk(g.quirk)) return false;
  if (!isCards(g.deck) || !isCards(g.hand) || !isCards(g.selected)) return false;
  if (!Array.isArray(g.talismans) || !g.talismans.every((t) => !!t && isTalismanId(t.id) && isInt(t.value))) return false;
  if (!isPerType(g.levels) || !isPerType(g.plays)) return false;
  const st = g.streak as Record<string, unknown> | null;
  if (!st || (st.type !== null && !isHandType(st.type)) || !isInt(st.count)) return false;
  if (typeof g.endless !== "boolean" || typeof g.started !== "boolean") return false;
  if ((g.phase === "cashout") !== !!g.cashout) return false;
  if (g.phase === "shop" && !g.shop) return false;
  return true;
}
