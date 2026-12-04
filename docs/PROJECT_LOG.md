# DiMaT project log

Detailed, app-specific record of requests, implementation work, tests, simulator runs, and known gaps. Keep entries factual and add a new dated section for each substantive DiMaT task. Test summaries describe executed checks; the named test cases live in `docs/RULES_MATRIX.md` and `packages/*/test/`.

## 2026-11-03 — Maps plan, steps A through C

- **Request:** Execute the first dependency steps in `docs/MAPS_PLAN.md`.
- **Work:** Verified the legacy board golden hashes for seeds 1, 2, 3, 42, and 12345; extended the maps foundation with axial-to-cube conversion, invalid radius guards, and a topology cross-check against the legacy radius-2 board. Added the generated/custom/preset/base map selection schema. Implemented scaled resource and number-token inventories, deterministic red-number assignment, local resource balancing, and spaced harbor placement that excludes interior lake coasts.
- **Baseline:** `pnpm sim --games 1000 --seed 1` passed with 718,355 actions in 219,523 ms. The workspace passed recursive typecheck, lint, and tests at baseline.
- **Verification after changes:** `packages/maps` typecheck, lint, and all 41 tests pass. The 68 engine tests, including all five golden hashes, pass.
- **Remaining:** Delivery steps D through J (generators, bridges/engine, server, web editor, simulation matrix, and documentation) remain.

## 2026-11-03 — Maps plan, steps D through J

- **Work:** Completed all eight deterministic terrain generators and balancing, bridge rules and bot support, map settings in engine replay, SQLite map sharing and room integration, lobby preview, and a map generator/editor with validation and save. River style supports a main channel with a branching tributary.
- **Verification:** All 63 maps tests pass, including 200-seed style/player matrices; all 74 engine tests, 22 protocol tests, 5 bot tests, 4 web tests, and 1 server test pass. Workspace typecheck and lint pass. The Playwright map workflow passes end-to-end for generation, editing, sharing, lobby preview, room creation, game start, and river rendering. The map-style bot matrix completes one game per style (8 games, 6,277 actions). Engine replay coverage replays an action on a map-backed game to the identical state. The required `pnpm sim --games 1000 --seed 1` completed successfully: 1,000 games and 718,355 actions.
- **E2E test reliability:** Playwright API/web ports are now configurable with `E2E_API_PORT` and `E2E_WEB_PORT`, so the focused workflow can run without colliding with an existing local server. The room-flow test explicitly selects one human before creation.
- **Known limits:** Map games are currently supported by the engine for 3–4 players. Islands remain separated by open water and need ships, which are deferred to Seafarers. River bridge cost and supply remain assumptions in `DECISIONS.md`.

## 2026-10-29 — Phase 0: workspace initialized

- **Request:** Initialize `~/Developer/DiMaT`.
- **Work:** Set up the pnpm TypeScript monorepo for `engine`, `maps`, `protocol`, `bots`, `server`, and `web`. Added architecture, rules, phase plan, decisions, open questions, README, lint/typecheck/test configuration, and initial placeholder suites. Reviewed Catanatron and JSettlers2 as behavioral references; recorded license boundaries and unresolved rulebook details.
- **Verification:** `pnpm install`, `pnpm -r typecheck`, `pnpm -r lint`, and `pnpm -r test` passed. Six placeholder tests passed. No game rules or simulator existed yet; simulation was not run.
- **Limitations at completion:** Placeholder tests only; base-game implementation remained for Phase 1.

## 2026-10-29 — Phase 1: base-game engine and random-bot simulation

