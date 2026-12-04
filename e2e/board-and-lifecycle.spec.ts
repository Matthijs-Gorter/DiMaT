import { expect, test, type Browser, type Page } from '@playwright/test';

async function createTwoHumansAndBot(browser:Browser){
  const hostContext=await browser.newContext();const guestContext=await browser.newContext();
  const host=await hostContext.newPage();const guest=await guestContext.newPage();
  await host.route('**/api/rooms',async route=>{const body=route.request().postDataJSON() as Record<string,unknown>;await route.continue({postData:JSON.stringify({...body,seed:6})});});
  await host.goto('/');await host.getByPlaceholder('Je naam').fill('Host');await host.getByRole('button',{name:'Nieuwe kamer'}).click();
  await expect(host).toHaveURL(/\/play\/[a-f0-9]+/);const invite=host.url();
  await guest.goto(invite);await guest.getByPlaceholder('Je naam').fill('Guest');await guest.getByRole('button',{name:'Deelnemen aan kamer'}).click();
  await expect(host.getByText('Guest')).toBeVisible();
  return {hostContext,guestContext,host,guest};
}

test('solo rooms can be created with the configured bot seats',async({browser})=>{
  const host=await browser.newPage();
  await host.goto('/');
  await host.getByPlaceholder('Je naam').fill('Solo');
  await expect(host.getByLabel('Aantal bots').locator('option')).toHaveCount(7);
  await host.getByRole('button',{name:'Meer menselijke spelers'}).click();
  await expect(host.getByLabel('Aantal bots').locator('option')).toHaveCount(6);
  await host.getByRole('button',{name:'Meer menselijke spelers'}).click();
  await expect(host.getByLabel('Aantal bots').locator('option')).toHaveCount(5);
  await host.getByRole('button',{name:'Minder menselijke spelers'}).click();
  await host.getByRole('button',{name:'Minder menselijke spelers'}).click();
  await host.getByRole('button',{name:'Minder menselijke spelers'}).click();
  await expect(host.getByLabel('Aantal bots').locator('option')).toHaveCount(7);
  await host.getByLabel('Aantal bots').selectOption('2');
  await expect(host.getByText('1 menselijke speler en 2 bots · 3 / 8 spelers')).toBeVisible();
  await host.getByRole('button',{name:'Nieuwe kamer'}).click();
  await expect(host).toHaveURL(/\/play\/[a-f0-9]+/);
  await expect(host.getByText('Bot 1 · bot')).toBeVisible();
  await expect(host.getByText('Bot 2 · bot')).toBeVisible();
  await expect(host.getByRole('button',{name:'Start spel'})).toBeEnabled();
  await host.getByRole('button',{name:'Start spel'}).click();
  await expect(host.locator('.gx-player')).toHaveCount(3);
  await host.context().close();
});

