# Known bugs and defects

Review of the whole repository on 2026-12-04 (engine, maps, bots, protocol, server, web client, tests and docs). Each entry says where the defect lives, what goes wrong, and its status. "Fixed" entries were fixed and verified in the same pass; see the matching `PROJECT_LOG.md` entry. Add new findings here; move an item to Fixed only when a check proves it.

Severity: **high** = breaks play or loses state; **medium** = wrong or confusing behaviour with a workaround; **low** = cosmetic, performance or maintenance.

## Open

| # | Sev | Area | Defect | Notes |
|---|---|---|---|---|
| O2 | medium | engine Road Building | `playRoadBuilding` with a single edge is legal even when two connected roads can be placed. The official card places two roads; only one if no second legal spot exists. | Rule change; needs a `DECISIONS.md` entry, a test and a sim run. The web UI offers "Alleen deze weg plaatsen" only because the engine lists it. |
| O3 | low | engine `createBoard` | On the legacy default board every edge has kind `land`, including coastline edges. Map-built boards do set `coast`. AGENTS.md engine rule 4 expects edge types. | Changing it alters golden-hash data; do it with a board version bump. |
| O4 | low | engine `generateLegalActions` | Road Building pairs `structuredClone` the full state for every candidate first edge, and discard enumerates every combination. `viewFor` runs these for every human seat on every action. Large maps make each action slow and each update payload large. | Performance only; no incorrect results observed. |
| O15 | medium | engine / rooms with 7–8 players | A room without a chosen map uses the 19-tile default board for any player count. Measured 2026-12-04 with random bots (seeds 1–20, limit 100,000 actions): 5 and 6 players always finish, but 4/20 seven-player and 5/20 eight-player games never end (no player can reach the target on the crowded board; nobody is stuck without legal actions). | Options: pick a size-appropriate generated map for 5–8 players by default (the simulator already does), or keep the default board and accept it. Needs an owner decision; see `OPEN_QUESTIONS.md`. |
| O8 | medium | server seats | A human whose browser lost its stored seat token cannot reclaim the seat (`ROOM_FULL`). There is no host-side seat reset. | Feature gap with player-visible impact. |
| O11 | low | web accessibility | The trade dialog has `aria-modal` but no focus trap; focus can tab behind the overlay. Buttons lose keyboard focus on every re-render (only inputs and selects with `data-ui-key` keep it). | |
| O12 | low | web performance | `render()` rebuilds the complete DOM, including the SVG board, on every server message. | Fine for the base board; consider keyed updates for large maps. |
| O13 | low | docs | `docs/ARCHITECTURE.md` describes React and rule-module hooks; the client is plain DOM and river/bridge rules are inline in `game.ts` (AGENTS.md engine rule 5). | Documented as intent; refactor before Seafarers. |
| O14 | low | web chat | Chat history is in memory only and disappears on reload or reconnect. | Known limitation from Phase 2.1 D. |

## Fixed on 2026-12-04

### Web client (`apps/web/src/main.ts` unless noted)

