// Fortune cards ("cărți de ghicit"): one-use cards from the shop. Our own set and effects, themed on Romanian fortune
// telling. At most MAX_FORTUNES are held, never two of the same (so a table can never run out of cards to deal).
// What each one does is in `playFortune` (game.ts); names and texts are in i18n.ts.
export const FORTUNE_IDS = ["drumul", "vantul", "steaua", "muntele", "punga", "rascrucea", "podul", "dascalul"] as const;
export type FortuneId = (typeof FORTUNE_IDS)[number];
export const isFortuneId = (x: unknown): x is FortuneId => typeof x === "string" && (FORTUNE_IDS as readonly string[]).includes(x);

export const MAX_FORTUNES = 2;
export const FORTUNE_PRICE = 3;

export const FORTUNE_EMOJI: Record<FortuneId, string> = {
  drumul: "🛤️",
  vantul: "🌬️",
  steaua: "⭐",
  muntele: "⛰️",
  punga: "💰",
  rascrucea: "🔀",
  podul: "🌉",
  dascalul: "🎓",
};
