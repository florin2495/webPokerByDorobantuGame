// Client-side store for useSyncExternalStore: the current run, settings and statistics, all kept in localStorage, so
// closing the app (or reloading for an update) never loses a run. There is no undo on purpose: every hand counts.
import { isZoom, type Zoom } from "./cards";
import { randomSeed } from "./deck";
import { DEFAULT_LANG, isLang, type Lang } from "./i18n";
import {
  buy,
  clearSelection,
  collect,
  continueEndless,
  discard,
  isValidGame,
  migrateGame,
  newRun,
  nextTable,
  playFortune,
  playHand,
  reroll,
  sell,
  toggleSelect,
  bestPlay,
  type GameState,
} from "./game";

export type SortBy = "rank" | "suit";

export interface Settings {
  sortBy: SortBy;
  /** "Zoom in" for the card faces, like Classic Solitaire (1x by default). */
  zoom: Zoom;
  lang: Lang;
}

export interface Stats {
  runs: number;
  nightsWon: number;
  /** Highest table won. */
  bestTable: number;
  bestHand: number;
}

export interface Snapshot {
  game: GameState;
  settings: Settings;
  stats: Stats;
  /** Cards suggested by "Sfat" (in memory only). */
  hint: number[] | null;
}

export const KEY_GAME = "pokerbydorobantu:run:v1";
export const KEY_SETTINGS = "pokerbydorobantu:settings:v1";
export const KEY_STATS = "pokerbydorobantu:stats:v1";

export const DEFAULT_SETTINGS: Settings = { sortBy: "rank", zoom: 1, lang: DEFAULT_LANG };
export const EMPTY_STATS: Stats = { runs: 0, nightsWon: 0, bestTable: 0, bestHand: 0 };

let snap: Snapshot | null = null;
const listeners = new Set<() => void>();

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or blocked: the run keeps going in memory
  }
}

export function parseSettings(x: unknown): Settings {
  const o = (x && typeof x === "object" ? x : {}) as Partial<Settings>;
  return {
    sortBy: o.sortBy === "suit" ? "suit" : "rank",
    zoom: isZoom(o.zoom) ? o.zoom : DEFAULT_SETTINGS.zoom,
    lang: isLang(o.lang) ? o.lang : DEFAULT_LANG,
  };
}

export function parseStats(x: unknown): Stats {
  const o = (x && typeof x === "object" ? x : {}) as Partial<Stats>;
  const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  return { runs: n(o.runs), nightsWon: n(o.nightsWon), bestTable: n(o.bestTable), bestHand: n(o.bestHand) };
}

/** `?seed=123` starts a fixed run (tests); the parameter is removed from the URL right away. */
function seedFromUrl(): number | null {
  try {
    const q = new URLSearchParams(window.location.search);
    const seed = Number(q.get("seed"));
    if (!Number.isInteger(seed) || seed <= 0) return null;
    q.delete("seed");
    const rest = q.toString();
    window.history.replaceState(null, "", window.location.pathname + (rest ? `?${rest}` : "") + window.location.hash);
    return seed;
  } catch {
    return null;
  }
}

function load(): Snapshot {
  const settings = parseSettings(readJson(KEY_SETTINGS));
  const stats = parseStats(readJson(KEY_STATS));
  const fixed = seedFromUrl();
  const saved = migrateGame(readJson(KEY_GAME));
  const game = fixed ? newRun(fixed) : isValidGame(saved) ? saved : newRun(randomSeed());
  writeJson(KEY_GAME, game);
  writeJson(KEY_SETTINGS, settings);
  return { game, settings, stats, hint: null };
}

export function getSnapshot(): Snapshot {
  if (!snap) snap = load();
  return snap;
}

export function getServerSnapshot(): Snapshot | null {
  return null;
}

export function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function commit(next: Snapshot) {
  const prev = snap;
  snap = next;
  if (prev?.game !== next.game) writeJson(KEY_GAME, next.game);
  if (prev?.settings !== next.settings) writeJson(KEY_SETTINGS, next.settings);
  if (prev?.stats !== next.stats) writeJson(KEY_STATS, next.stats);
  listeners.forEach((l) => l());
}

/** Statistics after the run went from `prev` to `next`. */
export function updateStats(stats: Stats, prev: GameState, next: GameState): Stats {
  let s = stats;
  if (!prev.started && next.started) s = { ...s, runs: s.runs + 1 };
  if (next.bestHand > s.bestHand) s = { ...s, bestHand: next.bestHand };
  if (prev.phase === "play" && next.phase === "cashout" && next.table > s.bestTable) s = { ...s, bestTable: next.table };
  if (prev.phase !== "victory" && next.phase === "victory") s = { ...s, nightsWon: s.nightsWon + 1, runs: Math.max(s.runs, s.nightsWon + 1) };
  return s;
}

function apply(next: GameState | null, keepHint = false): boolean {
  if (!next) return false;
  const cur = getSnapshot();
  commit({ ...cur, game: next, stats: updateStats(cur.stats, cur.game, next), hint: keepHint ? cur.hint : null });
  return true;
}

const game = () => getSnapshot().game;

export const actions = {
  toggle: (card: number) => apply(toggleSelect(game(), card), true),
  clear: () => apply(clearSelection(game())),
  play: () => apply(playHand(game())),
  discard: () => apply(discard(game())),
  collect: () => apply(collect(game())),
  continueEndless: () => apply(continueEndless(game())),
  buy: (index: number) => apply(buy(game(), index)),
  sell: (index: number) => apply(sell(game(), index), true),
  fortune: (index: number) => apply(playFortune(game(), index)),
  reroll: () => apply(reroll(game())),
  nextTable: () => apply(nextTable(game())),
  /** "Sfat": select the best hand from the cards in hand. */
  hint(): boolean {
    const g = game();
    const cards = bestPlay(g);
    if (!cards) return false;
    const cur = getSnapshot();
    commit({ ...cur, game: { ...g, selected: cards }, hint: cards });
    return true;
  },
  newRun(seed: number = randomSeed()) {
    const cur = getSnapshot();
    commit({ ...cur, game: newRun(seed), hint: null });
  },
  updateSettings(patch: Partial<Settings>) {
    const cur = getSnapshot();
    commit({ ...cur, settings: parseSettings({ ...cur.settings, ...patch }) });
  },
  resetStats() {
    const cur = getSnapshot();
    commit({ ...cur, stats: { ...EMPTY_STATS, runs: cur.game.started && cur.game.phase !== "lost" ? 1 : 0 } });
  },
};
