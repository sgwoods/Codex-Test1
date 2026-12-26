#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {withHarnessPage}=require('./browser-check-util');
const {createFrozenOutput}=require('./frozen-output');
const {inventory,digest,sourceIdentity}=require('../testing/run-evidence');
const [bundle,output,renderMode='baseline']=process.argv.slice(2);
assert(bundle&&output,'Usage: node check-guardians-replay-offline.js FROZEN_BUNDLE NEW_OUTPUT');
assert(['baseline','redraw-diagnostic'].includes(renderMode),'Unknown render diagnostic mode');
const {root,out}=createFrozenOutput(bundle,output),input=inventory(root);
const report={source:sourceIdentity(),input,build:JSON.parse(fs.readFileSync(path.join(root,'build-info.json'))),
 methodHash:digest(fs.readFileSync(__filename)),tools:inventory(path.resolve(__dirname,'..')),renderMode,cases:[],
 limitations:['Stored WebM playback is not simulation/full-state replay. Semantic parser is checked separately without launching another browser.',
 'Four-second seeded Watch sample, not a career; wrong metadata is a disposable copied replay fixture, never an account or score record.',
 'Recording and export are local writes only. Offline routes block external requests, non-GET/HEAD traffic, WebSockets and service workers.',
 'No acoustic, video-content recognition, physical device, or complete-state equivalence claim.']};
