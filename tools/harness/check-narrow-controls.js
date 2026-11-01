#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {withHarnessPage}=require('./browser-check-util');
const {inventory,digest,sourceIdentity}=require('../testing/run-evidence');
const {createFrozenOutput}=require('./frozen-output');
const [bundle,output,baselineFile]=process.argv.slice(2);
assert(bundle&&output,'Usage: node check-narrow-controls.js FROZEN_BUNDLE NEW_OUTPUT [BASELINE_SUMMARY]');
const baseline=baselineFile?JSON.parse(fs.readFileSync(baselineFile)):null;
const {root,out}=createFrozenOutput(bundle,output),before=inventory(root);
const report={source:sourceIdentity(),build:JSON.parse(fs.readFileSync(path.join(root,'build-info.json'))),
  bundleHash:before.sha256,methodHash:digest(fs.readFileSync(__filename)),
  helperHash:digest(fs.readFileSync(require.resolve('./browser-check-util'))),cases:[],
  limitations:['Desktop Chrome viewport emulation, not physical touch or OS focus switching.',
    'Offline disposable guest contexts; no authentication or remote score writes (game-over checks write only disposable local storage).',
    'Short real-time movement/fire checks, not full careers.',
    'Portrait support measured at width >=320 and height >=500; landscape at width >=621 and height >=390. Smaller sizes and nonzero safe-area insets are not qualified.']};
const viewports=[{width:320,height:568},{width:390,height:844},{width:390,height:667},
  {width:844,height:390},{width:1100,height:1000},{width:390,height:500},
  {width:620,height:500},{width:621,height:500}];
