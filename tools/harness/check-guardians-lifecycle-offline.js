#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {withHarnessPage}=require('./browser-check-util');
const {createFrozenOutput}=require('./frozen-output');
const {inventory,digest,sourceIdentity}=require('../testing/run-evidence');
const {resolveHarnessBrowser}=require('./browser-launch');
const [bundle,output]=process.argv.slice(2);
assert(bundle&&output,'Usage: node check-guardians-lifecycle-offline.js FROZEN_BUNDLE NEW_OUTPUT');
const {root,out}=createFrozenOutput(bundle,output),input=inventory(root);
const report={source:sourceIdentity(),input,build:JSON.parse(fs.readFileSync(path.join(root,'build-info.json'))),
 methodHash:digest(fs.readFileSync(__filename)),tools:inventory(path.resolve(__dirname,'..')),cases:[],
 limitations:['Offline disposable browser, no credentials or external score writes. Local preference initialization is expected.',
 'Clears, losses and shell drift are explicitly forced fixtures, not earned completion or natural careers.',
 'Tab/Enter and click use real browser input; game selection uses the public runtime helper and the default Intermediate persona.',
 'One browser/context sequentially; desktop emulation, not physical touch or native fullscreen.',
 'No full careers, audio fidelity, skill calibration or arbitrary viewport qualification.']};
const repo=path.resolve(__dirname,'../..'),hash=file=>digest(fs.readFileSync(file));
report.sourceHashes=Object.fromEntries(['src/js/13-galaxy-guardians-runtime.js','src/js/13-galaxy-guardians-gameplay-adapter.js',
 'src/js/13-galaxy-guardians-game-pack.js','src/js/22-galaxy-guardians-preview-renderer.js','src/js/90-harness.js',
 'src/js/00-boot.js','src/js/05-player-flow.js','src/js/19-render-shell.js','src/styles.css'].map(f=>[f,hash(path.join(repo,f))]));
const selected=resolveHarnessBrowser();assert(selected.ok,selected.message);
report.dependencies={node:{path:process.execPath,sha256:hash(process.execPath)},browser:{...selected,sha256:hash(selected.path)},
 playwright:inventory(path.dirname(require.resolve('playwright-core/package.json')))};
