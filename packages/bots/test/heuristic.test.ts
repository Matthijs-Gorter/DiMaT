import { describe, expect, it } from 'vitest';
import { createGame, viewFor } from '@dimat/engine';
import { chooseHeuristicAction } from '../src/index.js';

describe('heuristic bot settlement scoring',()=>{
  it('picks the most productive legal settlement even when candidates touch the desert',()=>{
    const state=createGame(3);state.phase='build';state.activePlayer=0;state.turnNumber=1;
    const player=state.players[0]!;player.resources={brick:1,lumber:1,wool:1,grain:1,ore:0};
    // Give the bot roads around the desert so some legal settlement sites border it.
    const desert=state.board.tiles[state.board.desertTile]!;
    for(const edge of desert.edges)state.roads[edge]={owner:0};
    const view=viewFor(state,'p0');
    const pips:Record<number,number>={2:1,3:2,4:3,5:4,6:5,8:5,9:4,10:3,11:2,12:1};
    const value=(vertex:number)=>view.board.vertices[vertex]!.tiles.reduce((n,id)=>n+(pips[view.board.tiles[id]!.number??0]??0),0);
    const sites=view.legalActions.filter(action=>action.type==='buildSettlement');
    expect(sites.length).toBeGreaterThan(1);
    const action=chooseHeuristicAction(view);
    expect(action.type).toBe('buildSettlement');
    const best=Math.max(...sites.map(site=>site.type==='buildSettlement'?value(site.vertex):0));
    expect(action.type==='buildSettlement'?value(action.vertex):-1).toBe(best);
  });
});