async function geometry(page){
  return page.evaluate(()=>{
    const rect=el=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    const ids=['gamePickerDockBtn','platformSplashBtn',...Array.from(document.querySelectorAll('#dockQuickTools button'),e=>e.id)];
    return {viewport:{width:innerWidth,height:innerHeight},board:rect(document.querySelector('#playfieldFrame')),
      message:rect(document.querySelector('#msg')),
      canvas:{width:document.querySelector('#c').width,height:document.querySelector('#c').height},
      controls:ids.map(id=>{const e=document.getElementById(id);return{id,...rect(e),disabled:e.disabled,
        hiddenAncestor:!!e.closest('[aria-hidden="true"], [inert]'),display:getComputedStyle(e).display,
        hit:(()=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit&&(hit===e||e.contains(hit));})()};})};
  });
}
const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.x,b.x)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1;
function bounds(r,v,label){assert(r.width>0&&r.height>0,`${label} hidden`);assert(r.x>=-1&&r.y>=-1&&r.right<=v.width+1&&r.bottom<=v.height+1,`${label} outside viewport`);}
async function tabTo(page,id){
  const visited=[];
  for(let n=0;n<100;n++){
    await page.keyboard.press('Tab');const current=await page.evaluate(()=>document.activeElement?.id||'');visited.push(current);
    if(current===id)return visited;
  }
  throw Error(`Tab could not reach ${id}: ${visited.join(',')}`);
}
const ready=page=>page.waitForFunction(()=>{const s=window.__galagaHarness__.inputState();return s.started&&s.spawn<=0&&s.inputResetHoldT<=0;});
async function fire(page){
  const count=()=>page.evaluate(()=>window.__galagaHarness__.sessionEvents(256).filter(e=>e.type==='player_shot').length);
  const start=await count();await page.keyboard.down('Space');await page.waitForTimeout(260);await page.keyboard.up('Space');
  await page.waitForTimeout(80);const released=await count();await page.waitForTimeout(300);
  const after=await count();assert(released>start);assert.equal(after,released);return{start,released,after};
}
async function movement(page){
  await page.locator('#c').click({position:{x:5,y:5}});
  await ready(page);
  const moves=[];
  for(const key of ['ArrowLeft','ArrowRight','a','d','z','c']){
    const initial=await page.evaluate(()=>window.__galagaHarness__.inputState());
    await page.keyboard.down(key);await page.waitForTimeout(180);await page.keyboard.up(key);await page.waitForTimeout(80);
    const final=await page.evaluate(()=>window.__galagaHarness__.inputState()),delta=final.playerX-initial.playerX;
    moves.push({key,delta});assert(['ArrowLeft','a','z'].includes(key)?delta< -8:delta>8,`${key} delta ${delta}`);assert.deepEqual(final.keys,[]);
  }
  return{moves,fire:await fire(page)};
}
async function main(){
  for(const viewport of viewports){
    const name=`${viewport.width}x${viewport.height}`,row={name,passed:false};report.cases.push(row);
    try{await withHarnessPage({root,offline:true,skipStart:true,viewport},async({page,browser})=>{
      row.browser=browser.version();page.setDefaultTimeout(5000);row.errors=[];page.on('pageerror',e=>row.errors.push(String(e)));
      await page.waitForTimeout(200);
      row.geometry=await geometry(page);await page.screenshot({path:path.join(out,`${name}-wait.png`)});
      const g=row.geometry;bounds(g.board,viewport,'board');
      if(viewport.width<1100){bounds(g.message,viewport,'wait message');
        assert(g.message.y>=g.board.y&&g.message.bottom<=g.board.bottom,'Wait message spills outside board');}
      const old=baseline?.cases.find(c=>c.name===name)?.geometry;
      row.baselineGeometryCompared=!!old;
      if(old){
        assert.deepEqual(g.board,old.board,'Gameplay board bounds changed');assert.deepEqual(g.canvas,old.canvas,'Canvas dimensions changed');
        if(viewport.width===1100)for(const c of g.controls){const prior=old.controls.find(o=>o.id===c.id);
          for(const k of ['x','y','width','height'])assert.equal(c[k],prior[k],`Desktop ${c.id}/${k} changed`);}
      }
      for(const c of g.controls){bounds(c,viewport,c.id);assert(!c.hiddenAncestor,`${c.id}: aria-hidden/inert ancestor`);
        assert(c.hit,`${c.id}: occluded`);
        if(baseline&&viewport.width===1100&&c.id==='platformSplashBtn')row.retainedDesktopLogoOverlap=overlaps(c,g.board);
        else assert(!overlaps(c,g.board),`${c.id}: overlaps board`);}
      for(let i=0;i<g.controls.length;i++)for(let j=i+1;j<g.controls.length;j++)assert(!overlaps(g.controls[i],g.controls[j]),'Controls overlap');
      await page.locator('#c').focus();row.toolbarTabs=await tabTo(page,'settingsBtn');
      for(const c of g.controls.filter(c=>!c.disabled))assert(row.toolbarTabs.includes(c.id),`${c.id} missing from keyboard order`);
      await page.locator('#c').focus();row.tabPath=await tabTo(page,'accountDockBtn');
      await page.screenshot({path:path.join(out,`${name}-focus.png`)});
      await page.keyboard.press('Enter');await page.locator('#accountPanel').waitFor({state:'visible'});
      assert(!(await page.evaluate(()=>window.__galagaHarness__.inputState())).started,'Toolbar Enter launched gameplay');
      await page.waitForFunction(()=>document.querySelector('#statusPanels').classList.contains('framedOverlay'));
      row.panel=await page.locator('#accountPanel').boundingBox();
      bounds({...row.panel,right:row.panel.x+row.panel.width,bottom:row.panel.y+row.panel.height},viewport,'pilot panel');
      row.closeTabPath=await tabTo(page,'accountPanelClose');
      await page.screenshot({path:path.join(out,`${name}-pilot.png`)});
      await page.keyboard.press('Enter');await page.locator('#accountPanel').waitFor({state:'hidden'});
      await page.locator('#c').focus();await tabTo(page,'accountDockBtn');await page.keyboard.press('Space');
      await page.locator('#accountPanel').waitFor({state:'visible'});
      assert(!(await page.evaluate(()=>window.__galagaHarness__.inputState())).started,'Toolbar Space launched gameplay');
      await tabTo(page,'accountPanelClose');await page.keyboard.press('Enter');await page.locator('#accountPanel').waitFor({state:'hidden'});
      await page.locator('#c').click({position:{x:5,y:5}});await page.keyboard.press('Enter');
      row.afterKeyboard=await movement(page);
      row.autoFullscreen=await page.evaluate(()=>document.body.classList.contains('arcadeFullscreenActive'));
      if(row.autoFullscreen){
        await page.keyboard.press('Escape');
        await page.waitForFunction(()=>!document.body.classList.contains('arcadeFullscreenActive'));
        await page.locator('#accountDockBtn').waitFor({state:'visible'});
      }
      await page.locator('#accountDockBtn').click();await page.locator('#accountPanel').waitFor({state:'visible'});
      await page.locator('#accountPanelClose').click();await page.locator('#accountPanel').waitFor({state:'hidden'});
      row.afterClick=await movement(page);
      await page.screenshot({path:path.join(out,`${name}-playing.png`)});
      row.popovers=[];
      for(const [button,panel] of [['controlsDockBtn','helpPanel'],['settingsBtn','settingsPanel']]){
        await page.locator(`#${button}`).click();await page.locator(`#${panel}`).waitFor({state:'visible'});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const r=await page.locator(`#${panel}`).boundingBox();
        bounds({...r,right:r.x+r.width,bottom:r.y+r.height},viewport,panel);
        row.popovers.push({button,panel,bounds:r});
        await page.screenshot({path:path.join(out,`${name}-${panel}.png`)});
        await page.keyboard.press('Escape');await page.locator(`#${panel}`).waitFor({state:'hidden'});
      }
      const focused=()=>page.evaluate(()=>document.activeElement?.id||'');
      const pressed=id=>page.locator(`#${id}`).getAttribute('aria-pressed');
      row.pointerToolbar=[];
      for(const [id,clicks] of [['muteToggleBtn',1],['pauseToggleBtn',2]]){
        for(let n=0;n<clicks;n++)await page.locator(`#${id}`).click();
        const state=await pressed(id),focus=await focused();
        assert.notEqual(focus,id,`${id} kept pointer focus`);
        await ready(page);const shots=await fire(page);
        assert.equal(await pressed(id),state,`Space re-activated ${id}`);
        row.pointerToolbar.push({id,clicks,pressed:state,focus,fire:shots});
      }
      await page.evaluate(()=>window.__galagaHarness__.triggerRemoteScoreGameOver({score:100,stage:1}));
      assert.equal((await page.evaluate(()=>window.__galagaHarness__.gameOverView())).phase,'results');
      const muted=await pressed('muteToggleBtn');await page.locator('#muteToggleBtn').click();
      assert.notEqual(await pressed('muteToggleBtn'),muted,'Mute click ignored at game over');
      await page.keyboard.press('Enter');
      row.gameOverEnter={focus:await focused(),view:await page.evaluate(()=>window.__galagaHarness__.gameOverView())};
      assert.equal(row.gameOverEnter.view.phase,'scoreboard','Game-over Enter swallowed after toolbar click');
      assert.notEqual(await pressed('muteToggleBtn'),muted,'Game-over Enter re-activated mute');
      assert(!(await page.evaluate(()=>window.__galagaHarness__.inputState())).started,'Game-over Enter launched gameplay');
      await page.locator('#movieDockBtn').click();await page.locator('#moviePanel').waitFor({state:'visible'});
      assert.notEqual(await focused(),'movieDockBtn','Replay dock kept pointer focus');
      await page.keyboard.press('Space');await page.waitForTimeout(80);
      row.replaySpace={open:await page.evaluate(()=>window.isMoviePanelOpen())};
      assert(row.replaySpace.open,'Replay Space re-activated dock button');
      await page.keyboard.press('Escape');await page.locator('#moviePanel').waitFor({state:'hidden'});
      assert.deepEqual(row.errors,[]);row.passed=true;
    });}catch(error){row.error=String(error.stack||error);}
  }
  assert.equal(inventory(root).sha256,before.sha256);
  report.passed=report.cases.every(r=>r.passed);
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({out,passed:report.passed,cases:report.cases.map(({name,passed,error})=>({name,passed,error}))}));
  if(!report.passed)process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1;});