fs.copyFileSync(__filename,path.join(out,'method.js'));
function assertHumanFiring(sessions, bounds){
 const session=sessions.find(s=>s.id===bounds.sessionId);
 assert(session,'New human session was not exported');
 assert.equal(bounds.endSessionId,bounds.sessionId,'Session changed during Space input');
 assert(Number.isInteger(bounds.startIndex)&&Number.isInteger(bounds.endIndex)&&bounds.startIndex>=0&&bounds.endIndex>bounds.startIndex);
 assert(Number.isFinite(bounds.startTime)&&Number.isFinite(bounds.endTime)&&bounds.endTime>=bounds.startTime);
 assert(session.events.length>=bounds.endIndex,'Incomplete human session export');
 const events=session.events.slice(bounds.startIndex,bounds.endIndex);
 const down=events.findIndex(e=>e.type==='key_down'&&e.code==='Space');
 const up=events.findIndex((e,i)=>i>down&&e.type==='key_up'&&e.code==='Space');
 assert(down>=0&&up>down,'Space press/release not recorded in human session');
 assert(events.slice(down+1,up).some(e=>e.type==='player_shot'&&
  Number.isFinite(e.t)&&e.t>=bounds.startTime&&e.t<=bounds.endTime),
 'No human firing event within the new session Space interval');
}
async function main(){
 try{await withHarnessPage({root,offline:true,skipStart:true,seed:1979,viewport:{width:1100,height:1000}},async({page,context,browser})=>{
  report.browser=browser.version();const errors=[],downloads=[];page.on('pageerror',e=>errors.push(String(e)));
  report.console=[];page.on('console',m=>{if(['error','warning'].includes(m.type()))report.console.push({type:m.type(),text:m.text()});});
  page.setDefaultTimeout(10000);
  page.on('download',d=>downloads.push(d.saveAs(path.join(out,path.basename(d.suggestedFilename())))));
  await context.addInitScript(()=>{
   window.__replayAudioContexts=[];
   const NativeAudio=window.AudioContext;
   window.AudioContext=new Proxy(NativeAudio,{construct(Target,args){const a=new Target(...args);window.__replayAudioContexts.push(a);return a;}});
   window.__replayRecorderEvents=[];
   const NativeRecorder=window.MediaRecorder;
   window.MediaRecorder=new Proxy(NativeRecorder,{construct(Target,args){
    const recorder=new Target(...args),id=window.__replayRecorderEvents.length;
    const log=(type,extra={})=>window.__replayRecorderEvents.push({id,type,at:performance.now(),state:recorder.state,...extra});
    log('constructed');
    for(const type of ['start','stop','error','dataavailable'])recorder.addEventListener(type,e=>log(type,{bytes:e.data?.size||0,error:e.error?.message||''}));
    return recorder;
   }});
   window.__replayScoreWrites=[];
   for(const method of ['setItem','removeItem','clear']){const original=Storage.prototype[method];Storage.prototype[method]=function(...args){
    if(method==='clear'||/Top10|ScoreHistory|Best/.test(String(args[0])))window.__replayScoreWrites.push({method,key:String(args[0]||'')});
    return original.apply(this,args);
   };}
  });
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__galagaHarness__);
  report.bootScoreWrites=await page.evaluate(()=>window.__replayScoreWrites.slice());
  const stores=()=>page.evaluate(()=>Object.fromEntries(['aurora-galactica','galaxy-guardians-preview'].map(k=>[k,{
   rows:window.__galagaHarness__.localScoreRows(k),history:window.__galagaHarness__.localScoreHistory(k)}])));
  const before=await stores();let replayId;
  async function check(name,fn){const row={name,passed:false};report.cases.push(row);try{await fn(row);row.passed=true;}catch(e){row.error=String(e.stack||e);}
   try{await page.screenshot({path:path.join(out,name+'.png')});}catch(e){row.captureError=String(e);row.passed=false;}
   fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(row,null,2)+'\n',{flag:'wx'});
  }
  await check('record-export',async row=>{
   await page.locator('#c').click();
   await page.evaluate(()=>window.__galagaHarness__.showFrontDoor());
   await page.evaluate(()=>window.__galagaHarness__.start({gameKey:'galaxy-guardians-preview',forceAurora:false,stage:1,ships:3,seed:1979,
    watchMode:true,watchPersona:'advanced',controlledClock:true,autoVideo:true}));
   if(renderMode==='redraw-diagnostic')await page.evaluate(()=>{
    window.__nativeDraw={count:0,errors:[]};
    const redraw=()=>{window.__galagaHarness__.redraw();window.__nativeDraw.count++;};
    redraw();
    window.__nativeDraw.timer=setInterval(()=>{try{redraw();}catch(e){window.__nativeDraw.errors.push(String(e));clearInterval(window.__nativeDraw.timer);}},1000/30);
   });
   row.audioBefore=await page.evaluate(async()=>{
    await Promise.race([Promise.all(window.__replayAudioContexts.map(a=>a.resume())),new Promise(resolve=>setTimeout(resolve,2000))]);
    return window.__replayAudioContexts.map(a=>({state:a.state,currentTime:a.currentTime}));
   });
   await page.waitForTimeout(500);
   row.audioPreflight=await page.evaluate(()=>window.__replayAudioContexts.map(a=>({state:a.state,currentTime:a.currentTime})));
   row.audioClockHealthy=row.audioBefore.length>0&&row.audioPreflight.length===row.audioBefore.length&&
    row.audioPreflight.every((a,i)=>a.state==='running'&&a.currentTime>row.audioBefore[i].currentTime);
   row.audioPreflightInterpretation=row.audioClockHealthy?'Observed audio clocks advancing over 500ms wall time.':
    'Audio-clock preflight did not establish progression. Capture outcome retained; environment versus product cause is not proven.';
   row.sequence=[];
   for(let i=0;i<16;i++){
    row.sequence.push(await page.evaluate(()=>{window.__galagaHarness__.advanceFor(.25);const s=window.__galagaHarness__.guardiansState();return{score:s.score,lives:s.lives,stage:s.stage};}));
    await page.waitForTimeout(250);
   }
   row.end=await page.evaluate(()=>({shell:window.__galagaHarness__.state(),guardians:window.__galagaHarness__.guardiansState()}));
   row.audioAfter=await page.evaluate(()=>window.__replayAudioContexts.map(a=>({state:a.state,currentTime:a.currentTime})));
   if(renderMode==='redraw-diagnostic')row.draw=await page.evaluate(()=>{
    clearInterval(window.__nativeDraw.timer);return{count:window.__nativeDraw.count,errors:window.__nativeDraw.errors};
   });
   await page.evaluate(()=>{window.__galagaHarness__.export();window.stopRunRecordingAfterAudioTail(0);});
   row.polls=[];
   for(let attempt=0;attempt<40;attempt++){
    row.catalog=await page.evaluate(async()=>await window.AuroraReplayStore.listReplays());
    row.polls.push({attempt,ids:row.catalog.map(r=>r.id)});
    if(row.catalog.some(r=>r.gameKey==='galaxy-guardians-preview'&&r.duration>=3))break;
    await page.waitForTimeout(200);
   }
   row.recorderEvents=await page.evaluate(()=>window.__replayRecorderEvents);
   const latest=row.catalog.find(r=>r.gameKey==='galaxy-guardians-preview'&&r.duration>=3);
   assert(latest,'No usable Guardians native replay saved within eight-second bound');replayId=latest.id;
   assert.equal(latest.gameKey,'galaxy-guardians-preview');assert.equal(latest.gameTitle,'Galaxy Guardians');
   assert.equal(latest.score,row.end.guardians.score);assert.equal(latest.stage,row.end.guardians.stage);assert(latest.duration>=3);
   await Promise.all(downloads);
   const file=fs.readdirSync(out).find(f=>f.startsWith('neo-galaga-session-')&&f.endsWith('.json')&&!f.endsWith('-system-status.json'));
   assert(file,'No exported session');row.exportFile=file;
   const session=JSON.parse(fs.readFileSync(path.join(out,file))).session;assert.equal(session.seed,1979);
   const spawn=session.events.find(e=>e.type==='stage_spawn');assert.equal(spawn?.gameKey,'galaxy-guardians-preview');
   row.exportIdentity={seed:session.seed,spawn,duration:session.duration,snapshots:session.snapshots.length};
  });
  await check('semantic-session-parser',async row=>{
   const file=fs.readdirSync(out).find(f=>f.startsWith('neo-galaga-session-')&&f.endsWith('.json')&&!f.endsWith('-system-status.json'));
   assert(file,'Capture dependency unavailable');
   const source=fs.readFileSync(path.join(__dirname,'run-gameplay.js'),'utf8');
   const a=source.indexOf('function inferConfig('),b=source.indexOf('function specFromScenario(',a);assert(a>=0&&b>a);
   row.parserHash=digest(source);const sandbox={fs,path};vm.createContext(sandbox);vm.runInContext(source.slice(a,b),sandbox);
   row.spec=sandbox.specFromSession(path.join(out,file));
   row.expectedGame='galaxy-guardians-preview';
   assert.equal(row.spec.config.gameKey,row.expectedGame,'Session parser loses Guardians identity; semantic replay cannot be qualified');
  });
  await check('video-ownership',async row=>{
   assert(replayId,'Capture dependency unavailable');
   await page.evaluate(async id=>{window.__galagaHarness__.showFrontDoor();installGamePack('aurora-galactica',{persist:false});await window.openMovieReplayById(id);},replayId);
   await page.waitForFunction(()=>{const v=document.getElementById('movieVideo');return v&&v.readyState>=2&&v.videoWidth>0;});
   row.initial=await page.evaluate(()=>{const v=document.getElementById('movieVideo');return{pack:currentGamePackKey(),time:v.currentTime,paused:v.paused,width:v.videoWidth,height:v.videoHeight,
    meta:document.getElementById('moviePlaybackMeta')?.textContent,options:document.getElementById('movieRunSelect')?.textContent};});
   await page.waitForTimeout(400);
   row.after=await page.evaluate(()=>({time:document.getElementById('movieVideo').currentTime,meta:document.getElementById('moviePlaybackMeta')?.textContent}));
   assert.equal(row.initial.pack,'aurora-galactica','Video player unexpectedly switched gameplay pack');
   assert(/Galaxy Guardians/i.test(row.initial.meta));assert(row.after.time>row.initial.time,'Video did not play');
   assert.deepEqual(await stores(),before,'Replay changed score stores');
  });
  await check('wrong-metadata-negative',async row=>{
   assert(replayId,'Capture dependency unavailable');
   row.fixture=await page.evaluate(async id=>{
    const original=await window.AuroraReplayStore.loadReplay(id),copy={...original,id:'offline-wrong-game-fixture',gameKey:'aurora-galactica',gameTitle:'Aurora Galactica'};
    await window.AuroraReplayStore.saveReplay(copy);await window.openMovieReplayById(copy.id);
    return{originalId:id,copyId:copy.id,blobBytes:copy.blob.size,metadata:document.getElementById('moviePlaybackMeta')?.textContent};
   },replayId);
   assert(/Aurora Galactica/i.test(row.fixture.metadata),'Negative fixture did not alter replay label');
   row.interpretation='Video UI trusts stored metadata; it does not identify the game from video content. Negative control, not tamper rejection.';
   await page.evaluate(async()=>{window.closeMoviePanel();await window.AuroraReplayStore.deleteReplay('offline-wrong-game-fixture');});
   assert.deepEqual(await stores(),before);
  });
  await check('exit-controls',async row=>{
   assert(replayId,'Capture dependency unavailable');
   await page.evaluate(async id=>window.openMovieReplayById(id),replayId);
   await page.locator('#movieCloseToWaitBtn').click();
   assert.equal(await page.evaluate(()=>window.isMoviePanelOpen()),false);
   await page.keyboard.press('Enter');
   row.started=await page.evaluate(()=>window.__galagaHarness__.state());assert(row.started.started);
   assert(!row.started.watchMode,'Replay exit started Watch instead of human play');
   row.humanSessionId=await page.evaluate(()=>REC.id);
   await page.evaluate(()=>window.__galagaHarness__.advanceFor(2));
   row.before=await page.evaluate(()=>window.__galagaHarness__.inputState());
   await page.keyboard.down('ArrowRight');await page.evaluate(()=>window.__galagaHarness__.advanceFor(.3));await page.keyboard.up('ArrowRight');
   row.moved=await page.evaluate(()=>window.__galagaHarness__.inputState());assert(row.moved.playerX>row.before.playerX);
   row.fireBounds=await page.evaluate(()=>({sessionId:REC.id,startIndex:REC.events.length,startTime:recTime()}));
   assert.equal(row.fireBounds.sessionId,row.humanSessionId,'Human session changed before Space input');
   await page.keyboard.down('Space');await page.evaluate(()=>window.__galagaHarness__.advanceFor(.2));await page.keyboard.up('Space');
   Object.assign(row.fireBounds,await page.evaluate(()=>({endSessionId:REC.id,endIndex:REC.events.length,endTime:recTime()})));
   row.released=await page.evaluate(()=>window.__galagaHarness__.inputState());assert(!row.released.keys.includes('Space')&&!row.released.keys.includes('ArrowRight'));
   await page.evaluate(()=>window.__galagaHarness__.export());await Promise.all(downloads);
   const sessions=fs.readdirSync(out).filter(f=>f.startsWith('neo-galaga-session-')&&f.endsWith('.json')&&!f.endsWith('-system-status.json')).map(f=>JSON.parse(fs.readFileSync(path.join(out,f))).session);
   assertHumanFiring(sessions,row.fireBounds);
   assert.deepEqual(await stores(),before);
  });
  await Promise.all(downloads);report.pageErrors=errors;report.recorderEvents=await page.evaluate(()=>window.__replayRecorderEvents);assert.deepEqual(errors,[]);
  report.scoreWrites=await page.evaluate(()=>window.__replayScoreWrites);report.postBootScoreWrites=report.scoreWrites.slice(report.bootScoreWrites.length);
  assert.deepEqual(report.postBootScoreWrites,[],'Replay changed score storage');
 });}catch(e){report.error=String(e.stack||e);}
 finally{
  report.inputUnchanged=inventory(root).sha256===input.sha256;
  report.toolsUnchanged=inventory(path.resolve(__dirname,'..')).sha256===report.tools.sha256;
  report.passed=!report.error&&report.inputUnchanged&&report.toolsUnchanged&&report.cases.length===5&&report.cases.every(c=>c.passed);
  report.artifacts=inventory(out);
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
 console.log(JSON.stringify({out,passed:report.passed,cases:report.cases.map(c=>({name:c.name,passed:c.passed,error:c.error?.split('\n')[0]})),error:report.error}));
 if(!report.passed)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