test('game board fills the viewport behind floating sidebars at desktop and mobile sizes',async({browser})=>{
  const page=await browser.newPage();
  await page.goto('/');
  await page.getByPlaceholder('Je naam').fill('Layout');
  await page.getByLabel('Aantal menselijke spelers').selectOption('1');
  await page.getByRole('button',{name:'Nieuwe kamer'}).click();
  await page.getByRole('button',{name:'Start spel'}).click();
  await expect(page.locator('.gx-board')).toBeVisible();

  for(const viewport of [{width:1440,height:900},{width:900,height:700},{width:390,height:844},{width:320,height:640}]){
    await page.setViewportSize(viewport);
    const layout=await page.evaluate(()=>{
      const rect=(selector:string)=>{const box=document.querySelector(selector)?.getBoundingClientRect();if(!box)throw new Error(`Missing layout element: ${selector}`);return{x:box.x,y:box.y,right:box.right,bottom:box.bottom,width:box.width,height:box.height};};
      return{
        viewport:{width:window.innerWidth,height:window.innerHeight,scrollWidth:document.documentElement.scrollWidth},
        header:rect('.gx-header'),main:rect('.gx-main'),board:rect('.gx-board'),svg:rect('.gx-board .board'),
        left:rect('.gx-side-left'),right:rect('.gx-side-right'),hud:rect('.gx-hud'),controls:rect('.board-controls'),
        hudPosition:getComputedStyle(document.querySelector('.gx-hud')!).position
      };
    });
    expect(layout.viewport.scrollWidth).toBeLessThanOrEqual(viewport.width);
    expect(layout.main.width).toBe(viewport.width);
    expect(layout.board.x).toBe(layout.main.x);
    expect(layout.board.width).toBe(layout.main.width);
    expect(layout.svg.width).toBe(layout.main.width);
    expect(layout.svg.height).toBe(layout.main.height);
    expect(layout.left.y).toBeGreaterThanOrEqual(layout.header.bottom);
    expect(layout.right.y).toBe(layout.left.y);
    expect(layout.left.bottom).toBeLessThanOrEqual(layout.hud.y);
    expect(layout.right.bottom).toBeLessThanOrEqual(layout.hud.y);
    expect(layout.hudPosition).toBe('fixed');
    expect(layout.hud.x).toBe(0);
    expect(layout.hud.width).toBe(viewport.width);
    expect(layout.hud.bottom).toBe(viewport.height);
    expect(layout.controls.x).toBeGreaterThanOrEqual(layout.main.x);
    expect(layout.controls.right).toBeLessThanOrEqual(layout.main.right);
  }
  const bar=page.locator('.gx-hud'),before=await bar.boundingBox();
  await page.getByRole('button',{name:'Inzoomen'}).click({force:true});
  const after=await bar.boundingBox();
  expect(after).toEqual(before);
  await page.context().close();
});

test('player sidebar shows turn, public counters and live board piece totals',async({browser})=>{
  const page=await browser.newPage();
  await page.goto('/');
  await page.getByPlaceholder('Je naam').fill('Solo');
  await page.getByLabel('Aantal menselijke spelers').selectOption('1');
  await page.getByRole('button',{name:'Nieuwe kamer'}).click();
  await page.getByRole('button',{name:'Start spel'}).click();

  const player=page.locator('.gx-player[data-player-id="p0"]');
  await expect(player).toContainText('Solo (jij)');
  await expect(player.locator('.gx-player-avatar')).toHaveText('S');
  await expect(player.locator('.gx-player-turn')).toHaveText('Aan zet');
  await expect(player.getByLabel('Overwinningspunten: 0')).toBeVisible();
  await expect(player.getByLabel('Grondstofkaarten: 0')).toBeVisible();
  await expect(player.getByLabel('Ontwikkelingskaarten: 0')).toBeVisible();

  await page.locator('.legal-vertex').first().click({force:true});
  await expect(player).toHaveAttribute('data-settlements','1');
  await expect(player.getByLabel('Nederzettingen op bord: 1')).toBeVisible();
  await page.locator('.road-edge').first().click({force:true});
  await expect(player).toHaveAttribute('data-roads','1');
  await expect(player.getByLabel('Wegen op bord: 1')).toBeVisible();
  await page.context().close();
});

