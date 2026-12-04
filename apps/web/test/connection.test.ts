import { describe, expect, it } from 'vitest';
import { FATAL_JOIN_ERRORS, nextSequence, parseServerMessage, reconnectDelay } from '../src/connection.js';

const view = { playerId: 'p0', phase: 'roll', players: [], legalActions: [], board: { tiles: [], vertices: [], edges: [] } };

describe('parseServerMessage', () => {
  it('accepts well-formed server messages', () => {
    expect(parseServerMessage(JSON.stringify({ type: 'joined', roomId: 'abcd1234', seatToken: 't', playerId: 'p0', lifecycle: 'lobby' }))?.type).toBe('joined');
    expect(parseServerMessage(JSON.stringify({ type: 'gameStarted', roomId: 'abcd1234', view }))?.type).toBe('gameStarted');
    expect(parseServerMessage(JSON.stringify({ type: 'update', patch: {}, events: [], sequence: 3 }))?.type).toBe('update');
    expect(parseServerMessage(JSON.stringify({ type: 'error', code: 'ILLEGAL_ACTION', message: 'no' }))?.type).toBe('error');
  });

  it('returns null instead of throwing for malformed frames', () => {
    expect(parseServerMessage('not json')).toBeNull();
    expect(parseServerMessage(new ArrayBuffer(4))).toBeNull();
    expect(parseServerMessage(JSON.stringify(null))).toBeNull();
    expect(parseServerMessage(JSON.stringify([1, 2]))).toBeNull();
    expect(parseServerMessage(JSON.stringify({ type: 'unknown' }))).toBeNull();
    expect(parseServerMessage(JSON.stringify({ type: 'update', patch: {}, sequence: 1 }))).toBeNull();
    expect(parseServerMessage(JSON.stringify({ type: 'gameStarted', view: { playerId: 'p0' } }))).toBeNull();
  });
});

describe('reconnectDelay', () => {
  it('grows exponentially from half a second and caps at fifteen seconds', () => {
    const mid = () => 0.5;
    expect(reconnectDelay(0, mid)).toBe(500);
    expect(reconnectDelay(1, mid)).toBe(1000);
    expect(reconnectDelay(4, mid)).toBe(8000);
    expect(reconnectDelay(5, mid)).toBe(15000);
    expect(reconnectDelay(50, mid)).toBe(15000);
  });

  it('applies at most twenty percent jitter', () => {
    expect(reconnectDelay(2, () => 0)).toBe(1600);
    expect(reconnectDelay(2, () => 1)).toBe(2400);
  });
});

describe('nextSequence', () => {
  it('uses the clock but never repeats or goes backwards', () => {
    expect(nextSequence(0, 1000)).toBe(1000);
    expect(nextSequence(1000, 1000)).toBe(1001);
    expect(nextSequence(5000, 1000)).toBe(5001);
  });
});

describe('FATAL_JOIN_ERRORS', () => {
  it('stops reconnecting for errors a retry cannot fix, but not for ordinary rejections', () => {
    expect(FATAL_JOIN_ERRORS.has('ROOM_NOT_FOUND')).toBe(true);
    expect(FATAL_JOIN_ERRORS.has('SESSION_REPLACED')).toBe(true);
    expect(FATAL_JOIN_ERRORS.has('ILLEGAL_ACTION')).toBe(false);
  });
});
