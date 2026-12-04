import { describe, expect, it } from 'vitest';
import type { GameAction, TradeOffer } from '@dimat/engine';
import { findYearOfPlentyAction, pendingIncomingOfferId, roadBuildingTargets, turnOrPhaseChanged } from '../src/view-helpers.js';

const offer = (overrides: Partial<TradeOffer> = {}): TradeOffer => ({ id: 4, proposerId: 'p0', give: { brick: 1 }, want: { ore: 1 }, targets: ['p1', 'p2'], declinedBy: [], ...overrides });

describe('pendingIncomingOfferId', () => {
  it('reports an open offer addressed to this player', () => {
    expect(pendingIncomingOfferId({ playerId: 'p1', tradeOffer: offer() })).toBe(4);
  });

  it('ignores own, untargeted and already declined offers', () => {
    expect(pendingIncomingOfferId({ playerId: 'p0', tradeOffer: offer() })).toBeNull();
    expect(pendingIncomingOfferId({ playerId: 'p3', tradeOffer: offer() })).toBeNull();
    expect(pendingIncomingOfferId({ playerId: 'p1', tradeOffer: offer({ declinedBy: ['p1'] }) })).toBeNull();
    expect(pendingIncomingOfferId({ playerId: 'p1', tradeOffer: null })).toBeNull();
  });
});

describe('roadBuildingTargets', () => {
  const rb = (...edges: number[]): GameAction => ({ type: 'playRoadBuilding', playerId: 'p0', edges });
  const legal: GameAction[] = [rb(1), rb(2), rb(1, 5), rb(1, 6), rb(2, 1), { type: 'endTurn', playerId: 'p0' }];

  it('offers every legal first edge and knows which ones continue to a second road', () => {
    const first = roadBuildingTargets(legal, null);
    expect(first.edges.sort()).toEqual([1, 2]);
    expect(first.hasSecondStep(1)).toBe(true);
    expect(first.actionFor(1)).toEqual(rb(1));
  });

  it('offers only second edges paired with the chosen first edge', () => {
    const second = roadBuildingTargets(legal, 1);
    expect(second.edges.sort()).toEqual([5, 6]);
    expect(second.actionFor(6)).toEqual(rb(1, 6));
    expect(second.actionFor(2)).toBeUndefined();
    expect(second.singleAction).toEqual(rb(1));
  });
});

describe('findYearOfPlentyAction', () => {
  const yop = (a: string, b: string): GameAction => ({ type: 'playYearOfPlenty', playerId: 'p0', resources: [a, b] });

  it('matches the chosen pair in either order', () => {
    const legal = [yop('brick', 'ore')];
    expect(findYearOfPlentyAction(legal, 'ore', 'brick')).toBe(legal[0]);
    expect(findYearOfPlentyAction(legal, 'brick', 'ore')).toBe(legal[0]);
  });

  it('returns undefined when the bank cannot pay the pair', () => {
    expect(findYearOfPlentyAction([yop('brick', 'ore')], 'wool', 'wool')).toBeUndefined();
  });
});

describe('turnOrPhaseChanged', () => {
  const state = { phase: 'build' as const, activePlayerId: 'p0', turnNumber: 3 };

  it('detects a new phase, turn or active player', () => {
    expect(turnOrPhaseChanged(undefined, state)).toBe(true);
    expect(turnOrPhaseChanged(state, { ...state, phase: 'roll' })).toBe(true);
    expect(turnOrPhaseChanged(state, { ...state, turnNumber: 4, activePlayerId: 'p1' })).toBe(true);
    expect(turnOrPhaseChanged(state, { ...state })).toBe(false);
  });
});
