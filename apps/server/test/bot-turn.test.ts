import { describe, expect, it } from 'vitest';
import { BotRunBudget, decisionActorIndex } from '../src/bot-turn.js';

describe('decisionActorIndex', () => {
  it('chooses the first player who still has to discard after a seven', () => {
    expect(decisionActorIndex({ phase: 'discard', activePlayer: 0, pendingDiscards: [2, 3] })).toBe(2);
  });

  it('returns the active player outside the discard phase', () => {
    expect(decisionActorIndex({ phase: 'robber', activePlayer: 1, pendingDiscards: [] })).toBe(1);
  });

  it('returns no actor for a finished game or an empty discard queue', () => {
    expect(decisionActorIndex({ phase: 'finished', activePlayer: 1, pendingDiscards: [] })).toBeNull();
    expect(decisionActorIndex({ phase: 'discard', activePlayer: 1, pendingDiscards: [] })).toBeNull();
  });
});

describe('BotRunBudget', () => {
  it('allows long chains across turns and only stops when one turn exceeds the limit', () => {
    const budget = new BotRunBudget(3, 100);
    for (let turn = 1; turn <= 200; turn++) for (let action = 0; action < 3; action++) expect(budget.record(turn)).toBe(true);
    expect(budget.record(201)).toBe(true);
    expect(budget.record(201)).toBe(true);
    expect(budget.record(201)).toBe(true);
    expect(budget.record(201)).toBe(false);
  });

  it('asks the loop to yield after a fixed number of actions', () => {
    const budget = new BotRunBudget(1000, 2);
    budget.record(1); expect(budget.shouldYield()).toBe(false);
    budget.record(1); expect(budget.shouldYield()).toBe(true);
    expect(budget.shouldYield()).toBe(false);
  });
});
