@AGENTS.md

# webPokerByDorobantuGame (PokerByDorobantu) - project notes for Claude

Solo poker-hand game (game 17 of the hub), shown as "PokerByDorobantu", for one player, made for an Android phone. No ads,
no account, works offline, installable as its own app. Single page; the whole game runs in the browser. The
infrastructure (PWA, service worker, update button, feedback, card art) is copied from `webClassicSolitaireGame`.

**Original design.** The game is in the genre of poker-hand roguelikes, but the rules, numbers, talismans, table rules
and look are our own. Never copy names, items, numbers or art from any commercial game in the genre (the user asked for a
Balatro clone on 2026-12-28; that was declined and this original game was built instead).

## Accounts and deploy
- GitHub: personal account **florin2495** only (repo `florin2495/webPokerByDorobantuGame`, public). Never the work account.
- The user connects the repo to Vercel by hand (suggested project name `017_web-poker-by-dorobantu-game`, domain
  `017web-poker-by-dorobantu-game.vercel.app`). Once connected, every push to `main` deploys to production:
  https://games.hailatat.icu/pokerbydorobantu (the hub proxies `/pokerbydorobantu/*` here; `basePath` in `next.config.ts`,
  zone in the hub's `next.config.ts`). If Vercel gives another domain, fix the zone origin in the hub.
- `vercel.json` pins `"framework": "nextjs"` and `"regions": ["fra1"]`. Never remove it.
- Env vars (Vercel + `.env.local`, only for feedback): `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
- Feedback (`POST /api/feedback`) writes to `hub_feedback` (owned by `florin2495/hailataticu-hub`, slug `pokerbydorobantu`).
  503 = the env vars are missing in Vercel; 500 = the insert failed (see the Vercel logs).
- Hub entry: `src/games.ts` of the hub (slug `pokerbydorobantu`, url `/pokerbydorobantu`).
- Ask the user before pushing (= deploying), unless they explicitly say to deploy.
- **Before every push, bump the patch version** in `package.json` (and `npm install --package-lock-only`).

## Database
None of its own. Run, settings and statistics live in localStorage (`pokerbydorobantu:run:v1`,
`pokerbydorobantu:settings:v1`, `pokerbydorobantu:stats:v1`). Changing the shape of a saved run needs a new key or a
migration (`isValidGame` in `src/lib/game.ts` throws away anything that does not fit, which silently starts a new run).

## Rules (`src/lib/game.ts`, `hands.ts`, `talismans.ts`; pure, unit-tested)
- Cards 0..51 like Solitaire (`src/lib/deck.ts`). One seeded generator (mulberry32) whose state `rng` is saved with the run:
  deck shuffles, the shop and Zarul vechi all draw from it, so `?seed=N` replays the same run.
- A night = 8 tables (`FINAL_TABLE`), then optional endless play. Each table: fresh shuffled deck, 8 cards in hand,
  4 hands (`Joacă`, 1-5 cards), 3 changes (`Schimbă`, 1-5 cards). Target `targetOf(n)` = 110 × 1.55^(n-1), ×1.3 at
  tables with a rule (3, 6, 8, then every 3rd), rounded to tens. Score ≥ target = table won; no hands left = run lost.
- Hand score = (hand points + values of the cards that make the hand) × Noroc. Card values: number, J/Q/K 10, A 11.
  `HAND_BASE` in `hands.ts`. Level +1 every 3 plays of a type ("Exersare") or by a shop lesson: +10 points, +0.5 Noroc.
  "Seria": the same type again at the same table, +1 Noroc per repeat (max +3).
- Talismans (18, max 5 owned): effects are + points, + Noroc, × Noroc or lei. Applied in that order (all + points,
  then + Noroc, then ×), so the order of purchase never matters. Sarmaua and Cărbunele keep a counter (`Owned.value`).
- Table rules ("nărav", `QUIRKS`): aces worth 0, hearts worth 0, one hand less, no changes, at least 3 cards, first
  hand halved. Hosts are made-up characters.
- Lei after a table: 3 (+2 with a rule) + 1 per hand left + interest 1 per 5 lei (max 5) + Pușculița. Start: 4 lei.
- Shop: 3 talismans you don't own (weighted by `weight`) + 1 lesson + 1 fortune card; reroll 2 lei, +1 each time; sell = half price.
- "Sfat" (`bestPlay`) tries every 1-5 card subset of the hand and selects the best one.

- Fortune cards ("cărți de ghicit", `fortunes.ts`, `playFortune`): 8 one-use cards, 1 in every shop for 3 lei, max 2 held, never two
  of the same (keeps the deck from running out). Used only during a table. They fill the place tarot cards have in the genre and
  talismans that of jokers, with our own names and effects.
- Every shop item has an "i" (`ItemInfo.tsx`, also in the dialogs of owned items) with a worked example. If you change a rule or number,
  update `talismanDetails` / `fortuneDetails` in `i18n.ts`, in both languages.
- `migrateGame` adds the fields 0.1.0 runs lack.

## Languages
English (default) and Romanian, chosen in the menu (`settings.lang`). All player texts are in `src/lib/i18n.ts` (`useT()` in
components); `ro` is typed after `en`, so a missing text fails the typecheck. Never put text in components or rules. Manifest,
metadata and the 404 page are English only.

## PWA, offline and the update button
Same as Classic Solitaire: `manifest.ts` (id/scope `/pokerbydorobantu`), `src/app/sw.js/route.ts` (cache prefix `pbd-`),
`UpdateButton.tsx`, `/api/version`.

## Testing (GitHub Actions, manual only)
All checks run in GitHub Actions, never locally (user's rule). Every workflow is `workflow_dispatch` only.
| Workflow | Runs |
| --- | --- |
| `check.yml` "Check code" | `npx next typegen` + `npx tsc --noEmit`, `npx eslint src`, `npx next build` |
| `unit-tests.yml` "Unit tests" | `npm test` (Vitest): hand recognition, scoring and every talisman, table rules, shop, end of night, 40 random hint-played runs, saved-run validation, stats, PWA update decision, feedback validation |

No e2e/Playwright tests yet. `data-testid`s on the page: `board`, `hand`, `play`, `discard`, `hint`, `sort`, `score`,
`target`, `money`, `table`, `quirk`, `talismans`, `preview`, `last-hand`, `shop`, `buy-N`, `reroll`, `next-table`,
`cashout`, `collect`, `lost-dialog`, `victory-dialog`, `menu-open`, `menu`, `ranks-open`, `hand-ranks`, `feedback-open`, `feedback`, `fortunes`, `fortune-dialog`, `fortune-use`,
`boost`, `setting-lang`, `info-N`, `shop-info`, `item-info`, `app-version`; cards carry `data-card` and
`data-selected`.