- **Request:** Continue to the next phase; later pause, resume, and skip the remainder of the 10,000-game run.
- **Work:** Implemented a deterministic base-game engine for 3–4 players, seeded board and PRNG, legal action generation and validation, turn state machine, production, robber, trades, builds, development cards, awards, victory checks, hidden player views, replay, random bot, and full-game simulator. Documented rules and assumptions in `docs/RULES_MATRIX.md`, `docs/DECISIONS.md`, and `docs/OPEN_QUESTIONS.md`.
- **Test coverage:** 49 engine tests and 2 bot tests passed. The engine tests cover setup order and placement constraints, starting resources, turn phases, 7/discard/robber handling, production and bank shortage, hidden robber steals, resource conservation, domestic and maritime trade ratios, piece supply, longest road, Largest Army, development-card timing/effects, victory timing, deterministic board generation, replay equivalence, hidden information, and random-game invariants. The bot tests verify legal-action selection and deterministic choice for a fixed view/decision seed. Four additional workspace scaffold tests passed (maps, protocol, server, web).
- **Workspace verification:** `pnpm -r typecheck`, `pnpm -r lint`, and `pnpm -r test` passed on resume. This includes the 49 engine, 2 bot, and 4 scaffold tests (55 total).
- **Simulation:** A 100-game run passed earlier in Phase 1. A later 10,000-game run was started from seed 1 and stopped at 1,000/10,000 when requested; it was not checkpointed. After resume, a fresh run from seed 1 completed 2,000 games without invariant errors, then was stopped at the user's request. The 10,000-game acceptance run remains incomplete by choice. The simulation checks that games finish, have a winner, and that the winner meets the victory target; it reports aggregate game/action totals, not per-game records.
- **Known gaps:** No detailed Vitest transcript was saved at the time. The simulator does not persist progress or game records, so completed runs can only be cited from their terminal summary/log. The full 10,000-game run was intentionally not completed.

## 2026-10-29 — Phase 2: online-play foundation

- **Request:** Continue with Phase 2 (browser client, authoritative server, rooms, bots, persistence, and deployment notes).
- **Work:** Added Zod room/client-message schemas; Fastify room endpoints and WebSocket transport; invite URLs, display names, private seat tokens and reconnect; server-side legal-action validation; per-player `viewFor` delivery; changed-field view patches with filtered game events; SQLite `{seed, settings, actions}` persistence and deterministic replay on server startup. Added level-1 random and level-2 heuristic bot policies, executed in worker threads with a 500 ms decision budget. Added a Vite browser UI with an SVG board matching the engine graph coordinates, legal settlement highlights, tile pip tooltips, resource hand, player score/status, action picker and event list. Added Compose/Docker/Caddy deployment files, a systemd example and Fedora firewall/Tailscale notes. Updated package manifests, lockfile and README. Follow-up fixes added the protocol package export required by web, replaced SVG `onclick` with an event listener, removed an unused type import, and split join-message narrowing for TypeScript.
- **Dependency operation:** `pnpm install --lockfile-only` completed successfully, followed by `pnpm install --frozen-lockfile`; the new workspace dependencies were resolved and installed.
- **Verification:** The user ran `pnpm -r test`; all 55 tests passed (49 engine, 2 bot, and 4 package/app scaffold tests), before the follow-up fixes. After those fixes, `pnpm -r typecheck` and `pnpm -r lint` both passed. No browser session, two-browser game, restart/reconnect exercise, simulator, or container build was run.
- **Known gaps:** Phase 2 is not yet acceptance-complete. The bot heuristic is intentionally small and does not fully score resource balance, harbors or build priorities. The browser client exposes trades in the legal-action picker but has no dedicated offer/counter-offer panel; production animation and trade acceptance flow remain unfinished. Deployment examples are unbuilt and unaudited. The implementation needs code checks and an end-to-end game with two browsers plus bots before it can be called done.

## 2026-10-29 — Improve room layout and invitation copying

- **Request:** Improve the game-room layout and fix the copy-invitation button.
- **Changes:** Zoomed the SVG viewBox to fit the board graph; rendered resource names and counts as separate DOM nodes (instead of literal `<b>` markup); removed the duplicate sidebar Start button that allowed premature start attempts; made the room header responsive. Invitation copying now uses the Clipboard API when available, falls back to `execCommand` on non-secure origins, and exposes a selectable URL with status text if copying is blocked.
- **Verification:** `pnpm -r typecheck` and `pnpm -r lint` passed. No browser visual check or clipboard interaction was run.