| # | Sev | Defect | Fix |
|---|---|---|---|
| F1 | medium | `pnpm -r lint` failed on `main` (unused `ACTION_SVG`, never-reassigned `devCardsOpen`); the previous commit was made without running checks. | Removed dead code. |
| F2 | low | The played-knights counter and the Largest Army badge were rendered twice for every player. | Duplicate removed; badges render after the stats. |
| F3 | high | No automatic reconnect: after a network blip the client stayed disconnected until the page was reloaded by hand. | Exponential backoff reconnect (`connection.ts`), immediate retry on `online`/tab visible, "Weer verbonden" notice. |
| F4 | high | A lost action acknowledgement left `pending` set forever, which disabled every action button. A socket close did not clear it either. | 10 s pending timeout; pending state cleared on close. |
| F5 | high | A malformed WebSocket frame threw inside `onmessage`; the global error handler then replaced the whole game with the crash screen. | `parseServerMessage` validates frames and ignores bad ones; message handling is wrapped. |
| F6 | high | Any uncaught error, including ones from browser extensions, wiped the UI. The crash screen had no reload or home button. | The crash screen only appears when nothing is rendered; otherwise an error notice is shown. Reload, home and copy buttons added. |
| F7 | high | One failing panel (for example harbor geometry that throws) blanked the entire game. | Each panel renders through `safePanel()`; harbors that cannot be drawn are skipped; the board has its own fallback. |
| F8 | high | Every server update rebuilt the DOM and erased the half-typed chat message, input focus, scroll positions and open debug sections. | `ui-state.ts` captures and restores state for elements with `data-ui-key`. |
| F9 | medium | The chat transcript never scrolled to new messages once it overflowed. | Sticks to the bottom unless the player scrolled up. |
| F10 | medium | Board zoom and pan reset on every update. | Camera kept per room and board size. |
| F11 | medium | While an offer was open, every game update (bots acting, dice) reopened the trade dialog, even after the player closed it or declined. | Auto-open once per new incoming offer id. |
| F12 | medium | After a reload or reconnect, an open incoming trade offer was not shown (the auto-open only ran on `update`, not on the full view). E2E `a human can reconnect while a targeted trade offer remains open` failed. | Auto-open also runs on `gameStarted`. |
| F13 | high | Road Building showed at most 5 of the possibly dozens of edge combinations as buttons labelled "Plaats 2 weg(en)", without showing where; most placements could not be chosen. | Board selection: click the first road, then the second (or "Alleen deze weg plaatsen"). |
| F14 | medium | Year of Plenty offered only the first 5 of up to 15 resource pairs; Monopoly buttons showed English keys (`Kies brick`). | Two resource pickers plus one button; Dutch Monopoly labels. |
| F15 | low | The resource `brick` was shown untranslated ("brick") in the Dutch UI. | Now "baksteen" (E2E expectations updated). |
| F16 | low | Events inside one update were added to the newest-first log in chronological order, so a batch appeared reversed. | Batch reversed before prepending. |
| F17 | medium | Local selection modes (knight robber target, victim picker, build mode) survived a change of turn or phase and kept showing hints and targets. | Reset when phase, turn or active player changes; placement modes only apply on the player's own turn. |
| F18 | medium | "Deelnemen aan kamer" could be clicked repeatedly, opening several sockets; `connect()` never closed the previous socket. | Button disables; stale sockets are closed and their events ignored. |
| F19 | medium | Joining a room that no longer exists, with an invalid seat token, or a full room left the player on an empty waiting screen with no way out. | Error card with "Naar startscherm"; no reconnect loop for these errors; an invalid token is forgotten. |
| F20 | low | Any two-segment path (for example `/foo/bar`) was treated as room `bar`. | Only `/play/<id>` is parsed as a room. |
| F21 | low | "Nieuwe kamer" used `response.json()` directly, so a proxy error page produced a JSON parser error message. | Uses `readApiJson`. |
| F22 | medium | Rooms allow 8 seats, but only 4 player colours existed; seats 5–8 reused colours and their pieces had no styling. | Colours `--dimat-player-4..7` and piece/chat styles. |
| F23 | medium | There was no game-over screen; the winner only appeared in the event log. | Winner panel with scores and "Nieuw spel". |
| F24 | low | The Longest Road holder and road length were in the view but never shown. | Stat and badge in the player list. |
| F25 | low | "Start spel" and chat silently did nothing while the socket was not open. | Notice explains the missing connection. |
| F26 | low | Action sequence numbers came straight from `Date.now()` and could repeat or go backwards, which the server rejects as `DUPLICATE_ACTION`. | `nextSequence` is strictly increasing. |
| F27 | low | E2E `both humans complete the full setup…` still clicked the removed "Weg" button. | Uses the unified build toggle. |
| F33 | medium | Because the DOM is rebuilt on every server message, every CSS animation restarted on every update: all settlements, cities and roads "shook" (`piece-pop`/`road-appear`), dice re-rolled, producing tiles re-flashed, the trade dialog slid in again and the sea shimmer jumped back. `piece-pop` also overrode the building's SVG `transform`, so buildings briefly flew in from the board origin. Reported by the owner. | Animations only run with `.is-animating`, set by `animateOnce()` within the animation's duration since the piece was first seen; a rebuild mid-animation continues with a negative `animation-delay`. Pieces already present on first draw (reload) do not animate. Buildings are wrapped in a positioned anchor group. E2E `pieces animate once when placed…`. |
| F34 | medium | Harbors on the board, in the lobby preview and in the map editor used text glyphs or the English first letter (`2:1 B`), and the trade/discard counters used glyphs (▦ ♣ ❖ ✳ ⬡) unlike the SVG resource icons elsewhere. Owner report: "verkeerde symbolen". | Shared `resource-icons.ts`: harbor badge with the resource pictogram, resource colour ring and ratio (`3:1 · alles` for generic); counters show the SVG icon; map-editor harbor type options are Dutch. |
| F35 | medium | Bank trade used two text dropdowns with no visible ratio per resource. | Icon choice tiles (radio groups) with ratio, hand and bank counts, and a visual `4 × [icon] → 1 × [icon]` summary. |
| F36 | low | The proposer's open offer showed only what they give, not what they ask or to whom. | Shows "Jij geeft", "Jij vraagt" and "Aan". |
| F37 | low | The "⚒ Bouwen" button, and the award badges, used glyphs missing from the UI font (rendered as an empty box). | SVG icons. |
| F39 | low | (was O10) The "Je vraagt" counters were capped at a fixed 19, unrelated to what anyone could give. | Capped at the largest hand among the other players (the partner's hand for a counter-offer); hand sizes are public. |
| F40 | low | (was O9) The bank-trade ratio shown in the trade dialog re-implemented the engine's harbor rule on the client (and assumed player ids `p<index>`). | The engine exports `maritimeRatios` and the view carries `ownTradeRatios`; legal-action generation, `apply` and the client all use it. Test `exposes the own bank trade ratios in the player view and matches the applied ratio`. |

### Server (`apps/server/src/index.ts`)

| # | Sev | Defect | Fix |
|---|---|---|---|
| F28 | high | Reconnect race: when a seat's old socket closed after the new socket had joined, the close handler cleared `seat.socket` and the player silently stopped receiving updates. | Only the socket that still owns the seat detaches it. |
| F29 | medium | Opening the same seat in a second tab silently stole the seat; the first tab looked connected but was dead. | The old socket gets `SESSION_REPLACED` and is closed; the client shows why and does not reconnect. |
| F30 | high | One unreadable or non-replayable saved game made `restoreSavedGames` throw and the server failed to start. | Per-row restore with an error log. |
| F31 | low | WebSocket frames used the `ws` default 100 MiB limit. | `maxPayload` 64 KiB. |
| F38 | high | (was O1) The bot loop stopped after 256 bot actions per run and marked the bot `stalled`; nothing restarted it until a human acted, so a room could deadlock. | `BotRunBudget`: the loop yields to the event loop every 32 actions and only stops when a single turn exceeds 1,000 bot actions. Unit tests in `bot-turn.test.ts`; E2E `full-game.spec.ts` plays a complete 2-human + 1-bot game to a winner over WebSocket. |
| F41 | low | (was O5) Every action rewrote the complete action log JSON in SQLite, so write volume grew quadratically over a game. | `GameStore` (`game-store.ts`): append-only `game_actions` table, one insert per action in a transaction with the metadata update; legacy inline logs are migrated on load. Unit tests in `game-store.test.ts`; manually verified with a real server: a game saved by the previous server (102 actions) was migrated, continued to 236 actions and restored completely after a restart. |
| F42 | medium | (was O6) Every bot decision started a new worker thread and loaded the bot code through `tsx` inside the 500 ms budget (about 90 ms start-up per decision measured); on slower machines bots could fall back to random moves. | `BotWorkerPool` (`bot-pool.ts`): up to four long-lived workers answer requests by id; the budget starts when a ready worker takes the request; a worker that misses the budget or crashes is replaced. Measured: median 0.4 ms per level-2 decision. Tests in `bot-pool.test.ts`. |
| F43 | medium | (was O7) `simulateGame` only accepted 3 or 4 players while rooms accept 2–8. | `--players <n>` and `--player-matrix` (2–8); 5–8 players simulate on a deterministic generated standard map of matching size. 20 games per count pass. Implemented with Codex, reviewed and verified. Note O15 for the default board. |

### Bots

| # | Sev | Defect | Fix |
|---|---|---|---|
| F32 | medium | `chooseHeuristicAction` scored settlement sites next to the desert as `NaN` (`pipValue[0]` is undefined), which made the sort order of candidates unreliable. | Missing pip values count as 0; regression test `heuristic.test.ts`. |
