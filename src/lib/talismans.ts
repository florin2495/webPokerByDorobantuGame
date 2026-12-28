// Talismans: the items bought at the shop ("Taraba"). Our own set, each with a Romanian object as its theme.
// Every effect is one of: + points, + luck ("Noroc"), × luck, or lei at the end of a table. Inside one hand all the
// "+ points" come first, then "+ luck", then "× luck", so the order the talismans were bought in never matters.
import { isRed, rankOf, suitOf } from "./deck";
import { isFlushKind, isStraightKind, handOrder, type HandType } from "./hands";

export const TALISMAN_IDS = [
  "potcoava",
  "martisor",
  "ghiocel",
  "dochia",
  "pusculita",
  "busuioc",
  "toaca",
  "plosca",
  "cojoc",
  "sarmaua",
  "zar",
  "carbune",
  "cocos",
  "opinca",
  "ie",
  "felinar",
  "cireasa",
  "palarie",
] as const;
export type TalismanId = (typeof TALISMAN_IDS)[number];
export const isTalismanId = (x: unknown): x is TalismanId => typeof x === "string" && (TALISMAN_IDS as readonly string[]).includes(x);

export interface TalismanDef {
  name: string;
  emoji: string;
  desc: string;
  price: number;
  /** Chance weight in the shop (rarer = smaller). */
  weight: number;
  /** Starting value of the talisman's counter (only the ones that change as you play). */
  start?: number;
}

export const TALISMANS: Record<TalismanId, TalismanDef> = {
  potcoava: { name: "Potcoava", emoji: "🐎", desc: "+3 Noroc la fiecare mână.", price: 4, weight: 10 },
  martisor: { name: "Mărțișorul", emoji: "🎀", desc: "+1,5 Noroc pentru fiecare inimă roșie care punctează.", price: 5, weight: 8 },
  ghiocel: { name: "Ghiocelul", emoji: "🌼", desc: "+40 puncte dacă joci cel mult 3 cărți.", price: 4, weight: 10 },
  dochia: { name: "Baba Dochia", emoji: "🧶", desc: "×2 Noroc la ultima mână a mesei.", price: 6, weight: 5 },
  pusculita: { name: "Pușculița", emoji: "🐷", desc: "+2 lei la final de masă pentru fiecare schimb nefolosit.", price: 4, weight: 8 },
  busuioc: { name: "Busuiocul", emoji: "🌿", desc: "Pereche sau Două perechi: +30 puncte și +2 Noroc.", price: 5, weight: 9 },
  toaca: { name: "Toaca", emoji: "🔔", desc: "+2 Noroc pentru fiecare figură (J, Q, K) care punctează.", price: 6, weight: 6 },
  plosca: { name: "Ploscuța", emoji: "🍶", desc: "+12 puncte pentru fiecare carte de la 2 la 6 care punctează.", price: 4, weight: 9 },
  cojoc: { name: "Cojocul", emoji: "🧥", desc: "×1,5 Noroc dacă toate cărțile jucate au aceeași culoare (roșu sau negru).", price: 6, weight: 6 },
  sarmaua: { name: "Sarmaua", emoji: "🥬", desc: "+{v} puncte. Scade cu 10 după fiecare mână jucată, apoi se termină.", price: 4, weight: 8, start: 80 },
  zar: { name: "Zarul vechi", emoji: "🎲", desc: "La fiecare mână, o șansă din 3 la ×2 Noroc.", price: 6, weight: 6 },
  carbune: { name: "Cărbunele", emoji: "🪨", desc: "+{v} puncte. Crește cu 3 pentru fiecare carte schimbată.", price: 5, weight: 7, start: 0 },
  cocos: { name: "Cocoșul", emoji: "🐓", desc: "+4 Noroc dacă printre cărțile jucate e un As.", price: 5, weight: 8 },
  opinca: { name: "Opinca", emoji: "🥿", desc: "Chintă sau Culoare (și cele mai bune ca ele): +50 puncte.", price: 5, weight: 8 },
  ie: { name: "Ia cu altiță", emoji: "👚", desc: "×2 Noroc pentru Full sau mai bine.", price: 7, weight: 4 },
  felinar: { name: "Felinarul", emoji: "🏮", desc: "+1 Noroc pentru fiecare 4 lei pe care îi ai (cel mult +6).", price: 5, weight: 7 },
  cireasa: { name: "Cireașa amară", emoji: "🍒", desc: "+6 Noroc, dar ai o mână mai puțin la fiecare masă.", price: 5, weight: 6 },
  palarie: { name: "Pălăria lui Dorobanțu", emoji: "🎩", desc: "×(1 + 0,2 pentru fiecare alt talisman) Noroc.", price: 8, weight: 3 },
};