## 2026-10-29 — Phase 2.1 Part A: lifecycle, error handling, bot recovery

- **Request:** Reproduce board/lifecycle failures in two browser contexts before changing behavior, then make room lifecycle and bot scheduling explicit.
- **Reproduction:** Added Playwright setup with two independent Chrome contexts (two human seats) and one bot seat. Before the fixes, all three lifecycle/interaction assertions failed: the lobby exposed the action picker, setup roads had no clickable SVG targets, and the client had no `gameStarted` lifecycle marker.
- **Root causes and changes:** The joined-room response exposed `PlayerView` before start and the client had no action-send gate; a second Start button bypassed the disabled lobby control. The server now has `lobby/started/finished` state, sends `gameStarted` only after the host starts, returns structured error codes, validates seat/turn/action ownership, and logs rejected actions. Restored active rooms resume their bot scheduler; bot worker errors/timeouts fall back to a random legal action, with visible thinking/recovering/stalled status and a logged reason. Added a visible Dutch error toast for structured server errors.
- **Verification:** The baseline Playwright run reproduced the failures (3 expected-failing assertions). After Part A, the lobby/action-gate and two-context lifecycle Playwright tests passed (2 tests). `pnpm -r typecheck` and `pnpm -r lint` passed. The direct-road interaction test remains expected to fail until Part B. No 10,000-game sim was run.
- **Files:** Server/protocol/client lifecycle code; Playwright config and `e2e/board-and-lifecycle.spec.ts`; package scripts/dependency; `docs/DECISIONS.md`.

## 2026-10-29 — Phase 2.1 Part B: board geometry and direct interaction

- **Request:** Replace action-picker-only board use with legal-action-driven vertex, edge, and robber targets; regularize the board while preserving engine IDs.
- **Changes:** Reprojected the existing graph vertex IDs onto regular pointy-top hex coordinates; added geometry invariants for six distinct equal-length corners, shared interior vertices/edges, adjacency, and stable IDs. Rebuilt board SVG layers for terrain, number tokens and pips, robber, harbors, roads/buildings, legal targets and placement previews. Added direct edge targets as filled hit polygons with generous reach, legal-action highlights, pending-state correlation, robber victim selection, setup auto-placement, build controls, and debug-only fallback picker. Added responsive light/dark board styling and reduced-motion support.
- **Verification:** Geometry tests passed (3 new tests; the engine suite passed 52 tests). Workspace typecheck and lint passed. Focused Playwright direct-road test passed after replacing a zero-area SVG line hit target with a polygon; full Playwright suite is running. Initial browser runs exposed and fixed a test assumption about visible SVG stroke and a strict locator matching names in multiple panels.
- **Assumption:** Graph IDs remain stable because persisted replays reference them. The visual geometry changes coordinates only.
- **Files:** Engine board and geometry tests; protocol/server update sequence; web SVG renderer and styles; Playwright board test; `docs/DECISIONS.md`.

## 2026-10-29 — Phase 2.1 Part C: bank and player information

- **Request:** Add bank/deck inventory, my development-card state and public player panels without leaking private cards.
- **Changes:** Extended `PlayerView` with bank counts, development deck size, seed/settings, turn/card timing, played knights, longest road and award-holder status. Added bank and development-card panels, public player cards with piece supply/active/bot badges, a discard form for a seven, and buttons for currently legal bank/port trades. Added/strengthened a hidden-information test for opponent resource/development totals and card identities; added browser assertions for bank contents.
- **Verification:** Hidden-information and engine suites passed (52 engine tests); `pnpm -r typecheck` and `pnpm -r lint` passed. The two-browser start/bank assertion passed. Full Playwright passed before the new bank assertions; the adjusted targeted assertion passed.
- **Known gap:** Domestic trades remain inaccessible in the normal UI because the engine currently treats them as instantly accepted and has no offer, counter-offer, acceptance, or cancellation protocol. This is recorded in `docs/OPEN_QUESTIONS.md`; rendering it as a consent-based UI requires a room-level transaction design.
- **Files:** Engine `PlayerView` and privacy test; web panels/forms; browser assertions; decisions/open questions.

