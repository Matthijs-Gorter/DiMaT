import type { GameAction, PlayerView, Resource } from '@dimat/engine';

type RoadBuildingAction = Extract<GameAction, { type: 'playRoadBuilding' }>;
type YearOfPlentyAction = Extract<GameAction, { type: 'playYearOfPlenty' }>;

/** The id of an open offer this player still has to answer, or null. */
export function pendingIncomingOfferId(view: Pick<PlayerView, 'playerId' | 'tradeOffer'>): number | null {
  const offer = view.tradeOffer;
  if (!offer || offer.proposerId === view.playerId) return null;
  if (!offer.targets.includes(view.playerId) || offer.declinedBy.includes(view.playerId)) return null;
  return offer.id;
}

/**
 * Board targets for the Road Building card. Without a first edge chosen, every legal first edge
 * is offered; once one is chosen, only second edges that the engine lists together with it.
 */
export function roadBuildingTargets(legal: readonly GameAction[], first: number | null): {
  edges: number[];
  singleAction: RoadBuildingAction | undefined;
  actionFor: (edge: number) => RoadBuildingAction | undefined;
  hasSecondStep: (edge: number) => boolean;
} {
  const actions = legal.filter((action): action is RoadBuildingAction => action.type === 'playRoadBuilding');
  const single = (edge: number) => actions.find(action => action.edges.length === 1 && action.edges[0] === edge);
  const pair = (a: number, b: number) => actions.find(action => action.edges.length === 2 && action.edges[0] === a && action.edges[1] === b);
  if (first === null) {
    const edges = [...new Set(actions.map(action => action.edges[0]!))];
    return {
      edges,
      singleAction: undefined,
      actionFor: single,
      hasSecondStep: edge => actions.some(action => action.edges.length === 2 && action.edges[0] === edge),
    };
  }
  const edges = [...new Set(actions.filter(action => action.edges.length === 2 && action.edges[0] === first).map(action => action.edges[1]!))];
  return { edges, singleAction: single(first), actionFor: edge => pair(first, edge), hasSecondStep: () => false };
}

/** Year of Plenty actions are listed for both orders; match the chosen pair in either order. */
export function findYearOfPlentyAction(legal: readonly GameAction[], first: Resource, second: Resource): YearOfPlentyAction | undefined {
  return legal.find((action): action is YearOfPlentyAction => action.type === 'playYearOfPlenty'
    && ((action.resources[0] === first && action.resources[1] === second) || (action.resources[0] === second && action.resources[1] === first)));
}

/** True when a server update moved the game to another turn or phase, which invalidates local selection modes. */
export function turnOrPhaseChanged(before: Pick<PlayerView, 'phase' | 'activePlayerId' | 'turnNumber'> | undefined, after: Pick<PlayerView, 'phase' | 'activePlayerId' | 'turnNumber'>): boolean {
  return !before || before.phase !== after.phase || before.activePlayerId !== after.activePlayerId || before.turnNumber !== after.turnNumber;
}