async function clickBoardTarget(page:Page,selector:string){
  const target=page.locator(selector).first();await expect(target).toBeVisible();const bounds=await target.boundingBox();if(!bounds)throw new Error(`Board target is not visible: ${selector}`);
  await page.mouse.click(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
}

async function reachHostBuildPhase(host:Page,guest:Page){
  await host.getByRole('button',{name:'Start spel'}).click();
  for(let step=0;step<40;step++){
    const phase=await host.locator('.gx-main').getAttribute('data-game-phase');if(phase==='roll')break;
    const active=await host.locator('.gx-player.active').textContent();if(!active)continue;
    if(active.includes('Bot 1')){await expect.poll(async()=>!(await host.locator('.gx-player.active').textContent())?.includes('Bot 1'),{timeout:10000}).toBe(true);continue;}
    const page=active.includes('Host')?host:guest;
    if(phase==='setupSettlement'){await clickBoardTarget(page,'.spot.legal');await expect(page.locator('.gx-main')).toHaveAttribute('data-game-phase','setupRoad');}
    if((await page.locator('.gx-main').getAttribute('data-game-phase'))==='setupRoad'){await clickBoardTarget(page,'.road-edge.legal');await expect(page.locator('.gx-main')).not.toHaveAttribute('data-game-phase','setupRoad',{timeout:5000});}
  }
  await expect(host.locator('.gx-main')).toHaveAttribute('data-game-phase','roll');
  await host.getByRole('button',{name:'Gooi de dobbelstenen'}).click();
  await expect.poll(async()=>await host.locator('.gx-main').getAttribute('data-game-phase')).toMatch(/^(robber|build)$/);
  if((await host.locator('.gx-main').getAttribute('data-game-phase'))==='robber')await clickBoardTarget(host,'.legal-tile[data-victim-count="0"]');
  await expect(host.locator('.gx-main')).toHaveAttribute('data-game-phase','build');
}

async function readHand(page:Page){return page.locator('.gx-hud .gx-slot').evaluateAll(cells=>Object.fromEntries(cells.map(cell=>[
  (cell as HTMLElement).dataset.resource,Number(cell.querySelector('.gx-slot-count')?.textContent)
])));}

async function tradeablePair(host:Page,guest:Page){
  const hostHand=await readHand(host) as Record<string,number>,guestHand=await readHand(guest) as Record<string,number>;
  const give=Object.keys(hostHand).find(resource=>hostHand[resource]!>0&&Object.keys(guestHand).some(want=>want!==resource&&guestHand[want]!>0));
  const want=Object.keys(guestHand).find(resource=>resource!==give&&guestHand[resource]!>0);
  if(!give||!want)throw new Error(`No compatible trade resources: host=${JSON.stringify(hostHand)} guest=${JSON.stringify(guestHand)}`);
  return {give,want,hostHand,guestHand};
}

async function makeHumanTradeOffer(host:Page,guest:Page){
  await host.getByRole('button',{name:'Ruilen'}).click();
  const pair=await tradeablePair(host,guest);
  const resourceName=(resource:string)=>({brick:'baksteen',lumber:'hout',wool:'wol',grain:'graan',ore:'erts'} as Record<string,string>)[resource]!;
  await host.getByRole('button',{name:`Meer ${resourceName(pair.give)} geven`}).click();
  await host.getByRole('button',{name:`Meer ${resourceName(pair.want)} vragen`}).click();
  // Every other player is selected by default; the host deselects the bot.
  await expect(host.getByLabel('Aanbieden aan Guest')).toBeChecked();
  await expect(host.getByLabel('Aanbieden aan Bot 1')).toBeChecked();
  await host.getByLabel('Aanbieden aan Bot 1').uncheck();
  await host.getByRole('button',{name:'Bied ruil aan'}).click();
  return pair;
}

test('lobby does not expose action submission before the server starts the game',async({browser})=>{
  const {host,hostContext,guestContext}=await createTwoHumansAndBot(browser);
  await expect(host.locator('.actions')).toBeHidden();
  await host.evaluate(()=>{(window as Window&{dimatSend?:WebSocket}).dimatSend?.send(JSON.stringify({type:'action',sequence:1,action:{type:'placeSettlement',playerId:'p0',vertex:0}}));});
  await expect(host.locator('.gx-notice')).toContainText('Het spel is nog niet gestart.');
  await guestContext.close();await hostContext.close();
});

test('setup roads have direct legal edge hit targets on the board',async({browser})=>{
  const {host,hostContext,guestContext}=await createTwoHumansAndBot(browser);
  await host.setViewportSize({width:1024,height:768});
  await host.getByRole('button',{name:'Start spel'}).click();
  await expect(host.locator('.terrain-art')).toHaveCount(19);
  const tileGeometry=await host.locator('.terrain-art').evaluateAll(async images=>Promise.all(images.map(async image=>{
    const bitmap=await createImageBitmap(await (await fetch(image.getAttribute('href')!)).blob());
    return {clipPath:image.getAttribute('clip-path'),preserve:image.getAttribute('preserveAspectRatio'),width:Number(image.getAttribute('width')),height:Number(image.getAttribute('height')),natural:bitmap.width/bitmap.height,transform:image.getAttribute('transform')};
  })));
  expect(tileGeometry).toHaveLength(19);
  await expect(host.locator('.board clipPath')).toHaveCount(0);
  for(const geometry of tileGeometry){expect(geometry.clipPath).toBeNull();expect(geometry.preserve).toBe('xMidYMid meet');expect(geometry.width/geometry.height).toBeCloseTo(geometry.natural,5);expect(geometry.transform).toBeNull();}
  const tileStyle=await host.locator('.hex').first().evaluate(tile=>({stroke:getComputedStyle(tile).stroke,label:getComputedStyle(tile.ownerDocument.querySelector('.number-label')!).fontSize}));
  expect(tileStyle.stroke).toBe('none');
  expect(Number.parseFloat(tileStyle.label)).toBeCloseTo(.34,5);
  await expect(host.locator('.number-token').first()).toHaveAttribute('r','.6');
  await expect(host.locator('.beach-rim')).toHaveCount(0);
  await expect(host.locator('.harbor-marker')).toHaveCount(9);
  await expect(host.locator('.harbor-marker').first()).toHaveAttribute('r','0.45');
  const harborGeometry=await host.locator('.harbor').evaluateAll(groups=>groups.map(group=>{
    const connectors=[...group.querySelectorAll<SVGLineElement>('.harbor-connector')],marker=group.querySelector<SVGCircleElement>('.harbor-marker')!;
    return {edge:group.getAttribute('data-edge'),connectors:connectors.map(connector=>({vertex:connector.dataset.vertex,start:[connector.x1.baseVal.value,connector.y1.baseVal.value],endpoint:[connector.x2.baseVal.value,connector.y2.baseVal.value]})),center:[marker.cx.baseVal.value,marker.cy.baseVal.value],radius:marker.r.baseVal.value};
  }));
  expect(harborGeometry).toHaveLength(9);
  const legalVertices=await host.locator('.spot.legal').evaluateAll(spots=>spots.map(spot=>{const circle=spot as SVGCircleElement;return [circle.cx.baseVal.value,circle.cy.baseVal.value];}));
  for(const harbor of harborGeometry){expect(harbor.edge).not.toBeNull();expect(harbor.connectors).toHaveLength(2);expect(harbor.radius).toBeCloseTo(.45,5);const endpoints=new Set<string>();for(const connector of harbor.connectors){expect(connector.vertex).not.toBeNull();expect(legalVertices.some(([vertexX,vertexY])=>Math.abs(vertexX!-connector.start[0]!)<1e-4&&Math.abs(vertexY!-connector.start[1]!)<1e-4)).toBe(true);expect(Math.abs(Math.hypot(connector.endpoint[0]!-harbor.center[0]!,connector.endpoint[1]!-harbor.center[1]!)-harbor.radius)).toBeLessThan(1e-4);endpoints.add(connector.endpoint.join(','));}expect(endpoints.size).toBe(2);}
  const tileImages=await host.locator('.terrain-art').evaluateAll(images=>images.map(image=>({kind:image.getAttribute('data-kind'),path:image.getAttribute('href')})));
  const tileAssets:Record<string,string>={brick:'/tiles/brick.png',lumber:'/tiles/hout.png',wool:'/tiles/schaap.png',grain:'/tiles/graan.png',ore:'/tiles/erts.png',desert:'/tiles/woestijn.png'};
  for(const image of tileImages)expect(image.path).toBe(tileAssets[image.kind??'']);
  const assetResponses=await host.evaluate(async paths=>Promise.all([...new Set(paths)].map(async path=>(await fetch(path)).ok)),tileImages.map(image=>image.path!));
  expect(assetResponses.every(Boolean)).toBe(true);
  await expect(host.locator('.spot.legal')).toHaveCount(54,{timeout:5000});
  await clickBoardTarget(host,'.spot.legal');
  await expect(host.locator('.gx-event-list')).toContainText('plaatste een nederzetting');
  await expect(host.locator('.road-edge.legal')).toHaveCount(3);
  await clickBoardTarget(host,'.road-edge.legal');
  await expect(host.locator('.road-edge.legal')).toHaveCount(0,{timeout:5000});
  await expect(host.locator('.road-piece')).toHaveCount(1);
  await expect(host.locator('.road-piece').first()).toHaveAttribute('stroke-width','.2');
  const boardBounds=await host.locator('.board').boundingBox();expect(boardBounds).not.toBeNull();
  const initialViewBox=(await host.locator('.board').getAttribute('viewBox'))!.split(' ').map(Number);
  await host.mouse.move(boardBounds!.x+8,boardBounds!.y+8);await host.mouse.down();await host.mouse.move(boardBounds!.x+308,boardBounds!.y+8);await host.mouse.up();
  const pannedViewBox=(await host.locator('.board').getAttribute('viewBox'))!.split(' ').map(Number);
  expect(pannedViewBox[0]).toBeLessThan(initialViewBox[0]!);
  expect(Math.abs(pannedViewBox[0]!-initialViewBox[0]!)).toBeLessThan(initialViewBox[2]!);
  expect(pannedViewBox[1]).toBeCloseTo(initialViewBox[1]!,5);
  const originalViewBox=await host.locator('.board').getAttribute('viewBox');await host.getByRole('button',{name:'Inzoomen'}).click();await expect(host.locator('.board')).not.toHaveAttribute('viewBox',originalViewBox??'');await host.getByRole('button',{name:'Hercentreer'}).click();
  await guestContext.close();await hostContext.close();
});

test('desktop game layout fits common laptop and desktop viewports',async({browser})=>{
  const {host,hostContext,guestContext}=await createTwoHumansAndBot(browser);
  await host.getByRole('button',{name:'Start spel'}).click();
  await expect(host.locator('.board')).toBeVisible();
  const viewports=[{width:1920,height:1080},{width:1440,height:900},{width:1280,height:800},{width:1024,height:768}];
  for(const [index,viewport] of viewports.entries()){
    await host.setViewportSize(viewport);
    await host.evaluate(theme=>{document.documentElement.dataset.theme=theme;},index%2?'dark':'light');
    const layout=await host.evaluate(()=>{
      const board=document.querySelector<HTMLElement>('.boardcard')!.getBoundingClientRect();
      const bottomBar=document.querySelector<HTMLElement>('.gx-hud')!.getBoundingClientRect();
      const leftSidebar=document.querySelector<HTMLElement>('.gx-side-left')!.getBoundingClientRect();
      const sidebar=document.querySelector<HTMLElement>('.gx-side-right')!.getBoundingClientRect();
      const svg=document.querySelector<SVGSVGElement>('.board')!.getBoundingClientRect();
      const bankColumns=getComputedStyle(document.querySelector<HTMLElement>('.gx-bank')!).gridTemplateColumns.split(' ').length;
      return {viewportWidth:window.innerWidth,scrollWidth:document.documentElement.scrollWidth,viewportHeight:window.innerHeight,scrollHeight:document.documentElement.scrollHeight,leftSidebar:{left:leftSidebar.left,right:leftSidebar.right,bottom:leftSidebar.bottom},board:{left:board.left,right:board.right,bottom:board.bottom,width:board.width},bottomBar:{top:bottomBar.top},sidebar:{left:sidebar.left,right:sidebar.right,bottom:sidebar.bottom},svg:{width:svg.width,height:svg.height},bankColumns};
    });
    expect(layout.scrollWidth,`horizontal overflow at ${viewport.width}x${viewport.height}`).toBeLessThanOrEqual(layout.viewportWidth);
    expect(layout.scrollHeight,`vertical overflow at ${viewport.width}x${viewport.height}`).toBeLessThanOrEqual(layout.viewportHeight+1);
    expect(layout.leftSidebar.left).toBeGreaterThanOrEqual(0);
    expect(layout.leftSidebar.right).toBeLessThanOrEqual(layout.viewportWidth);
    expect(layout.sidebar.left).toBeGreaterThanOrEqual(0);
    expect(layout.sidebar.right).toBeLessThanOrEqual(layout.viewportWidth);
    expect(layout.leftSidebar.bottom).toBeLessThanOrEqual(layout.bottomBar.top);
    expect(layout.sidebar.bottom).toBeLessThanOrEqual(layout.bottomBar.top);
    expect(layout.bankColumns,`bank items should wrap into three columns at ${viewport.width}x${viewport.height}`).toBe(3);
    expect(layout.svg.width,`board width at ${viewport.width}x${viewport.height}: ${JSON.stringify(layout)}`).toBeGreaterThan(250);
    expect(layout.svg.height,`board height at ${viewport.width}x${viewport.height}: ${JSON.stringify(layout)}`).toBeGreaterThan(250);
  }
  await expect(host.locator('.gx-side-left .gx-player')).toHaveCount(3);
  await expect(host.locator('.gx-side-left .gx-stat-resources')).toHaveCount(3);
  await expect(host.locator('.gx-side-left .gx-player').first()).not.toContainText(/grondstofkaarten|ontwikkelingskaarten/);
  await expect(host.locator('.gx-side-right .gx-events .gx-title')).toHaveText('Gebeurtenissen');
  await guestContext.close();await hostContext.close();
});

test('both humans complete the full setup on the board and roll to begin play',async({browser})=>{
  const {host,hostContext,guest,guestContext}=await createTwoHumansAndBot(browser);await host.getByRole('button',{name:'Start spel'}).click();
  for(let step=0;step<40;step++){
    const phase=await host.locator('.gx-main').getAttribute('data-game-phase');if(phase==='roll')break;
    const active=await host.locator('.gx-player.active').textContent();if(!active)continue;
    if(active.includes('Bot 1')){await expect.poll(async()=>!(await host.locator('.gx-player.active').textContent())?.includes('Bot 1'),{timeout:10000}).toBe(true);continue;}
    const page=active.includes('Host')?host:guest;
    if(phase==='setupSettlement'){await clickBoardTarget(page,'.spot.legal');await expect(page.locator('.gx-main')).toHaveAttribute('data-game-phase','setupRoad');}
    if((await page.locator('.gx-main').getAttribute('data-game-phase'))==='setupRoad'){await clickBoardTarget(page,'.road-edge.legal');await expect(page.locator('.gx-main')).not.toHaveAttribute('data-game-phase','setupRoad',{timeout:5000});}
  }
  await expect(host.locator('.gx-main')).toHaveAttribute('data-game-phase','roll');await expect(host.locator('.gx-player.active')).toContainText('Host');
  await host.setViewportSize({width:1024,height:768});
  const bankTotal=await host.locator('.gx-bank .gx-slot-count').evaluateAll(nodes=>nodes.reduce((sum,node)=>sum+Number(node.textContent),0));expect(bankTotal).toBeLessThan(95);
  await host.getByRole('button',{name:'Gooi de dobbelstenen'}).click();await expect.poll(async()=>await host.locator('.gx-main').getAttribute('data-game-phase')).toMatch(/^(robber|build)$/);if((await host.locator('.gx-main').getAttribute('data-game-phase'))==='robber'){await clickBoardTarget(host,'.legal-tile');if(await host.locator('.victim-picker').count())await host.locator('.victim-picker button').first().click();}await expect(host.locator('.gx-main')).toHaveAttribute('data-game-phase','build');
  await host.locator('.gx-build-toggle').click();await expect(host.locator('.road-edge.legal').first()).toBeVisible();await clickBoardTarget(host,'.road-edge.legal');await expect(host.locator('.road-piece')).toHaveCount(7);
  await guestContext.close();await hostContext.close();
});

test('players offer and accept a domestic trade and both hands update',async({browser})=>{
  const {host,guest,hostContext,guestContext}=await createTwoHumansAndBot(browser);
  await reachHostBuildPhase(host,guest);
  const pair=await makeHumanTradeOffer(host,guest);
  await expect(host.getByRole('dialog',{name:'Ruilen'})).toBeVisible();
  await expect(guest.locator('.incoming-trade')).toContainText('Ruilvoorstel');
  await guest.getByRole('button',{name:'Accepteren'}).click();
  await expect(host.locator('.open-trade-offer')).toHaveCount(0);
  await expect.poll(async()=>{const hand=await readHand(guest);return [hand[pair.give],hand[pair.want]];}).toEqual([pair.guestHand[pair.give]!+1,pair.guestHand[pair.want]!-1]);
  const hostAfter=await tradeablePair(host,guest);
  expect(hostAfter.hostHand[pair.give]).toBe(pair.hostHand[pair.give]!-1);
  expect(hostAfter.hostHand[pair.want]).toBe(pair.hostHand[pair.want]!+1);
  expect(hostAfter.guestHand[pair.give]).toBe(pair.guestHand[pair.give]!+1);
  expect(hostAfter.guestHand[pair.want]).toBe(pair.guestHand[pair.want]!-1);
  await expect(host.locator('.gx-event-list li').first()).toContainText('ruilde met Guest');
  await expect(host.getByRole('dialog',{name:'Ruilen'})).toBeVisible();
  await guestContext.close();await hostContext.close();
});

test('a trade recipient can decline an offer',async({browser})=>{
  const {host,guest,hostContext,guestContext}=await createTwoHumansAndBot(browser);
  await reachHostBuildPhase(host,guest);await makeHumanTradeOffer(host,guest);
  await guest.getByRole('button',{name:'Afwijzen'}).click();
  await expect(host.locator('.open-trade-offer')).toContainText('Afgewezen door: Guest');
  await expect(host.locator('.gx-event-list li').first()).toContainText('wees een ruilvoorstel af');
  await guestContext.close();await hostContext.close();
});

test('a human can reconnect while a targeted trade offer remains open',async({browser})=>{
  const {host,guest,hostContext,guestContext}=await createTwoHumansAndBot(browser);
  await reachHostBuildPhase(host,guest);await makeHumanTradeOffer(host,guest);
  await guest.reload();
  await expect(guest.locator('.incoming-trade')).toContainText('Ruilvoorstel');
  await expect(guest.locator('.incoming-trade')).toContainText('Host');
  await guestContext.close();await hostContext.close();
});

test('both browser contexts receive their own named seat and server-started game',async({browser})=>{
  const {host,guest,hostContext,guestContext}=await createTwoHumansAndBot(browser);
  await expect(host.getByRole('button',{name:'Start spel'})).toBeEnabled();
  await host.getByRole('button',{name:'Start spel'}).click();
  await expect(host.locator('[data-game-lifecycle="started"]')).toBeVisible();
  await expect(guest.locator('[data-game-lifecycle="started"]')).toBeVisible();
  await expect(host.locator('.gx-player[data-player-id="p0"]')).toContainText('Host (jij)');await expect(guest.locator('.gx-player[data-player-id="p1"]')).toContainText('Guest (jij)');
  await expect(host.getByText('25 ontwikkelingskaarten over')).toBeVisible();
  await expect(host.locator('.gx-bank .gx-slot')).toHaveCount(5);
  await expect(host.locator('.gx-hud .gx-slot-name').nth(0)).toHaveText('hout');
  await expect(host.locator('.gx-hud .gx-slot-name').nth(1)).toHaveText('baksteen');
  await expect(host.locator('.gx-hud .gx-slot-name').nth(2)).toHaveText('wol');
  await expect(host.locator('.gx-hud .gx-slot-name').nth(3)).toHaveText('graan');
  await expect(host.locator('.gx-hud .gx-slot-name').nth(4)).toHaveText('erts');
  await guest.reload();await expect(guest.locator('[data-game-lifecycle="started"]')).toBeVisible();
  await guest.locator('.chat-form input').fill('Hoi!');await guest.locator('.chat-form button').click();await expect(host.getByText('Guest: Hoi!')).toBeVisible();
  await host.getByRole('button',{name:'Debug',exact:true}).click();await host.locator('.debug-actions>summary').click();await expect(host.getByRole('button',{name:'Kopieer debugbundel'})).toBeVisible();await expect(host.getByRole('button',{name:'Download replay'})).toBeVisible();await expect(host.locator('.debug-json').first()).toContainText('"viewHashMatches": true');
  await guestContext.close();await hostContext.close();
});

test('the client reconnects by itself after the connection drops and keeps receiving updates',async({browser})=>{
  const {host,guest,hostContext,guestContext}=await createTwoHumansAndBot(browser);
  await host.getByRole('button',{name:'Start spel'}).click();
  await expect(guest.locator('[data-game-lifecycle="started"]')).toBeVisible();
  await guest.evaluate(()=>(window as unknown as {dimatSend:WebSocket}).dimatSend.close());
  await expect(guest.locator('.gx-notice')).toContainText('Weer verbonden',{timeout:10000});
  await expect(guest.locator('.gx-header .connection-indicator')).toHaveText('Verbonden');
  await clickBoardTarget(host,'.spot.legal');
  await expect(guest.locator('.building-piece')).toHaveCount(1);
  await guestContext.close();await hostContext.close();
});

test('a half-typed chat message survives incoming game updates',async({browser})=>{
  const {host,guest,hostContext,guestContext}=await createTwoHumansAndBot(browser);
  await host.getByRole('button',{name:'Start spel'}).click();
  await expect(guest.locator('[data-game-lifecycle="started"]')).toBeVisible();
  const input=guest.getByLabel('Chatbericht');
  await input.click();await input.pressSequentially('Halve zin');
  await clickBoardTarget(host,'.spot.legal');
  await expect(guest.locator('.building-piece')).toHaveCount(1);
  await expect(input).toHaveValue('Halve zin');
  await expect(input).toBeFocused();
  await guestContext.close();await hostContext.close();
});

test('opening the same seat in a second tab disconnects the first tab without a reconnect loop',async({browser})=>{
  const {host,guest,hostContext,guestContext}=await createTwoHumansAndBot(browser);
  const second=await guestContext.newPage();await second.goto(guest.url());
  await expect(second.locator('.gx-main')).toBeVisible();
  await expect(guest.locator('.room-error')).toContainText('ander venster');
  await guest.waitForTimeout(1500);
  await expect(second.locator('.gx-header .connection-indicator')).toHaveText('Verbonden');
  await expect(host.locator('.roster')).toContainText('Guest');
  await guestContext.close();await hostContext.close();
});

test('pieces animate once when placed and stay still on later updates and after a reload',async({browser})=>{
  const {host,guest,hostContext,guestContext}=await createTwoHumansAndBot(browser);
  await host.getByRole('button',{name:'Start spel'}).click();
  await expect(guest.locator('[data-game-lifecycle="started"]')).toBeVisible();
  await clickBoardTarget(host,'.spot.legal');
  await expect(guest.locator('.building-piece')).toHaveCount(1);
  await guest.waitForTimeout(400);
  await clickBoardTarget(host,'.road-edge.legal');
  await expect(guest.locator('.road-piece')).toHaveCount(1);
  await expect(guest.locator('.building-piece')).toHaveCount(1);
  const runningAnimations=(page:Page,selector:string)=>page.locator(selector).evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).animationName).filter(name=>name!=='none'));
  expect(await runningAnimations(guest,'.building-piece')).toEqual([]);
  await guest.reload();
  await expect(guest.locator('.road-piece')).toHaveCount(1);
  expect(await runningAnimations(guest,'.building-piece, .road-piece')).toEqual([]);
  await guestContext.close();await hostContext.close();
});