## 2026-10-29 — Improve discard prompt layout

- **Request:** Fix cramped discard controls and the native validation error shown while choosing cards after a seven.
- **Changes:** Replaced inline inputs with a responsive two-column grid, displayed available cards per resource, and added a live selected/required counter. The submit button stays disabled until a valid exact discard count is entered, avoiding the confusing native warning for unavailable cards.
- **Verification:** Workspace `typecheck` and `lint` passed. Browser coverage does not yet force a seven/discard state.

## 2026-10-29 — Phase 2.1 Part D: visual redesign and game room UX

- **Request:** Improve the board's presentation and navigation; localize game events and provide a right-column chat.
- **Changes:** Added zoom/pan/recenter controls, preserved legal target pointer behavior during drag, animated sea texture and production tile highlights, hover probability info on number tokens, subtle placement animations, and a responsive bottom hand/build bar. Engine events now render Dutch sentences. Added a room chat message schema, 500 ms per-seat rate limit and ephemeral broadcast to connected room members. Fixed the discard form layout from the supplied screenshot: card availability, responsive grid, progress counter and guarded submit.
- **Verification:** `pnpm -r typecheck` and `pnpm -r lint` passed after the event/chat/debug foundations. Browser tests passed for direct board clicks, full setup by two humans and one bot, bank counts, roll/robber flow, road placement, zoom/recenter, refresh/reconnect, chat and debug view hash.
- **Limitations:** Pinch is implemented but has not been tested on a physical touch device. Chat is ephemeral. Settings include theme and system reduced-motion preference, but no sound control. Domestic offer/counter trade is still an engine/server gap.

## 2026-10-29 — Phase 2.1 Part E: debug tooling

- **Request:** Add enough client/server diagnostics to reproduce room and gameplay failures; document local debug operation.
- **Changes:** Added a backtick/URL/button debug panel with connection latency, room/seat/phase, pending decisions, seed/settings, per-view hashes and mismatch warning, legal-action counts/JSON, recent action/event JSON, server error, bot status, and engine/protocol version labels. Added copy-debug-bundle and full replay download. The server registers read-only `/debug/rooms/:id` and `/api/debug/rooms/:id` only with `DEBUG=1`, returns full action log plus last 50 actions/events, and rejects unsafe bind addresses. Added structured Pino rejection/action logs, client error/crash capture, Playwright debug hash check, and Fedora instructions in README.
- **Verification:** `pnpm -r typecheck`, `pnpm -r lint`, and Playwright passed; the debug browser check confirmed matching server/client view hashes. Full engine suite and 10,000-game sim are still to run.
- **Known gaps:** Debug mutation helpers for forced dice, resource grants and setup skipping are deferred to keep deterministic replay intact. Pinch-to-zoom, sound controls and consent-based domestic offer/counter trade also remain open.
- **Files:** Web debug UI; server debug endpoint and event tracking; protocol chat contract; Playwright configuration/tests; README and phase log/decision docs.

## 2026-11-03 — Maps: steps A and B (golden hashes, maps foundation)

- **Request:** Several map types (islands with a river, a very large irregular map, classic, random), a generator, and user-made maps. Owner chose: edge rivers with bridges, generator plus editor, server storage with share code.
- **Changes:** Added `docs/MAPS_PLAN.md` (amends `MAP_GENERATOR_PLAN.md`) and decisions in `docs/DECISIONS.md`. Pinned the legacy board with golden hashes for seeds 1, 2, 3, 42 and 12345 (`packages/engine/test/legacy-board-golden.test.ts`). Built the `packages/maps` foundation: engine-identical xorshift RNG with sub-stream hashing, hex math, schema (including `rivers`), `buildBoard`, and validators (shape, players, adjacent 6/8, connectivity, regions, rivers, harbors).
- **Verification:** `pnpm -r typecheck`, `pnpm -r lint`, `pnpm -r test` all pass (maps 33 tests, engine 68). Sim baseline before changes: `pnpm sim --games 1000 --seed 1` gave `OK: 1000 games, 718355 actions`. The engine was not modified in this step, so the baseline stands.
- **Not done yet:** balancing, generators, bridge rule, engine integration, server storage, web picker and editor (steps C to J in `docs/MAPS_PLAN.md`).

