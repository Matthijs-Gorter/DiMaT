import { describe, expect, it } from 'vitest';
import { createGame, viewFor } from '@dimat/engine';
import { chooseHeuristicAction } from '../src/index.js';

describe('heuristic bot settlement scoring',()=>{
  it('chooses the highest value setup settlement spot',()=>{
    const state=createGame(37);const view=viewFor(state,state.players[0]!.id);
    const sites=view.legalActions.filter(a=>a.type==='placeSettlement');
    const value=(vertex:number)=>view.board.vertices[vertex]!.tiles.reduce((n,id)=>n+(pips[view.board.tiles[id]!.number??0]??0),0);
    const chosen=chooseHeuristicAction(view);expect(chosen.type).toBe('placeSettlement');
    expect(chosen.type==='placeSettlement'?value(chosen.vertex):-1).toBe(Math.max(...sites.map(a=>a.type==='placeSettlement'?value(a.vertex):0)));
  });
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

const pips:Record<number,number>={2:1,3:2,4:3,5:4,6:5,8:5,9:4,10:3,11:2,12:1};

describe('heuristic robber and discard choices',()=>{
  it('avoids own production and targets the visible leader',()=>{
    const state=createGame(41);state.phase='robber';state.activePlayer=0;state.robberTile=state.board.desertTile;
    const ownVertex=state.board.vertices.find(v=>v.tiles.some(id=>state.board.tiles[id]!.kind!=='desert'))!;
    state.buildings[ownVertex.id]={owner:0,kind:'settlement'};
    const leaderVertex=state.board.vertices.find(v=>v.id!==ownVertex.id&&v.tiles.some(id=>!ownVertex.tiles.includes(id)&&state.board.tiles[id]!.kind!=='desert'))!;
    state.buildings[leaderVertex.id]={owner:1,kind:'city'};state.players[1]!.revealedVictoryPoints=3;
    state.players[1]!.resources.brick=1;
    const view=viewFor(state,'p0');const chosen=chooseHeuristicAction(view);
    expect(chosen.type).toBe('moveRobber');if(chosen.type==='moveRobber'){
      expect(ownVertex.tiles).not.toContain(chosen.tile);expect(view.board.tiles[chosen.tile]!.vertices).toContain(leaderVertex.id);expect(chosen.victimId).toBe('p1');
    }
  });
  it('discards the least useful cards while preserving the cheapest affordable build',()=>{
    const state=createGame(53);state.phase='discard';state.pendingDiscards=[0];
    state.players[0]!.resources={brick:2,lumber:2,wool:2,grain:2,ore:0};
    const view=viewFor(state,'p0');const chosen=chooseHeuristicAction(view);
    expect(chosen.type).toBe('discard');if(chosen.type==='discard'){
      expect((view.ownResources.brick-(chosen.resources.brick??0))+(view.ownResources.lumber-(chosen.resources.lumber??0))).toBeGreaterThanOrEqual(1);
      expect((view.ownResources.wool-(chosen.resources.wool??0))+(view.ownResources.grain-(chosen.resources.grain??0))).toBeGreaterThanOrEqual(1);
    }
  });
});
