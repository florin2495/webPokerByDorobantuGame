// Every text the player sees, in English (default) and Romanian. Pure data, no React: components read it with `useT()`.
// `ro` has the type of `en`, so a missing translation is a type error. **x** in a text is shown bold (`Rich` in ui.tsx).
import type { Suit } from "./deck";
import type { FortuneId } from "./fortunes";
import type { LineKey, Quirk } from "./game";
import type { HandType } from "./hands";
import type { TalismanId } from "./talismans";

export const LANGS = ["en", "ro"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "en";
export const isLang = (x: unknown): x is Lang => x === "en" || x === "ro";

interface Item {
  name: string;
  /** {v} = the current counter. */
  desc: string;
}

const lei = (n: number) => (n === 1 ? "1 leu" : `${n} lei`);

const en = {
  /** At most two decimals, with the language's decimal mark. */
  num: (x: number) => String(Math.round(x * 100) / 100),
  lei,
  suits: { S: "of spades", H: "of hearts", C: "of clubs", D: "of diamonds" } as Record<Suit, string>,
  hands: {
    high: "High card",
    pair: "Pair",
    twoPair: "Two pair",
    three: "Three of a kind",
    straight: "Straight",
    flush: "Flush",
    full: "Full house",
    four: "Four of a kind",
    straightFlush: "Straight flush",
    royal: "Royal flush",
  } as Record<HandType, string>,
  quirks: {
    noAces: { host: "Nea Costel", rule: "Aces are worth nothing." },
    noHearts: { host: "Tanti Veta", rule: "Hearts are worth nothing." },
    lessHand: { host: "Moș Gheorghe", rule: "You have one hand less." },
    noDiscards: { host: "Fane Grăbitul", rule: "You may not swap cards." },
    min3: { host: "Coana Mița", rule: "Play at least 3 cards at a time." },
    halfFirst: { host: "Domnul Profesor", rule: "The first hand scores half." },
  } as Record<Quirk, { host: string; rule: string }>,
  talismans: {
    potcoava: { name: "Horseshoe", desc: "+3 Luck on every hand." },
    martisor: { name: "Mărțișor", desc: "+1.5 Luck for every heart that scores." },
    ghiocel: { name: "Snowdrop", desc: "+40 points if you play at most 3 cards." },
    dochia: { name: "Baba Dochia", desc: "×2 Luck on the last hand of the table." },
    pusculita: { name: "Piggy bank", desc: "+2 lei at the end of a table for every unused swap." },
    busuioc: { name: "Basil", desc: "Pair or Two pair: +30 points and +2 Luck." },
    toaca: { name: "Toaca", desc: "+2 Luck for every face card (J, Q, K) that scores." },
    plosca: { name: "Little flask", desc: "+12 points for every card from 2 to 6 that scores." },
    cojoc: { name: "Sheepskin coat", desc: "×1.5 Luck if all played cards are the same colour (red or black)." },
    sarmaua: { name: "Sarma", desc: "+{v} points. Drops by 10 after every hand played, then it is gone." },
    zar: { name: "Old die", desc: "On every hand, a 1 in 3 chance of ×2 Luck." },
    carbune: { name: "Lump of coal", desc: "+{v} points. Grows by 3 for every card swapped." },
    cocos: { name: "Rooster", desc: "+4 Luck if there is an Ace among the played cards." },
    opinca: { name: "Opinca", desc: "Straight or Flush (and the better hands of that kind): +50 points." },
    ie: { name: "Embroidered blouse", desc: "×2 Luck for a Full house or better." },
    felinar: { name: "Lantern", desc: "+1 Luck for every 4 lei you have (at most +6)." },
    cireasa: { name: "Sour cherry", desc: "+6 Luck, but you have one hand less at every table." },
    palarie: { name: "Dorobanțu's hat", desc: "×(1 + 0.2 for every other talisman) Luck." },
  } as Record<TalismanId, Item>,
  fortunes: {
    drumul: { name: "The Road", desc: "+1 hand at this table." },
    vantul: { name: "The Wind", desc: "+2 swaps at this table (not where swapping is forbidden)." },
    steaua: { name: "The Lucky Star", desc: "+5 Luck on the next hand you play at this table." },
    muntele: { name: "The Mountain", desc: "+60 points on the next hand you play at this table." },
    punga: { name: "The Purse", desc: "+2 lei for every face card (J, Q, K) you are holding." },
    rascrucea: { name: "The Crossroads", desc: "Throws away all your cards and deals new ones, without using a swap." },
    podul: { name: "The Bridge", desc: "The target of this table drops by 15%." },
    dascalul: { name: "The Teacher", desc: "The last hand you played at this table goes up a level." },
  } as Record<FortuneId, Item>,
  lines: { hand: "Hand", cards: "Cards", streak: "Streak", boost: "Fortune", halfFirst: "First hand: half" } as Record<
    Exclude<LineKey, TalismanId>,
    string
  >,
  level: (n: number) => `Level ${n}`,
  levelShort: (n: number) => `lv. ${n}`,
  luckShort: "L",

  close: "Close",
  cancel: "Cancel",
  newRun: "New night",
  install: "📲 Install on your phone",
  newVersion: (v: string | null) => `🔄 New version${v ? ` (v${v})` : ""} – Reload`,

  wonTable: (n: number) => `Table ${n} is yours!`,
  scoredOf: (score: number, target: number) => `You scored **${score}** out of ${target}.`,
  cashBase: "Table winnings",
  cashHands: (n: number) => `Unused hands (${n})`,
  cashInterest: "Interest (1 leu per 5 lei)",
  talismansTitle: "Talismans",
  total: "Total",
  takeMoney: "Take the money",
  takeMoneyShop: "Take the money and go to the shop",
  lostTitle: "The night is over",
  lostText: (n: number, score: number, target: number) => `At table ${n} you scored ${score} out of ${target}.`,
  lostBest: (n: number) => `Your best hand tonight: ${n} points.`,
  victoryTitle: "You won the night! 🎉",
  victoryText: (n: number) => `You beat all ${n} tables. Dorobanțu takes his hat off to you.`,
  victoryBest: (hand: number, money: number) => `Best hand: ${hand} points. You have ${lei(money)}.`,
  playOn: "Keep playing",
  confirmNewTitle: "Start a new night?",
  confirmNewText: (n: number, money: number) => `The current night (table ${n}, ${lei(money)}, your talismans) will be lost.`,

  table: "Table",
  menu: "Menu",
  score: "Score",
  target: "Target",
  hostTable: (host: string) => `${host}'s table:`,
  yourTalismans: "Your talismans",
  yourFortunes: "Your fortune cards",
  sellFor: (n: number) => `Sell for ${lei(n)}`,
  useCard: "Use the card",
  cannotUse: "It can't be used right now.",
  usedOnce: "Works once, then it is gone.",
  boostReady: "Next hand:",
  playedHand: "Hand played",
  chosen: (n: number) => `${n} ${n === 1 ? "card" : "cards"} chosen`,
  atLeast: (n: number) => `At this table you play at least ${n} cards.`,
  handsLeft: "Hands",
  swapsLeft: "Swaps",
  deckLeft: "Deck",
  sortLabel: "Sort the cards",
  byRank: "By rank",
  bySuit: "By suit",
  hint: "Hint",
  swap: "Swap",
  play: "Play",

  shop: "Shop",
  shopHelp: (talismans: number, fortunes: number) =>
    `Tap a talisman above to sell it. You have room for ${talismans} talismans and ${fortunes} fortune cards.`,
  bought: "Bought",
  noRoom: "No room",
  noMoney: "Too expensive",
  lesson: (hand: string) => `Lesson: ${hand}`,
  lessonText: (hand: string, level: number, points: number, luck: string) =>
    `Raises ${hand} to level ${level}: +${points} points and +${luck} Luck.`,
  kindTalisman: "Talisman",
  kindFortune: "Fortune card, used once",
  reroll: (n: number) => `🔄 Other talismans (${lei(n)})`,
  nextTarget: (n: number, target: number) => `Table ${n}: target **${target}**`,
  nextQuirk: (n: number) => `Table ${n} has a house rule: you find out when you sit down. It pays 2 lei more.`,
  goTo: (n: number) => `To table ${n} →`,

  handRanks: "Poker hands",
  handRanksHelp: "From best to weakest. The faded cards don't count for the hand. On the right: points × Luck at your level.",

  language: "Language / Limbă",
  zoom: "Zoom in",
  zoomOff: "Off",
  zoomHelp: "Bigger numbers and suits on the cards. Remembered on this phone.",
  levelsTitle: "Your hands tonight",
  colHand: "Hand",
  colLevel: "Lv.",
  colValue: "Points × Luck",
  colPlayed: "Played",
  stats: "Statistics",
  statRuns: "Nights started",
  statWon: "Nights won",
  statTable: "Furthest",
  statTableValue: (n: number) => `table ${n}`,
  statHand: "Best hand",
  resetStats: "Clear the statistics",
  resetTitle: "Clear the statistics?",
  resetText: "Nights, records and the best hand go back to zero. They can't be brought back.",
  resetYes: "Clear",
  app: "App on your phone",
  appInstalled: "The game runs as an installed app ✓. It works offline too.",
  appInstall: "📲 Install PokerByDorobantu on your phone",
  appHelp:
    "In Chrome: tap the **⋮** menu (top right), then **Install app** or **Add to Home screen**. On iPhone (Safari): the **Share** button, then **Add to Home Screen**.",
  rulesTitle: "How to play",
  rules: (r: RuleNumbers) => [
    `A night has ${r.tables} tables. At every table you get 8 cards from a shuffled deck and must reach the target score in at most ${r.hands} hands.`,
    `Choose 1-${r.maxPlay} cards and tap **Play**. The best poker hand in them is recognised (tap **i** at the top to see them all). Score = (hand points + value of the cards that make the hand) × **Luck**. Cards are worth their number, face cards 10, the Ace 11.`,
    `**Swap** throws away the chosen cards and deals you others (${r.swaps} swaps per table). **Hint** picks the best hand you have.`,
    `**Practice:** every ${r.perLevel} hands of the same kind, that hand goes up a level. **Streak:** the same hand again at the same table gives +1 Luck (at most +3).`,
    `Tables 3, 6 and 8 have a **house rule** that gets in your way, but they pay better. After every table you get lei (plus 1 leu for every unused hand, and interest) and visit the **shop**.`,
    `**Talismans** (at most ${r.talismans}) play the part of the jokers: they stay with you and help on every hand. They add points first, then Luck, then multiply the Luck, so their order doesn't matter.`,
    `**Fortune cards** (at most ${r.fortunes}) play the part of the tarot cards: tap one to use it, once. **Lessons** raise a hand by one level.`,
    `The game saves itself.`,
  ],
  allGames: "← All games",
  version: "Version",

  feedback: "Feedback",
  feedbackSent: "Thank you! Your message has arrived.",
  feedbackLabel: "Message",
  feedbackPlaceholder: "What problem did you find, or what could we improve?",
  feedbackSend: "Send",
  feedbackSending: "Sending…",
  feedbackFailed: "The message could not be sent. Please try again.",
  feedbackOffline: "No connection. Your message is still here, try again when you are online.",
  feedbackLength: "The message must have 1-1000 characters.",
  feedbackNotSetUp: "Feedback is not set up on the server yet (error 503).",
};

export interface RuleNumbers {
  tables: number;
  hands: number;
  maxPlay: number;
  swaps: number;
  perLevel: number;
  talismans: number;
  fortunes: number;
}

export type Strings = typeof en;

const ro: Strings = {
  num: (x) => String(Math.round(x * 100) / 100).replace(".", ","),
  lei,
  suits: { S: "pică", H: "inimă roșie", C: "treflă", D: "romb" },
  hands: {
    high: "Carte mare",
    pair: "Pereche",
    twoPair: "Două perechi",
    three: "Trei de un fel",
    straight: "Chintă",
    flush: "Culoare",
    full: "Full",
    four: "Careu",
    straightFlush: "Chintă de culoare",
    royal: "Chintă roială",
  },
  quirks: {
    noAces: { host: "Nea Costel", rule: "Așii nu valorează nimic." },
    noHearts: { host: "Tanti Veta", rule: "Inimile roșii nu valorează nimic." },
    lessHand: { host: "Moș Gheorghe", rule: "Ai o mână mai puțin." },
    noDiscards: { host: "Fane Grăbitul", rule: "Nu ai voie să schimbi cărți." },
    min3: { host: "Coana Mița", rule: "Joci cel puțin 3 cărți odată." },
    halfFirst: { host: "Domnul Profesor", rule: "Prima mână se punctează pe jumătate." },
  },
  talismans: {
    potcoava: { name: "Potcoava", desc: "+3 Noroc la fiecare mână." },
    martisor: { name: "Mărțișorul", desc: "+1,5 Noroc pentru fiecare inimă roșie care punctează." },
    ghiocel: { name: "Ghiocelul", desc: "+40 puncte dacă joci cel mult 3 cărți." },
    dochia: { name: "Baba Dochia", desc: "×2 Noroc la ultima mână a mesei." },
    pusculita: { name: "Pușculița", desc: "+2 lei la final de masă pentru fiecare schimb nefolosit." },
    busuioc: { name: "Busuiocul", desc: "Pereche sau Două perechi: +30 puncte și +2 Noroc." },
    toaca: { name: "Toaca", desc: "+2 Noroc pentru fiecare figură (J, Q, K) care punctează." },
    plosca: { name: "Ploscuța", desc: "+12 puncte pentru fiecare carte de la 2 la 6 care punctează." },
    cojoc: { name: "Cojocul", desc: "×1,5 Noroc dacă toate cărțile jucate au aceeași culoare (roșu sau negru)." },
    sarmaua: { name: "Sarmaua", desc: "+{v} puncte. Scade cu 10 după fiecare mână jucată, apoi se termină." },
    zar: { name: "Zarul vechi", desc: "La fiecare mână, o șansă din 3 la ×2 Noroc." },
    carbune: { name: "Cărbunele", desc: "+{v} puncte. Crește cu 3 pentru fiecare carte schimbată." },
    cocos: { name: "Cocoșul", desc: "+4 Noroc dacă printre cărțile jucate e un As." },
    opinca: { name: "Opinca", desc: "Chintă sau Culoare (și cele mai bune ca ele): +50 puncte." },
    ie: { name: "Ia cu altiță", desc: "×2 Noroc pentru Full sau mai bine." },
    felinar: { name: "Felinarul", desc: "+1 Noroc pentru fiecare 4 lei pe care îi ai (cel mult +6)." },
    cireasa: { name: "Cireașa amară", desc: "+6 Noroc, dar ai o mână mai puțin la fiecare masă." },
    palarie: { name: "Pălăria lui Dorobanțu", desc: "×(1 + 0,2 pentru fiecare alt talisman) Noroc." },
  },
  fortunes: {
    drumul: { name: "Drumul", desc: "+1 mână la masa asta." },
    vantul: { name: "Vântul", desc: "+2 schimburi la masa asta (nu și unde schimbul e interzis)." },
    steaua: { name: "Steaua norocoasă", desc: "+5 Noroc la următoarea mână jucată la masa asta." },
    muntele: { name: "Muntele", desc: "+60 puncte la următoarea mână jucată la masa asta." },
    punga: { name: "Punga", desc: "+2 lei pentru fiecare figură (J, Q, K) pe care o ții în mână." },
    rascrucea: { name: "Răscrucea", desc: "Aruncă toate cărțile tale și îți dă altele, fără să consume un schimb." },
    podul: { name: "Podul", desc: "Ținta mesei scade cu 15%." },
    dascalul: { name: "Dascălul", desc: "Ultima mână jucată la masa asta urcă un nivel." },
  },
  lines: { hand: "Mâna", cards: "Cărțile", streak: "Seria", boost: "Ghicit", halfFirst: "Prima mână: jumătate" },
  level: (n) => `Nivel ${n}`,
  levelShort: (n) => `niv. ${n}`,
  luckShort: "N",

  close: "Închide",
  cancel: "Renunță",
  newRun: "Seară nouă",
  install: "📲 Instalează pe telefon",
  newVersion: (v) => `🔄 Versiune nouă${v ? ` (v${v})` : ""} – Reîncarcă`,

  wonTable: (n) => `Masa ${n} e a ta!`,
  scoredOf: (score, target) => `Ai făcut **${score}** din ${target}.`,
  cashBase: "Câștig pe masă",
  cashHands: (n) => `Mâini nefolosite (${n})`,
  cashInterest: "Dobândă (1 leu la 5 lei)",
  talismansTitle: "Talismane",
  total: "Total",
  takeMoney: "Ia banii",
  takeMoneyShop: "Ia banii și mergi la tarabă",
  lostTitle: "S-a terminat seara",
  lostText: (n, score, target) => `La masa ${n} ai strâns ${score} din ${target}.`,
  lostBest: (n) => `Cea mai bună mână din seara asta: ${n} puncte.`,
  victoryTitle: "Ai câștigat seara! 🎉",
  victoryText: (n) => `Ai trecut de toate cele ${n} mese. Dorobanțu își scoate pălăria.`,
  victoryBest: (hand, money) => `Cea mai bună mână: ${hand} puncte. Ai ${lei(money)}.`,
  playOn: "Mai joc",
  confirmNewTitle: "Începi o seară nouă?",
  confirmNewText: (n, money) => `Seara de acum (masa ${n}, ${lei(money)}, talismanele) se pierde.`,

  table: "Masa",
  menu: "Meniu",
  score: "Scor",
  target: "Țintă",
  hostTable: (host) => `Masa lui ${host}:`,
  yourTalismans: "Talismanele tale",
  yourFortunes: "Cărțile tale de ghicit",
  sellFor: (n) => `Vinde pe ${lei(n)}`,
  useCard: "Folosește cartea",
  cannotUse: "Nu se poate folosi acum.",
  usedOnce: "Merge o singură dată, apoi dispare.",
  boostReady: "Mâna următoare:",
  playedHand: "Mâna jucată",
  chosen: (n) => `Ai ales ${n} ${n === 1 ? "carte" : "cărți"}`,
  atLeast: (n) => `La masa asta joci cel puțin ${n} cărți.`,
  handsLeft: "Mâini",
  swapsLeft: "Schimburi",
  deckLeft: "Pachet",
  sortLabel: "Sortează cărțile",
  byRank: "După număr",
  bySuit: "După culoare",
  hint: "Sfat",
  swap: "Schimbă",
  play: "Joacă",

  shop: "Taraba",
  shopHelp: (talismans, fortunes) =>
    `Atinge un talisman de sus ca să-l vinzi. Ai loc pentru ${talismans} talismane și ${fortunes} cărți de ghicit.`,
  bought: "Cumpărat",
  noRoom: "Nu mai ai loc",
  noMoney: "Nu ajung banii",
  lesson: (hand) => `Lecție: ${hand}`,
  lessonText: (hand, level, points, luck) => `Urcă ${hand} la nivelul ${level}: +${points} puncte și +${luck} Noroc.`,
  kindTalisman: "Talisman",
  kindFortune: "Carte de ghicit, o singură folosire",
  reroll: (n) => `🔄 Alte talismane (${lei(n)})`,
  nextTarget: (n, target) => `Masa ${n}: țintă **${target}**`,
  nextQuirk: (n) => `Masa ${n} are un nărav: îl afli când te așezi. Plătește 2 lei în plus.`,
  goTo: (n) => `La masa ${n} →`,

  handRanks: "Mâinile de poker",
  handRanksHelp: "De la cea mai bună la cea mai slabă. Cărțile șterse nu contează la mână. În dreapta: puncte × Noroc la nivelul tău.",

  language: "Language / Limbă",
  zoom: "Zoom in",
  zoomOff: "Fără",
  zoomHelp: "Cifre și semne mai mari pe cărți. Se ține minte pe telefonul acesta.",
  levelsTitle: "Mâinile tale în seara asta",
  colHand: "Mâna",
  colLevel: "Niv.",
  colValue: "Puncte × Noroc",
  colPlayed: "Jucată",
  stats: "Statistici",
  statRuns: "Seri începute",
  statWon: "Seri câștigate",
  statTable: "Cea mai departe",
  statTableValue: (n) => `masa ${n}`,
  statHand: "Cea mai bună mână",
  resetStats: "Șterge statisticile",
  resetTitle: "Ștergi statisticile?",
  resetText: "Serile, recordurile și cea mai bună mână se pun pe zero. Nu se mai pot aduce înapoi.",
  resetYes: "Șterge",
  app: "Aplicația pe telefon",
  appInstalled: "Jocul rulează ca aplicație instalată ✓. Merge și fără internet.",
  appInstall: "📲 Instalează PokerByDorobantu pe telefon",
  appHelp:
    "În Chrome: apasă meniul **⋮** (sus, dreapta), apoi **Instalează aplicația** sau **Adaugă pe ecranul de pornire**. Pe iPhone (Safari): butonul **Partajează**, apoi **Adaugă pe ecranul principal**.",
  rulesTitle: "Cum se joacă",
  rules: (r) => [
    `O seară are ${r.tables} mese. La fiecare masă primești 8 cărți dintr-un pachet amestecat și trebuie să strângi scorul țintă în cel mult ${r.hands} mâini.`,
    `Alegi 1-${r.maxPlay} cărți și apeși **Joacă**. Se recunoaște cea mai bună mână de poker din ele (apasă **i** sus ca să le vezi pe toate). Scorul = (puncte de mână + valoarea cărților care fac mâna) × **Noroc**. Cărțile valorează cât scrie pe ele, figurile 10, Asul 11.`,
    `**Schimbă** aruncă cărțile alese și îți dă altele (${r.swaps} schimburi pe masă). **Sfat** alege mâna cea mai bună din ce ai.`,
    `**Exersarea:** la fiecare ${r.perLevel} mâini de același fel, mâna urcă un nivel. **Seria:** aceeași mână jucată din nou la aceeași masă dă +1 Noroc (cel mult +3).`,
    `Mesele 3, 6 și 8 au un **nărav**, o regulă care te încurcă, dar plătesc mai bine. După fiecare masă iei lei (plus 1 leu pentru fiecare mână nefolosită și dobândă) și treci pe la **tarabă**.`,
    `**Talismanele** (cel mult ${r.talismans}) țin loc de jokeri: rămân la tine și ajută la fiecare mână. Adună întâi puncte, apoi Noroc, apoi înmulțesc Norocul, deci ordinea lor nu contează.`,
    `**Cărțile de ghicit** (cel mult ${r.fortunes}) țin loc de tarot: atingi una ca s-o folosești, o singură dată. **Lecțiile** urcă o mână un nivel.`,
    `Jocul se salvează singur.`,
  ],
  allGames: "← Toate jocurile",
  version: "Versiunea",

  feedback: "Feedback",
  feedbackSent: "Mulțumim! Mesajul a ajuns.",
  feedbackLabel: "Mesaj",
  feedbackPlaceholder: "Ce problemă ai găsit sau ce am putea îmbunătăți?",
  feedbackSend: "Trimite",
  feedbackSending: "Se trimite…",
  feedbackFailed: "Nu am putut trimite mesajul. Încearcă din nou.",
  feedbackOffline: "Nu e conexiune. Mesajul a rămas aici, încearcă din nou când ai internet.",
  feedbackLength: "Mesajul trebuie să aibă 1-1000 caractere.",
  feedbackNotSetUp: "Feedback-ul nu e configurat încă pe server (eroare 503).",
};

export const STRINGS: Record<Lang, Strings> = { en, ro };

/** Description of a talisman or fortune card with the counter filled in. */
export const describeItem = (item: Item, value = 0) => item.desc.replace("{v}", String(value));

/** Label of one line of a hand's score. */
export function lineLabel(t: Strings, key: LineKey, level: number): string {
  if (key === "hand" && level > 1) return t.level(level);
  return key in t.lines ? t.lines[key as keyof Strings["lines"]] : t.talismans[key as TalismanId].name;
}
