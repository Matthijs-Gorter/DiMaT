import { RESOURCES, type GameAction, type PlayerView, type Resource } from '@dimat/engine';

const pips:Record<number,number>={2:1,3:2,4:3,5:4,6:5,8:5,9:4,10:3,11:2,12:1};
const costs:Record<string,Partial<Record<Resource,number>>>= {
 settlement:{brick:1,lumber:1,wool:1,grain:1}, city:{grain:2,ore:3}, road:{brick:1,lumber:1}, developmentCard:{wool:1,grain:1,ore:1},
};

/** Deterministic level-two policy. Every returned action comes from the private view's legal list. */
export function chooseHeuristicAction(view:PlayerView):GameAction {
 const actions=view.legalActions.filter(a=>a.type!=='domesticTrade');if(!actions.length)throw new Error(`No legal actions for ${view.playerId}`);
 const responses=actions.filter(a=>a.type==='acceptTrade'||a.type==='declineTrade');
 if(view.tradeOffer&&responses.length){const incoming=view.tradeOffer.give,outgoing=view.tradeOffer.want;
  const gainsMissingResource=Object.entries(incoming).some(([r,n])=>(n??0)>0&&view.ownResources[r]===0);
  const givesSurplusResources=Object.entries(outgoing).every(([r,n])=>view.ownResources[r]>(n??0));
  const response=responses.find(a=>a.type===(gainsMissingResource&&givesSurplusResources?'acceptTrade':'declineTrade'));if(response)return response;
 }
 const production=Object.fromEntries(RESOURCES.map(r=>[r,0])) as Record<Resource,number>;
 for(const tile of view.board.tiles)if(tile.kind!=='desert')production[tile.kind]=(production[tile.kind]??0)+(pips[tile.number??0]??0);
 const scarcity=(r:Resource)=>1+Math.max(0,18-production[r])/9;
 const ownIndex=view.players.findIndex(p=>p.id===view.playerId);
 const spot=(vertex:number)=>{const v=view.board.vertices[vertex]!;let value=0;const kinds=new Set<Resource>();
  for(const id of v.tiles){const tile=view.board.tiles[id]!;if(tile.kind==='desert')continue;value+=(pips[tile.number??0]??0)*scarcity(tile.kind);kinds.add(tile.kind);}
  value+=kinds.size*1.5;if(v.harbor)value+=v.harbor.kind==='generic'?1.5:Math.min(4,production[v.harbor.kind]*.2);
  return value;
 };
 const leader=[...view.players].sort((a,b)=>b.visibleVictoryPoints-a.visibleVictoryPoints||a.id.localeCompare(b.id))[0]!;
 const victimValue=(tileId:number,victimId?:string)=>{if(!victimId)return 0;const player=view.players.find(p=>p.id===victimId)!;const tile=view.board.tiles[tileId]!;return (player.visibleVictoryPoints===leader.visibleVictoryPoints?4:player.visibleVictoryPoints*2)+(tile.kind!=='desert'&&tile.kind!=='water'?(pips[tile.number??0]??0)*.15:0);};
 const robberScore=(tileId:number,victimId?:string)=>{const tile=view.board.tiles[tileId]!;
  const ownPenalty=view.board.vertices.some((v,i)=>view.buildings[i]?.owner===ownIndex&&v.tiles.includes(tileId))?1000:0;
  return victimValue(tileId,victimId)+(tile.kind!=='desert'&&tile.kind!=='water'? (pips[tile.number??0]??0)*scarcity(tile.kind)*.2:0)-ownPenalty;
 };
 const missingCostScore=(r:Resource)=>{
  const hand=view.ownResources;let best=0;
  for(const cost of Object.values(costs)){const missing=Object.entries(cost).filter(([res,n])=>hand[res]<(n??0));if(missing.some(([res])=>res===r)){const total=missing.reduce((s,[,n])=>s+(n??0),0);best=Math.max(best,1/(total||1));}}
  return best*scarcity(r);
 };
 const score=(a:GameAction):number=>{
  if(a.type==='placeSettlement'||a.type==='buildSettlement')return 100+spot(a.vertex);
  if(a.type==='placeRoad'){const edge=view.board.edges[a.edge]!;const destinations=edge.vertices.filter(v=>!view.buildings[v]);return 20+Math.max(...destinations.map(v=>spot(v)),0);}
  if(a.type==='buildCity')return 120;
  if(a.type==='buyDevelopmentCard')return 80;
  if(a.type==='buildRoad'||a.type==='buildBridge'||a.type==='playRoadBuilding')return actions.some(x=>x.type==='buildSettlement')?20:55;
  if(a.type==='playKnight'||a.type==='moveRobber')return 70+robberScore(a.tile,a.victimId);
  if(a.type==='discard')return -Object.entries(a.resources).reduce((s,[r,n])=>s+(n??0)*(missingCostScore(r)+scarcity(r)),0);
  if(a.type==='playYearOfPlenty')return 60+a.resources.reduce((s,r)=>s+missingCostScore(r),0);
  if(a.type==='playMonopoly'){const holdings=view.players.filter(p=>p.id!==view.playerId).reduce((n,p)=>n+p.resourceCount,0);return 60+(production[a.resource]/Math.max(1,Object.values(production).reduce((x,y)=>x+y,0)))*holdings;}
  if(a.type==='maritimeTrade')return missingCostScore(a.receive)*4;
  if(a.type==='revealVictoryPoint')return 125;
  if(a.type==='cancelTrade')return 6;if(a.type==='endTurn')return 0;return 5;
 };
 return actions.reduce((best,a)=>score(a)>score(best)?a:best,actions[0]!);
}
