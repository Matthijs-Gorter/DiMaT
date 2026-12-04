import type { PlayerView } from '@dimat/engine';
import type { ServerMessage } from '@dimat/protocol';

/** Join errors after which retrying with the same room and seat token cannot succeed. */
export const FATAL_JOIN_ERRORS: ReadonlySet<string> = new Set([
  'ROOM_NOT_FOUND',
  'INVALID_SEAT_TOKEN',
  'ROOM_FULL',
  'INVALID_JOIN',
  'SESSION_REPLACED',
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function isView(value: unknown): value is PlayerView {
  return isRecord(value)
    && typeof value.playerId === 'string'
    && typeof value.phase === 'string'
    && Array.isArray(value.players)
    && Array.isArray(value.legalActions)
    && isRecord(value.board)
    && Array.isArray(value.board.tiles)
    && Array.isArray(value.board.vertices)
    && Array.isArray(value.board.edges);
}

/**
 * Decode one WebSocket frame from the server. Returns null for anything that is not a
 * well-formed server message, so a malformed frame can never crash the client.
 */
export function parseServerMessage(raw: unknown): ServerMessage | null {
  if (typeof raw !== 'string') return null;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!isRecord(data) || typeof data.type !== 'string') return null;
  switch (data.type) {
    case 'joined':
      return typeof data.roomId === 'string' && typeof data.seatToken === 'string' && typeof data.playerId === 'string' && typeof data.lifecycle === 'string'
        ? data as ServerMessage : null;
    case 'gameStarted':
    case 'gameFinished':
      return isView(data.view) ? data as ServerMessage : null;
    case 'update':
      return isRecord(data.patch) && Array.isArray(data.events) && typeof data.sequence === 'number'
        ? data as ServerMessage : null;
    case 'chat':
      return typeof data.playerId === 'string' && typeof data.text === 'string' && typeof data.createdAt === 'number'
        ? data as ServerMessage : null;
    case 'room':
      return Array.isArray(data.seats) && Array.isArray(data.botStatuses) && typeof data.lifecycle === 'string'
        ? data as ServerMessage : null;
    case 'error':
      return typeof data.code === 'string' && typeof data.message === 'string' ? data as ServerMessage : null;
    default:
      return null;
  }
}

/** Exponential reconnect backoff: 0.5 s, 1 s, 2 s … capped at 15 s, with ±20 % jitter. */
export function reconnectDelay(attempt: number, random: () => number = Math.random): number {
  const base = Math.min(15_000, 500 * 2 ** Math.max(0, Math.min(attempt, 10)));
  const jitter = 0.8 + random() * 0.4;
  return Math.round(base * jitter);
}

/** Client action sequences must strictly increase per seat, even if the wall clock steps back. */
export function nextSequence(previous: number, now: number): number {
  return Math.max(Math.floor(now), previous + 1);
}
