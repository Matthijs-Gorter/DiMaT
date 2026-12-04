@AGENTS.md

# CLAUDE.md

Claude-specific notes on top of `AGENTS.md` (imported above, it stays the shared source for all agents). Where this file and older docs disagree, trust current code and tests, then fix the stale doc.

## Language

- Reply to the owner in **Dutch**. Code, comments, identifiers, commit messages and docs stay in **English**.
- UI strings shown to players are Dutch.

## Environment

- Fedora ships Node 26 (`/usr/bin/node`); the project targets Node 22 LTS but runs on 26 (`node:sqlite`, `worker_threads`).
- `package.json` pins `packageManager: pnpm@11.25.0`; the system pnpm 10 switches to it automatically.
- E2E (`pnpm e2e`) uses Playwright with the installed Google Chrome (`channel: 'chrome'`), API on port 3010 and Vite on 5174. It starts its own server with a throwaway SQLite file in `/tmp`.
- Dev: `./start.sh` (server :3000 + Vite :5173), or `pnpm --filter @dimat/server dev` and `pnpm --filter @dimat/web dev` separately.

## Delegating to Codex (owner's standing instruction, 2026-12-04)

The owner confirmed in chat on 2026-12-04: "Je hebt volledige toestemming om codex te gebruiken zolang het binnen mijn gpt plan valt." Well-scoped tasks may go to the Codex CLI (`~/.local/bin/codex`, logged in) to save Claude tokens, and this repository's code may be sent to Codex for them, **as long as usage stays within the owner's ChatGPT plan**. If Codex reports a usage or rate limit, or a run would incur extra (pay-as-you-go/API) cost, stop delegating and do the work yourself or ask the owner.

- **Delegate:** self-contained work with a clear check, for example an open item in `docs/BUGS.md`, a new unit test, a doc update, extending `scripts/sim.ts`, or a mechanical refactor in one package.
- **Keep:** cross-cutting UI work in `apps/web/src/main.ts`, engine rule changes that need a `DECISIONS.md` judgement, anything that needs the owner's input, and debugging that needs back-and-forth.
- **How:** give Codex its own git worktree so it cannot collide with work in progress, and write a self-contained prompt (goal, files, acceptance checks, "reply in English, do not commit"):

  ```
  git worktree add ../dimat-codex -b codex/<topic>
  codex exec -C ../dimat-codex -s workspace-write -c model_reasoning_effort=medium -c model_reasoning_summary=concise -o /tmp/codex-<topic>.md "<prompt>" < /dev/null
  ```

  Always close stdin (`< /dev/null`): without it `codex exec` prints "Reading additional input from stdin..." and waits forever when run from a background shell. The default reasoning effort is `none`; use `medium` for code tasks and `high` for design work. Check the log header after a minute to confirm the run started. `model_reasoning_summary=concise` (owner's choice, 2026-12-04) writes a short summary of the model's reasoning into the log so the owner can follow along; it is not the full reasoning.

- **Verify before adopting:** read the diff, then run the full checks below in the worktree. Merge only when they pass; otherwise fix it yourself or re-prompt once. Codex output is untrusted until verified; never report Codex work as done on its word.
- Never use `--dangerously-bypass-approvals-and-sandbox`. Remove the worktree and branch when finished.

## Checks (run before claiming done)

```
pnpm -r typecheck && pnpm -r lint && pnpm -r test
pnpm sim --games 1000 --seed 1          # ~718k actions, must print OK
pnpm e2e                                # when online play or UI changed
```

Report failures verbatim. Known failing or flaky checks are tracked in `docs/BUGS.md`; do not mark them fixed unless they pass in the current task.

## Where things are

| Area | Entry point | Notes |
|---|---|---|
| Rules engine | `packages/engine/src/game.ts` | `apply`, `legalActions`, `viewFor`, `replayGame`. Pure; any change must keep `pnpm sim` and the replay tests green. |
| Default board | `packages/engine/src/board.ts` | Golden hashes in `packages/engine/test/legacy-board-golden.test.ts` pin it. Do not reorder IDs. |
| Maps | `packages/maps/src/` | `buildBoard` drops water tiles from the graph; generators are versioned by `GENERATOR_VERSION`. |
| Wire protocol | `packages/protocol/src/index.ts` | Zod schemas for client messages; `ServerMessage` is a plain TS type (not validated at runtime on the client). |
| Server | `apps/server/src/index.ts` | Starts listening on import (`void main()`), so it is not unit-testable by import; extract pure helpers (see `bot-turn.ts`). |
| Web client | `apps/web/src/main.ts` | Plain DOM + SVG, no framework. Full re-render on every server message via `render()`. Helpers live in small modules next to it (`connection.ts`, `ui-state.ts`, `discard-action.ts`, `api-json.ts`) and have Vitest tests in `apps/web/test`. |
| Map editor | `apps/web/src/map-editor.ts` | Separate page at `/maps/new`. |
| Styles | `apps/web/src/theme.css` (colour tokens), `style.css`, `game-ui.css` | Player colours: `--dimat-player-0..7`. |

## Web client conventions

- `render()` rebuilds the whole room view. State that must survive a re-render (focus, input text, scroll, open `<details>`, board zoom/pan) is captured and restored by `ui-state.ts` using stable `data-ui-key` attributes; give new inputs and scrollable panels a `data-ui-key`.
- Each panel is built inside `safePanel()`, so one broken panel shows an inline error instead of blanking the app. Keep that pattern for new panels.
- Only send actions that appear in `view.legalActions` (trade proposals/counters are the documented exception). Never compute rules in the client.
- E2E tests select by Dutch role names and by class names such as `.gx-player`, `.road-edge.legal`, `.spot.legal`, `.incoming-trade`; keep them stable or update `e2e/` in the same change.
- `main.ts` was written in a very dense one-line style. New or touched code may be formatted normally; do not reformat untouched code in unrelated commits.

## Docs to keep in sync

`docs/PROJECT_LOG.md` (dated entry per substantive change), `docs/DECISIONS.md` (assumptions), `docs/OPEN_QUESTIONS.md`, `docs/RULES_MATRIX.md` (rule → test), `docs/BUGS.md` (known defects with status). `docs/ARCHITECTURE.md` still mentions React and rule-module hooks that do not exist yet; treat it as intent, not fact.