## 2026-11-03 — Verification pass after newMapsSystem

- **Checked:** typecheck, lint, all unit tests, legacy sim (`pnpm sim --games 1000 --seed 1` = 718355 actions, identical to the pre-change baseline), map matrix (160 games, 8 styles), 30 river games with replay (all finished, all replays identical, 9 games built bridges), Chrome e2e, and a screenshot of the board.
- **Fixed (tile rendering, from my earlier change):** removed the per-tile `clipPath` (the tile PNGs are already hexagonal and `e2e` guards against clipPath), restored the stable top-to-bottom DOM order of tiles, and kept the road `stroke-width` literal `.2`. Tile spacing is unchanged (art scaled by `TILE_INSET_RATIO`, gap = road width).
- **Fixed (test infra):** `packages/maps/test/generate.test.ts` ran 75 s of synchronous work, which starved vitest's worker RPC and made `pnpm -r test` exit 1 although every test passed. Now one test per style with an event-loop yield.
- **Known, pre-existing:** 7 tests in `e2e/board-and-lifecycle.spec.ts` fail identically on commit `a882f2f` (before any of this work): lobby `GAME_NOT_STARTED` message, desktop layout, two-human setup, domestic trade (3 tests) and named seats. Not investigated.

## 2026-11-03 — Map editor and generator quality follow-up

- **Request:** Complete the map-editor and generation improvements from the supplied specification: actual terrain assets, functional map editing, distinct generation modes, meaningful quality evaluation, random-mode controls, a fixed beginner map, and deterministic regression coverage.
- **Changes:** Shared the terrain image and harbor-position rendering between game, editor, and lobby preview. Added independent number/label toggles; blank map creation; add/remove/change tile tools; coast-only, collision-aware harbor placement and editing; connected river editing that rejects segments which create regions below three tiles; live validation and starting-pair quality breakdown. Added seeded irregular erosion and random polyhex growth, revised archipelago distribution and river pathfinding, random resource counts with configurable 6/8 adjacency, fixed `BEGINR` beginner data, generator version 2 and per-style representative seed snapshots. Engine map validation now respects the saved red-token preference. Updated the map workflow E2E and Playwright server launch for the Node TS loader.
- **Verification:** Frozen-lockfile install, workspace typecheck, lint and all Vitest suites passed. The required 1,000-game legacy simulation passed (718,355 actions); the eight-style random-bot matrix passed (8 games, 5,855 actions). Focused map editor E2E passed, including scratch-map add/delete, harbor placement/editing, tile display toggles, terrain change, river extension, save/share, lobby preview and board rendering. Generation tests cover 200 seeds per style and 200 seeds at each supported player count.
- **Known gaps:** The full browser suite still has previously documented failures in `e2e/board-and-lifecycle.spec.ts` (lobby action rejection text, desktop layout, and two-human setup); the focused map workflow passes. Map quality's equal-weight composite is explicitly heuristic and advisory. The simulator matrix uses one full game per map style in this verification pass.

## 2026-11-03 — Map JSON file import and export

- **Request:** Map JSON files could not be saved from the editor.
- **Finding:** The existing save action persisted maps to SQLite and returned a share code, but there was no browser file download or JSON import action.
- **Changes:** Added a local `.json` download and schema-checked file import. Imported maps with gameplay validation errors remain editable and show their errors; they cannot be saved to the server until corrected. The existing server/share-code save flow remains available.
- **Verification:** Typecheck and lint passed; the map workflow E2E passed through JSON download, reimport, server save, share-code preview, and game-board rendering.
- **Follow-up:** Replaced direct `Response.json()` calls on map load/save/preview with explicit body parsing and HTTP diagnostics. Empty or non-JSON responses now show the status and operation in the editor. Added regression coverage for empty/non-JSON API responses and for saving/reloading the standard generated map.
- **Follow-up verification:** Workspace typecheck, lint and tests passed; both map workflow E2E cases passed, including standard-map save and reload.

