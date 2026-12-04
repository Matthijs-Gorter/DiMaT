import { describe, expect, it } from 'vitest';
import { apply, createGame, legalActions, viewFor } from '@dimat/engine';
import { chooseHeuristicAction, chooseRandomFromActions } from '../src/index.js';

function run(seed:number,seat:number):number {
 let state=createGame(seed,{playerCount:3+(seed%2)});let decision=(seed^0xa5a5a5a5)>>>0;
 for(let turn=0;state.phase!=='finished'&&turn<20000;turn++){
  const player=state.phase==='discard'?state.pendingDiscards[0]!:state.activePlayer;const id=state.players[player]!.id;
  const actions=legalActions(state,id);const view=viewFor(state,id);
  const action=player===seat?chooseHeuristicAction(view):chooseRandomFromActions(actions.filter(a=>a.type!=='domesticTrade'),decision);
  decision=(Math.imul(decision,1664525)+1013904223)>>>0;state=apply(state,action).state;
 }
 if(state.phase!=='finished'||state.winner===null)throw new Error(`Game failed to finish: seed ${seed}`);
 return state.winner;
}

describe('heuristic benchmark',()=>{
 it('wins at least 40% across 60 complete games with rotating seats',()=>{
  let wins=0;for(let i=0;i<60;i++)if(run(9001+i,i%(3+(9001+i)%2))===i%(3+(9001+i)%2))wins++;
  console.log(`Heuristic benchmark: ${wins}/60 wins (${(wins/60*100).toFixed(1)}%)`);
  expect(wins/60).toBeGreaterThanOrEqual(.4);
 },60000);
});