fs.copyFileSync(__filename,path.join(out,'method.js'));
async function main(){
 try{
  await withHarnessPage({root,offline:true,skipStart:true,seed:86420,viewport:{width:1100,height:1000}},async({page,browser,context})=>{
   report.browser=browser.version();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   page.setDefaultTimeout(8000);
   // Reload each case after installing passive observers, before application boot.
   await context.addInitScript(()=>{
    window.__guardiansStorageWrites=[];window.__guardiansKeyEvents=[];
    for(const type of ['keydown','keyup'])document.addEventListener(type,e=>{
     if(e.code==='Enter'||e.code==='Space')window.__guardiansKeyEvents.push({type,code:e.code,repeat:e.repeat});
    },true);
    for(const method of ['setItem','removeItem','clear']){
     const original=Storage.prototype[method];
     Storage.prototype[method]=function(...args){
      window.__guardiansStorageWrites.push({method,key:String(args[0]||''),valueLength:method==='setItem'?String(args[1]).length:null});
      return original.apply(this,args);
     };
    }
   });
   report.requests=[];report.failedRequests=[];report.responses=[];
   context.on('request',request=>{const u=new URL(request.url());report.requests.push({origin:u.origin,path:u.pathname,method:request.method()});});
   context.on('requestfailed',request=>{const u=new URL(request.url());report.failedRequests.push({origin:u.origin,path:u.pathname,error:request.failure()?.errorText});});
   context.on('response',response=>{const u=new URL(response.url());report.responses.push({origin:u.origin,path:u.pathname,status:response.status()});});
   const stores=()=>page.evaluate(()=>Object.fromEntries(['aurora-galactica','galaxy-guardians-preview'].map(k=>[k,{
    rows:window.__galagaHarness__.localScoreRows(k),history:window.__galagaHarness__.localScoreHistory(k)}])));
   const snapshot=()=>page.evaluate(()=>({shell:window.__galagaHarness__.state(),guardians:window.__galagaHarness__.guardiansState(),
    events:currentGalaxyGuardiansDevPreviewState()?.events||[],view:window.__galagaHarness__.gameOverView(),
    text:document.getElementById('msg')?.innerText||''}));
   async function run(name,kind,fn){
    const row={name,kind,passed:false};report.cases.push(row);
    try{
     await page.reload({waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>!!window.__galagaHarness__);
     await page.evaluate(()=>window.__galagaHarness__.setControlledClock(true));
     row.bootStorageWrites=await page.evaluate(()=>window.__guardiansStorageWrites.slice());
     await fn(row);assert.deepEqual(errors,[],'Browser errors');row.passed=true;
    }
    catch(e){row.error=String(e.stack||e);}
    try{
     await page.keyboard.up('Enter');await page.keyboard.up('Space');
     row.final=await snapshot();
     row.keyEvents=await page.evaluate(()=>window.__guardiansKeyEvents);
     row.storageWrites=await page.evaluate(()=>window.__guardiansStorageWrites);
     row.scoreWrites=row.storageWrites.slice(row.bootStorageWrites.length).filter(w=>w.method==='clear'||/Top10|ScoreHistory|Best/.test(w.key));
     await page.screenshot({path:path.join(out,name+'.png')});
     assert.deepEqual(row.scoreWrites,[],'Unexpected score storage write');
     for(let i=0;i<row.final.events.length;i++){
      const t=row.final.events[i].t;assert(Number.isFinite(t)&&t>=0,'Invalid event time');
      if(i)assert(t>=row.final.events[i-1].t,'Event time regressed');
     }
    }catch(e){row.captureError=String(e);row.passed=false;}
    fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(row,null,2)+'\n',{flag:'wx'});
   }
   async function front(){
    await page.evaluate(()=>{
     window.__galagaHarness__.showFrontDoor();
     installGamePack('galaxy-guardians-preview',{persist:false});
     window.__galagaHarness__.showFrontDoor();window.__galagaHarness__.setControlledClock(true);
     window.__galagaHarness__.redraw();
    });
   }
   async function startFixture(extra={}){
    await page.evaluate(extra=>{
     window.__galagaHarness__.showFrontDoor();
     window.__galagaHarness__.start({gameKey:'galaxy-guardians-preview',forceAurora:false,seed:86420,stage:1,ships:3,
      autoVideo:false,controlledClock:true,watchMode:true,watchPersona:'advanced',...extra});
    },extra);
   }
   let quietMotion,quietEvents;
   const advanceTicks=count=>page.evaluate(count=>{
    const samples=[];for(let i=0;i<count;i++){
     window.__galagaHarness__.advanceFor(1/60);
     const s=currentGalaxyGuardiansDevPreviewState(),shell=window.__galagaHarness__.state();
     samples.push({t:s.t,x:s.player.x,score:s.score,lives:s.lives,shot:s.player.shot?{...s.player.shot}:null,
      watchMode:!!shell.watchMode,persona:shell.harnessPersona});
    }return samples;
   },count);
   for(const inputMode of ['click','Enter','Space'])await run('watch-'+inputMode.toLowerCase(),'natural bounded opening with real input',async row=>{
    await front();row.storesBefore=await stores();
    row.modalities=await page.evaluate(()=>({watch:gamePackSupportsWatchMode('galaxy-guardians-preview'),rival:gamePackSupportsPersonaRival('galaxy-guardians-preview')}));
    assert.deepEqual(row.modalities,{watch:true,rival:false});
    if(inputMode==='click')await page.locator('[data-watch-mode="1"]').click();
    else{
     row.tabs=[];
     for(let i=0;i<80;i++){
      await page.keyboard.press('Tab');
      const focus=await page.evaluate(()=>({tag:document.activeElement?.tagName,text:document.activeElement?.textContent,watch:document.activeElement?.matches('[data-watch-mode="1"]')}));
      row.tabs.push(focus);if(focus.watch)break;
     }
     assert(row.tabs.at(-1)?.watch,'Watch unreachable by Tab');
     await page.screenshot({path:path.join(out,'watch-'+inputMode.toLowerCase()+'-focused.png')});
     await page.keyboard.down(inputMode);
    }
    row.launched=await snapshot();assert(row.launched.shell.started,'Launch did not start');
    assert(row.launched.shell.watchMode);assert.equal(row.launched.shell.watchPersona,'advanced');
    row.motion=[];
    if(inputMode!=='click'){
     for(let i=0;i<3;i++){
      await page.keyboard.down(inputMode);
      row.motion.push(...await advanceTicks(4));
     }
     row.heldInput=await page.evaluate(()=>window.__galagaHarness__.inputState());
     await page.keyboard.up(inputMode);
     row.releasedInput=await page.evaluate(()=>window.__galagaHarness__.inputState());
     assert(!row.releasedInput.keys.includes(inputMode),'Activation key stuck after release');
     row.activationEvents=await page.evaluate(()=>window.__guardiansKeyEvents);
     assert.equal(row.activationEvents.filter(e=>e.type==='keydown'&&e.code===inputMode&&e.repeat).length,3,'Expected three real repeat keydowns');
     assert(row.activationEvents.some(e=>e.type==='keyup'&&e.code===inputMode),'Missing real keyup');
    }
    row.motion.push(...await advanceTicks(600-row.motion.length));row.after=await snapshot();
    assert(row.motion.every(s=>s.watchMode&&s.persona==='advanced'),'Watch ownership changed');
    assert(row.after.guardians.score>0,'Watch did not score in 10s');
    assert(new Set(row.motion.map(s=>s.x)).size>1,'Watch did not move');
    assert(row.after.events.some(e=>e.type==='player_shot_fired'),'No fire progress');
    if(inputMode==='click'){quietMotion=row.motion;quietEvents=row.after.events;}
    else{
     assert(quietMotion,'Quiet click comparison missing');
     assert.deepEqual(row.motion,quietMotion,'Held/repeated activation changed movement or firing');
     assert.deepEqual(row.after.events,quietEvents,'Activation introduced a gameplay event or restarted the run');
     row.quietParity=true;
    }
    row.storesAfter=await stores();assert.deepEqual(row.storesAfter,row.storesBefore,'Watch changed score stores');
   });
   for(const complete of [false,true])await run(complete?'mission-complete':'stage-advance','forced rack-clear fixture',async row=>{
    await startFixture({maxPlayableStage:complete?1:2});row.storesBefore=await stores();
    row.fixture=await page.evaluate(()=>{
     const s=currentGalaxyGuardiansDevPreviewState();s.player.inv=999;s.score=1230;
     for(const a of s.aliens)a.hp=0;
     const before={score:s.score,lives:s.lives,stage:s.stage};
     window.__galagaHarness__.advanceFor(1/60);return{before,delay:GALAXY_GUARDIANS_RUNTIME_PROFILE.rules.waveClearDelay};
    });
    row.clear=await snapshot();assert.equal(row.clear.events.filter(e=>e.type==='wave_clear').length,1);
    await page.evaluate(delay=>window.__galagaHarness__.advanceFor(delay+.1),row.fixture.delay);row.after=await snapshot();
    const event=complete?'mission_complete':'stage_advance';
    assert.equal(row.after.events.filter(e=>e.type===event).length,1);
    assert.equal(row.after.guardians.stage,complete?1:2);assert.equal(row.after.guardians.score,1230);
    assert.equal(row.after.guardians.lives,row.fixture.before.lives);
    assert.equal(!!row.after.guardians.gameOver,complete);
    if(complete){assert(row.after.view.watchMode);assert(/MISSION COMPLETE/.test(row.after.text));}
    const a=row.after.events.find(e=>e.type==='wave_clear'),b=row.after.events.find(e=>e.type===event);
    assert(Math.abs((b.t-a.t)-row.fixture.delay)<=1/30,'Clear delay outside two ticks');
    row.storesAfter=await stores();assert.deepEqual(row.storesAfter,row.storesBefore);
   });
   await run('loss-respawn','forced loss fixture',async row=>{
    await startFixture();row.storesBefore=await stores();
    row.fixture=await page.evaluate(()=>{
     const s=currentGalaxyGuardiansDevPreviewState();s.player.inv=0;s.resetT=0;
     s.aliens[0].hp=0;const before={lives:s.lives,live:s.aliens.filter(a=>a.hp>0).map(a=>a.id)};
     window.__galagaHarness__.forceGuardiansPlayerLoss('offline_fixture');
     window.__galagaHarness__.forceGuardiansPlayerLoss('offline_fixture_duplicate');
     return{before,delay:s.resetT,afterLives:s.lives};
    });
    assert.equal(row.fixture.afterLives,row.fixture.before.lives-1);row.loss=await snapshot();
    assert.equal(row.loss.events.filter(e=>e.type==='player_lost').length,1);
    await page.evaluate(t=>window.__galagaHarness__.advanceFor(t+.05),row.fixture.delay);
    row.respawn=await page.evaluate(()=>{const s=currentGalaxyGuardiansDevPreviewState();return{live:s.aliens.filter(a=>a.hp>0).map(a=>a.id),visible:s.player.visible,resetT:s.resetT,events:s.events};});
    assert.deepEqual(row.respawn.live,row.fixture.before.live);assert(row.respawn.visible);assert.equal(row.respawn.resetT,0);
    assert.equal(row.respawn.events.filter(e=>e.type==='wave_reset'&&e.reason==='life_reset').length,1);
    assert.deepEqual(await stores(),row.storesBefore);
   });
   await run('terminal-restart','forced terminal loss, real Enter restart',async row=>{
    await startFixture();row.storesBefore=await stores();
    await page.evaluate(()=>{const s=currentGalaxyGuardiansDevPreviewState();s.player.inv=0;s.resetT=0;s.lives=1;window.__galagaHarness__.forceGuardiansPlayerLoss('offline_terminal');window.__galagaHarness__.advanceFor(.2);});
    row.terminal=await snapshot();assert(row.terminal.guardians.gameOver);assert(row.terminal.view.watchMode);
    assert.equal(row.terminal.view.gameKey,'galaxy-guardians-preview');assert(/SCORE NOT RECORDED/.test(row.terminal.text));
    await page.keyboard.press('Enter');row.scoreboard=await snapshot();
    assert.equal(row.scoreboard.view.phase,'scoreboard');
    await page.keyboard.press('Enter');row.restarted=await snapshot();
    assert(row.restarted.shell.started);assert(!row.restarted.guardians.gameOver);assert.equal(row.restarted.guardians.score,0);
    assert(!/RUN SUMMARY/.test(row.restarted.text));assert.deepEqual(await stores(),row.storesBefore);
   });
   await run('result-ownership','forced terminal shell-drift fixture',async row=>{
    await startFixture();row.storesBefore=await stores();
    row.view=await page.evaluate(()=>window.__galagaHarness__.forceGuardiansGameOver({score:2345,stage:2,activePackDrift:'aurora-galactica',reason:'offline_fixture'}));
    assert.equal(row.view.gameKey,'galaxy-guardians-preview');assert(row.view.watchMode);
    assert.deepEqual(await stores(),row.storesBefore);
   });
   for(const viewport of [{width:320,height:568},{width:390,height:500},{width:844,height:390},{width:1100,height:1000}]){
    await run('return-'+viewport.width+'x'+viewport.height,'layout/pack-switch fixture',async row=>{
     await page.setViewportSize(viewport);
     await page.waitForFunction(()=>document.getElementById('c').width===innerWidth*devicePixelRatio&&document.getElementById('c').height===innerHeight*devicePixelRatio);
     await startFixture();
     const geometry=()=>page.evaluate(()=>{
      window.__galagaHarness__.redraw();const rect=id=>{const r=document.getElementById(id).getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
      return{board:rect('playfieldFrame'),hud:rect('hud'),canvas:{width:c.width,height:c.height},stageHidden:!document.getElementById('hudStage')||document.getElementById('hudStage').hidden};
     });
     row.guardians=await geometry();
     await page.evaluate(()=>{window.__galagaHarness__.showFrontDoor();window.__galagaHarness__.start({gameKey:'aurora-galactica',seed:86420,controlledClock:true,autoVideo:false,watchMode:false});});
     row.aurora=await geometry();assert(row.aurora.stageHidden);
     assert.deepEqual(row.guardians.board,row.aurora.board);assert.deepEqual(row.guardians.canvas,row.aurora.canvas);
     for(const g of [row.guardians,row.aurora]){assert(g.board.x>=0&&g.board.right<=viewport.width+1);assert(g.board.y>=0&&g.board.bottom<=viewport.height+1);assert(g.hud.x>=g.board.x&&g.hud.right<=g.board.right+1);}
    });
   }
   report.pageErrors=errors;
   assert(report.responses.every(r=>r.origin===new URL(page.url()).origin),'External response received');
  });
 }catch(e){report.error=String(e.stack||e);}
 finally{
  report.inputUnchanged=inventory(root).sha256===input.sha256;
  report.toolsUnchanged=inventory(path.resolve(__dirname,'..')).sha256===report.tools.sha256;
  report.passed=!report.error&&report.inputUnchanged&&report.toolsUnchanged&&report.cases.length===12&&report.cases.every(c=>c.passed);
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
 console.log(JSON.stringify({out,passed:report.passed,cases:report.cases.map(c=>({name:c.name,passed:c.passed,error:c.error?.split('\n')[0]})),error:report.error}));
 if(!report.passed)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