export interface Owned {
  id: TalismanId;
  /** Counter for the talismans that change (Sarmaua, Cărbunele); 0 for the others. */
  value: number;
}

export const ownedOf = (id: TalismanId): Owned => ({ id, value: TALISMANS[id].start ?? 0 });

/** Description with the current counter filled in. */
export function talismanText(t: Owned): string {
  return TALISMANS[t.id].desc.replace("{v}", String(t.value));
}

export const sellPrice = (id: TalismanId) => Math.max(1, Math.floor(TALISMANS[id].price / 2));

/** Everything a talisman may look at when a hand is scored. */
export interface HandContext {
  type: HandType;
  played: number[];
  /** Scoring cards that still count (a table rule can make some worth nothing). */
  scoring: number[];
  isLastHand: boolean;
  money: number;
  talismanCount: number;
  /** Rolled for Zarul vechi: true = ×2 this hand. null = not rolled yet (preview). */
  diceHit: boolean | null;
}

export interface Effect {
  points?: number;
  luck?: number;
  times?: number;
}

const isFace = (c: number) => rankOf(c) >= 11;
const lowCard = (c: number) => rankOf(c) >= 2 && rankOf(c) <= 6;

/** The effect of one talisman on one hand (empty when it does nothing). */
export function effectOf(t: Owned, h: HandContext): Effect {
  switch (t.id) {
    case "potcoava":
      return { luck: 3 };
    case "martisor": {
      const n = h.scoring.filter((c) => suitOf(c) === "H").length;
      return n ? { luck: 1.5 * n } : {};
    }
    case "ghiocel":
      return h.played.length <= 3 ? { points: 40 } : {};
    case "dochia":
      return h.isLastHand ? { times: 2 } : {};
    case "busuioc":
      return h.type === "pair" || h.type === "twoPair" ? { points: 30, luck: 2 } : {};
    case "toaca": {
      const n = h.scoring.filter(isFace).length;
      return n ? { luck: 2 * n } : {};
    }
    case "plosca": {
      const n = h.scoring.filter(lowCard).length;
      return n ? { points: 12 * n } : {};
    }
    case "cojoc": {
      const red = h.played.filter(isRed).length;
      return red === 0 || red === h.played.length ? { times: 1.5 } : {};
    }
    case "sarmaua":
      return t.value > 0 ? { points: t.value } : {};
    case "zar":
      return h.diceHit ? { times: 2 } : {};
    case "carbune":
      return t.value > 0 ? { points: t.value } : {};
    case "cocos":
      return h.played.some((c) => rankOf(c) === 1) ? { luck: 4 } : {};
    case "opinca":
      return isStraightKind(h.type) || isFlushKind(h.type) ? { points: 50 } : {};
    case "ie":
      return handOrder(h.type) >= handOrder("full") ? { times: 2 } : {};
    case "felinar": {
      const n = Math.min(6, Math.floor(h.money / 4));
      return n ? { luck: n } : {};
    }
    case "cireasa":
      return { luck: 6 };
    case "palarie": {
      const others = h.talismanCount - 1;
      return others > 0 ? { times: 1 + 0.2 * others } : {};
    }
    case "pusculita":
      return {};
  }
}

/** Lei a talisman gives at the end of a table. */
export function tableEndMoney(t: Owned, discardsLeft: number): number {
  return t.id === "pusculita" ? 2 * discardsLeft : 0;
}

/** Talisman counters after a hand was played (Sarmaua gets eaten; it is gone at 0). */
export function afterHand(list: Owned[]): Owned[] {
  return list.flatMap((t) => (t.id === "sarmaua" ? (t.value - 10 > 0 ? [{ ...t, value: t.value - 10 }] : []) : [t]));
}

/** Talisman counters after `n` cards were changed (Cărbunele grows). */
export function afterDiscard(list: Owned[], n: number): Owned[] {
  return list.map((t) => (t.id === "carbune" ? { ...t, value: t.value + 3 * n } : t));
}

/** Hands per table lost to talismans (Cireașa amară). */
export const handPenalty = (list: Owned[]) => list.filter((t) => t.id === "cireasa").length;
