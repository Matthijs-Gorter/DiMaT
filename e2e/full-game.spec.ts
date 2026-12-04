import { expect, test } from '@playwright/test';
import type { GameAction, PlayerView } from '../packages/engine/src/index.js';
import { chooseRandomAction } from '../packages/bots/src/index.js';

// Plays a complete game against the real server: two scripted human seats over WebSocket
// (random legal moves, like a fast human) plus one server-driven bot, until someone wins.
// This is the Phase 2 acceptance check that a mixed human/bot game finishes online.
const apiPort = Number(process.env.E2E_API_PORT ?? 3010);
const http = `http://127.0.0.1:${apiPort}`;
const wsUrl = `ws://127.0.0.1:${apiPort}/ws`;

type Message = { type: string; [key: string]: unknown };

class ScriptedSeat {
  ws!: WebSocket;
  view: PlayerView | undefined;
  lifecycle = 'lobby';
  playerId = '';
  finished = false;
  errors: string[] = [];
  actions = 0;
  private pending: number | null = null;
  private sequence = 0;
  private decisionSeed: number;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(readonly roomId: string, readonly name: string, readonly seatToken: string | undefined, seed: number) { this.decisionSeed = seed; }

  open(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(wsUrl);
      this.ws.onopen = () => this.ws.send(JSON.stringify({ type: 'join', roomId: this.roomId, seatToken: this.seatToken, displayName: this.name }));
      this.ws.onerror = () => reject(new Error(`${this.name}: socket error`));
      this.ws.onmessage = event => {
        const message = JSON.parse(String(event.data)) as Message;
        if (message.type === 'joined') { this.playerId = String(message.playerId); resolve(); }
        this.handle(message);
      };
    });
  }

  send(message: object) { this.ws.send(JSON.stringify(message)); }

  private handle(message: Message) {
    if (message.type === 'room') this.lifecycle = String(message.lifecycle);
    else if (message.type === 'gameStarted' || message.type === 'gameFinished') {
      this.view = message.view as PlayerView; this.lifecycle = message.type === 'gameFinished' ? 'finished' : 'started';
    } else if (message.type === 'update') {
      if (this.view) this.view = { ...this.view, ...(message.patch as Partial<PlayerView>) };
      if (this.pending !== null && message.clientSequence === this.pending) this.pending = null;
    } else if (message.type === 'error') {
      // Races between two humans (e.g. a trade response vs. the proposer ending the turn) are expected.
      this.errors.push(String(message.code)); this.pending = null;
      clearTimeout(this.retryTimer); this.retryTimer = setTimeout(() => this.act(), 100);
      return;
    }
    if (this.view?.winnerId || this.lifecycle === 'finished') { this.finished = true; return; }
    this.act();
  }

  private act() {
    const view = this.view;
    if (!view || this.pending !== null || this.lifecycle !== 'started' || view.winnerId || !view.legalActions.length) return;
    this.decisionSeed = (Math.imul(this.decisionSeed, 1664525) + 1013904223) >>> 0;
    const action: GameAction = chooseRandomAction(view, this.decisionSeed);
    this.pending = ++this.sequence;
    this.actions++;
    this.send({ type: 'action', sequence: this.pending, action });
  }

  close() { clearTimeout(this.retryTimer); this.ws.close(); }
}

test('two scripted humans and a server bot play a complete game to a winner', async () => {
  test.setTimeout(240_000);
  const created = await fetch(`${http}/api/rooms`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ displayName: 'Anna', humanCount: 2, botCount: 1, seed: 11 }),
  });
  expect(created.status).toBe(200);
  const room = await created.json() as { roomId: string; seatToken: string };

  const host = new ScriptedSeat(room.roomId, 'Anna', room.seatToken, 101);
  const guest = new ScriptedSeat(room.roomId, 'Bram', undefined, 202);
  await host.open();
  await guest.open();
  expect([host.playerId, guest.playerId]).toEqual(['p0', 'p1']);
  host.send({ type: 'start' });

  await expect.poll(() => host.finished && guest.finished, { timeout: 220_000, intervals: [500] }).toBe(true);

  const winner = host.view!.winnerId;
  expect(winner).toMatch(/^p[0-2]$/);
  expect(guest.view!.winnerId).toBe(winner);
  expect(host.actions + guest.actions).toBeGreaterThan(50);

  // The server persisted and finished the same game.
  const debug = await fetch(`${http}/debug/rooms/${room.roomId}`).then(response => response.json()) as { lifecycle: string; phase: string; actions: GameAction[]; players: Array<{ bot: boolean; status?: string }> };
  expect(debug.lifecycle).toBe('finished');
  expect(debug.phase).toBe('finished');
  expect(debug.actions.some(action => action.playerId === 'p2')).toBe(true);
  expect(debug.players.find(player => player.bot)?.status).not.toBe('stalled');
  host.close(); guest.close();
});