## 2026-11-03 — Bot discard scheduling after a seven

- **Request:** A game with bots stopped before the user could move the robber.
- **Finding:** A seven put the game into `discard`, but the bot scheduler chose only the active turn player. When that player was human and a bot was first in the pending-discard queue, the scheduler stopped and never reached the robber phase.
- **Changes:** The server now schedules the first pending discarder during the discard phase and the active player during other phases. Saved active rooms resume using the same corrected scheduler after a server restart.
- **Verification:** Added server regression tests for discard ordering and actor selection. Workspace typecheck, lint, all tests, and the eight-style bot simulation passed (8 games, 5,855 actions).


## 2026-11-03 — Game UI build mode and development-card visibility

- **Request:** Add one build button that reveals every legal build target on the board; keep development cards visible; preserve played knights and Largest Army progress; continue the dark Civilization-inspired UI direction.
- **Work:** Added a unified build-mode toggle that shows legal road, bridge, settlement, and city placements simultaneously using the engine-provided legal action list. Kept the player's development-card hand expanded in the right-side game panel. Added each player's played-knight count and a Largest Army badge when the engine awards it. Added focused styling for build mode, award badges, and the persistent card hand.
- **Rules:** No engine rules changed. Played knights remain tracked in the engine's knightsPlayed and playedDevCards state; Largest Army remains computed by the existing engine award logic and is displayed from hasLargestArmy.
- **Verification:** Not run in this GitHub-only editing session. Run the required workspace typecheck, lint, tests, simulator, and UI E2E checks locally/CI before treating this work as verified.
- **Known limitation:** The build overlay is driven by server-authoritative legal actions. It presents currently legal placements only; unaffordable actions are not shown as selectable build targets. UI layout and visual appearance still require a browser review at desktop and laptop resolutions.

## 2026-12-04 — Repository review, bug list and web client robustness

- **Request:** Review the project (built by an earlier, weaker model), set up better agent initialisation, record all bugs, and make the UI more robust.
- **Initialisation:** Added `CLAUDE.md` (imports `AGENTS.md`; environment, checks, entry points, web-client conventions). Corrected stale statements in `AGENTS.md` (player count support), `docs/ARCHITECTURE.md` (no React, rule modules are intent) and `README.md` (Fedora packages, `start.sh`, Playwright/Chrome, reconnect).
- **Bug list:** New `docs/BUGS.md` with 14 open and 32 fixed defects across engine, server, bots, web and docs.
- **Web client:** New modules `connection.ts` (frame validation, reconnect backoff, monotonic action sequences), `ui-state.ts` (focus/text/scroll/details preserved across re-renders) and `view-helpers.ts` (incoming-offer detection, Road Building and Year of Plenty selection). `main.ts` now reconnects automatically, times out lost actions, isolates panel render failures, keeps board zoom/pan, opens the trade dialog once per new offer (also after reload), offers board-based Road Building and full Year of Plenty choice, shows a winner panel and Longest Road, supports 8 player colours, and shows a recoverable error card for unavailable rooms. "brick" is now "baksteen".
- **Server:** A replaced socket no longer detaches its seat on close; a second tab receives `SESSION_REPLACED`; a corrupt saved game no longer prevents start-up; WebSocket `maxPayload` is 64 KiB.
- **Bots:** Heuristic settlement scoring no longer produces `NaN` next to the desert.
- **Trade targets (owner request):** A new domestic offer now starts with every other player selected, bots included; players deselect recipients. The selection resets each time the trade dialog opens and after the player's own offer ends. Previously only human players were preselected and the choice persisted for the session.
- **Symbols (owner report):** Harbor badges with resource pictograms and ratios, icon counters, bank-trade icon tiles, SVG icons for the build button and award badges (`docs/BUGS.md` F34–F37).
- **Animations (owner report):** Settlements and roads shook on every update because each re-render restarted their CSS animations. Animations are now keyed per piece/roll/dialog and run once (see `docs/BUGS.md` F33).
- **Verification (this task):** Baseline before changes: typecheck passed, lint failed (2 errors), tests passed, `pnpm sim --games 1000 --seed 1` OK (718,355 actions), E2E 15/17. After changes, on Node 26.3.1 (Fedora): frozen install, `pnpm -r typecheck`, `pnpm -r lint` and `pnpm -r test` pass (maps 78, engine 76, bots 6, protocol 24, server 4, web 19); `pnpm sim --games 1000 --seed 1` OK, 718,355 actions (unchanged); `pnpm e2e` 21/21 including new tests for auto-reconnect, chat draft preservation, second-tab takeover and one-time piece animation. Typecheck and tests also pass on Node 22.23.5.

