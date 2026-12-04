# DiMaT

A self-hosted, browser-based settlers-style board game for humans and bots. The working name is a placeholder. All rules and artwork will be implemented originally; do not use the official game's name or art in product UI, package names, or assets.

## Fedora development setup

Install Node.js and pnpm. The project targets Node 22 LTS; Fedora's packaged Node 26 also works (checked 2026-12-04). The system pnpm reads `packageManager` in `package.json` and switches to pnpm 11.25 by itself:

    sudo dnf install nodejs pnpm

Then from the repository root:

    pnpm install
    pnpm -r typecheck
    pnpm -r lint
    pnpm -r test

Browser tests (`pnpm e2e`) use Playwright with the installed Google Chrome (`google-chrome-stable` from Google's Fedora repository) and start their own server on ports 3010/5174.

Phase 1 provides the random-bot simulator: `pnpm sim --games 10000 --seed 1`. Choose a player count from 2 to 8 with `--players <n>` (default 4), or run the requested number of games for every count from 2 to 8 with `--player-matrix`: `pnpm sim --player-matrix --games 20 --seed 1`. Counts five through eight use a deterministic, size-appropriate generated standard map; two to four players use the default board. The map matrix runs the requested number of random-bot games for each map style: `pnpm sim --map-matrix --games 20 --seed 1`.

## Online play (Phase 2)

Install dependencies, then run `./start.sh` (starts both and stops both on Ctrl+C), or run the server and web client in separate terminals:

    pnpm install
    pnpm --filter @dimat/server dev
    pnpm --filter @dimat/web dev

Open the Vite URL (normally `http://localhost:5173`). Choose one to eight human seats and zero to seven bots, with two to eight participants total. The host is the first human seat; other humans join from the invite URL before the game starts. From the map editor, generate and inspect a map, configure the same human/bot counts, then use **Start spel** to create a room with that exact map. Bots are server-managed participants. The game server listens on port 3000 and keeps SQLite action logs in `dimat.sqlite` (override with `DIMAT_DB`). Seat tokens are stored by the browser for reconnect; after a dropped connection the client reconnects by itself with backoff. Opening the same seat in a second tab disconnects the first tab. For a container deployment, review `compose.yaml`, then run `docker compose up --build`; the web entry point is port 8080. The example systemd unit and Tailscale/firewall notes are in `deploy/README.md`.

In the build phase, the active player can use **Ruilen** to offer resource bundles to selected players. Recipients can accept, decline, or make one counter-offer; bots respond to offers directed to them. Bank and harbor trades remain immediate. Domestic-trade bundle, consent, and counter-offer details are project assumptions documented in `docs/DECISIONS.md`.

### Maps

The lobby accepts a six-character map code and displays a preview before room creation; `BEGINR` selects the fixed Beginnerskaart. Use **Map genereren of bewerken** to open the editor: generate one of eight seeded terrain styles, start from a blank map, add/remove/change tiles, edit coast harbors and connected river edges, and review validation plus advisory starting-position quality. Number tokens and terrain labels have independent visibility toggles. **Download JSON** exports a local `.json` copy, and **Importeer JSON** reloads a map file for continued editing. **Opslaan en deelcode maken** stores it on the server for sharing; a room stores the full definition in replay settings. Generator changes increment `GENERATOR_VERSION` while saved map definitions remain loadable. The map API is `POST /api/maps` and `GET /api/maps/<code>`.

### Local debug mode

Run the server with diagnostics enabled and bound to localhost:

    HOST=127.0.0.1 DEBUG=1 pnpm --filter @dimat/server dev

Run the web client as usual, then enable the **Debug** button, add `?debug=1` to a room URL, or press the backtick key. The panel shows the client view hash and compares it with the server's view hash, legal-action counts, recent server actions/events, bot status, and the last structured error. It can copy a debug bundle and download a replay JSON. The raw read-only snapshot endpoint is `http://127.0.0.1:3000/debug/rooms/<room-id>`; the web proxy also exposes `/api/debug/rooms/<room-id>`.

Server logs are structured JSON through Fastify/Pino and include room/seat/action/outcome fields for room creation, accepted and rejected actions, bot failures and lifecycle changes. `DEBUG=1` defaults the server to `127.0.0.1`; setting `HOST` to a non-local address is accepted only for a Tailscale IPv4/IPv6 address. Never expose the debug endpoint on a public interface. Debug-only server actions such as forcing dice, granting resources, or skipping setup are not implemented yet.

## Project structure

See docs/ARCHITECTURE.md, docs/RULES.md, and docs/PHASES.md. Read AGENTS.md before coding. The deterministic base-game engine supports two to eight total seats with private player views, replay, random bots, and the simulator.
