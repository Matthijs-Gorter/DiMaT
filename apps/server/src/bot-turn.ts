import type { GameState } from '@dimat/engine';

/** The actor that must decide next; a seven can require discards from players other than the active turn owner. */
export function decisionActorIndex(state: Pick<GameState, 'phase' | 'activePlayer' | 'pendingDiscards'>): number | null {
  if (state.phase === 'discard') return state.pendingDiscards[0] ?? null;
  if (state.phase === 'finished') return null;
  return state.activePlayer;
}

/**
 * Safety budget for the server's bot loop. A long chain of bot actions is normal (many bot seats,
 * setup rounds), so the loop must not stop after a fixed total; it only stops when a single turn
 * produces an implausible number of bot actions, which indicates a stuck policy.
 */
export class BotRunBudget {
  private turn: number | null = null;
  private actionsThisTurn = 0;
  private sinceYield = 0;
  constructor(readonly perTurnLimit = 1000, readonly yieldEvery = 32) {}

  /** Record one bot action taken during `turnNumber`; returns false once the per-turn limit is exceeded. */
  record(turnNumber: number): boolean {
    if (turnNumber !== this.turn) { this.turn = turnNumber; this.actionsThisTurn = 0; }
    this.actionsThisTurn++;
    this.sinceYield++;
    return this.actionsThisTurn <= this.perTurnLimit;
  }

  /** True when the loop should give the event loop a turn before continuing. */
  shouldYield(): boolean {
    if (this.sinceYield < this.yieldEvery) return false;
    this.sinceYield = 0;
    return true;
  }
}