## 2026-12-04 — Bot loop fix, full-game test and stronger heuristic bot

- **Bot loop (BUGS F38, was O1):** the server bot loop yields every 32 actions and only stops when one turn exceeds 1,000 bot actions; previously it stalled after 256 actions per run.
- **Full game online:** `e2e/full-game.spec.ts` plays two scripted human seats over WebSocket plus one server bot to a winner and checks the persisted finished game (Phase 2 acceptance evidence).
- **Heuristic bot (level 2):** implemented by Codex (gpt-6-luna) in a separate worktree, reviewed and adopted with one `NaN` guard. Setup and build spots are scored by pips, resource scarcity, diversity and harbors; setup roads aim at the best free spot; build priorities city > settlement > development card > road; the robber avoids own tiles and targets the leader; discard, Year of Plenty and Monopoly choices are targeted. Independent measurement over 200 new games (seeds 70000+7i, 3 and 4 players, one heuristic seat vs random bots): 97.0% wins, previous heuristic 44.0%; slowest decision 6.7 ms. New `packages/bots/test/benchmark.test.ts` (60 games, asserts >= 40%).
- **Verification:** `pnpm -r typecheck`, `pnpm -r lint`, `pnpm -r test` (maps 78, engine 76, bots 10, protocol 24, server 6, web 19) and `pnpm e2e` 22/22 passed.

## 2026-12-04 — Long simulations, 2–8 player simulator and server performance

- **Long simulations:** `pnpm sim --games 10000 --seed 1` passed (10,000 games, 7,070,239 actions, 1,479 s). The map matrix with 20 games per style passed (`pnpm sim --map-matrix --games 20 --seed 1`: 160 games, 130,949 actions). This completes the Phase 1 10,000-game run and the 20-games-per-style map matrix.
- **Simulator player counts (BUGS F43, was O7):** implemented by Codex (gpt-5.6-terra), reviewed and adopted. `--players <n>` and `--player-matrix` cover 2–8 players; 5–8 players use a generated standard map of matching size. `pnpm sim --player-matrix --games 20 --seed 1` passed (140 games, 106,867 actions); the 1,000-game default run is unchanged (718,355 actions).
- **Finding (BUGS O15, open question):** on the 19-tile default board, which rooms use when no map is chosen, 4/20 seven-player and 5/20 eight-player random-bot games did not finish within 100,000 actions (5 and 6 players: 20/20).
- **Server and client fixes:** bank-trade ratios come from the engine view (F40), append-only SQLite action log with migration (F41), long-lived bot worker pool, about 0.4 ms per bot decision instead of about 90 ms start-up (F42), trade request cap (F39). New lumber (pine tree), wool (yarn ball) and ore (iron ingot) icons drawn after owner feedback.
- **Codex:** the owner's plan usage limit was reached during this session (available again 2027-01-03); later work was done without Codex.
- **Verification:** `pnpm -r typecheck`, `pnpm -r lint`, `pnpm -r test` (maps 78, engine 78, protocol 24, web 19, bots 10, server 15), `pnpm sim --games 1000 --seed 1` and `pnpm e2e` (22/22) passed.
