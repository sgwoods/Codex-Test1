#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {withHarnessPage}=require('./browser-check-util');
const {inventory,digest,sourceIdentity}=require('../testing/run-evidence');
const {createFrozenOutput}=require('./frozen-output');
const {summarize}=require('./measure-ending-timeline');
const [input,output,mode='matrix']=process.argv.slice(2);
assert(input&&output,'Usage: node tools/harness/measure-ending-audio.js BUNDLE NEW_OUTPUT [smoke|matrix|enter-tail]');
const {root,out}=createFrozenOutput(input,output);
const before=inventory(root);
const fixture=fs.readFileSync(path.join(__dirname,'ending-measurement-fixture.js'),'utf8');
const bundle=path.join(out,'derived-input');fs.cpSync(root,bundle,{recursive:true});
const original=fs.readFileSync(path.join(bundle,'index.html'),'utf8');
const marker='// Harness hooks and startup loop.';
assert.equal(original.split(marker).length,2);
fs.writeFileSync(path.join(bundle,'index.html'),original.replace(marker,fixture+'\n'+marker));
const derived=inventory(bundle);
const report={source:sourceIdentity(),originalInput:before,derivedInput:derived,methodHashes:{},cases:[],limitations:[
 'Controlled lethal-bullet fixture, not natural career. Rival lanes initialized without authentication.',
 'Score/account persistence intercepted. Offline context allows localhost GET/HEAD only.',
 'PCM is post-volume sfx.bus, not device output; actual recorder WebM also retained including recorder keepalive.',
 'ScriptProcessor2048 callbacks add observation latency; AudioContext timestamps and callback sample maps retained.',
 'Cold means app decode cache cleared after priming, not cold OS disk/network. No artificial transport delay.',
 'No runtime audio crop/window changes or reference-phrase completeness claim.'
]};
for(const name of ['measure-ending-audio.js','ending-measurement-fixture.js','measure-ending-timeline.js','browser-check-util.js','browser-launch.js','frozen-output.js']){
 const file=path.join(__dirname,name);report.methodHashes[name]=digest(fs.readFileSync(file));fs.copyFileSync(file,path.join(out,name));
}
const plans=mode==='smoke'?[{temperature:'warm',action:'unattended',repeat:1}]:mode==='enter-tail'?
 ['warm','cold'].flatMap(temperature=>[1,2].map(repeat=>({temperature,action:'enter',repeat,extendedObservation:true}))):
 ['warm','cold'].flatMap(temperature=>['unattended','enter','restart','rival'].flatMap(action=>[1,2].map(repeat=>({temperature,action,repeat}))));
(async()=>{
 try{
  for(const plan of plans){
   const name=`${plan.temperature}-${plan.action}-${plan.repeat}`,dir=path.join(out,name);fs.mkdirSync(dir);
   const row={...plan,name};report.cases.push(row);
   await withHarnessPage({root:bundle,offline:true,skipStart:true,viewport:{width:1100,height:1000}},async({page,browser,context})=>{
    row.browser=browser.version();row.errors=[];page.on('pageerror',e=>row.errors.push(String(e)));
    row.requests=[];page.on('request',r=>row.requests.push({url:r.url(),method:r.method()}));
    // Disable HTTP cache in addition to the explicitly cleared app decode entry.
    const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    row.initial=await page.evaluate(plan=>window.__endingMeasure.setup({temperature:plan.temperature,rival:plan.action==='rival'}),plan);
    assert.equal(row.initial.theme,'galaga-reference-assets');assert(row.initial.recording);
    row.collision=await page.evaluate(()=>window.__endingMeasure.collide());
    if(plan.action==='rival'){
     assert(row.collision.started);assert.equal(row.collision.turn,'p1');
     row.handoff=await page.evaluate(async()=>{
      const h=window.__galagaHarness__,m=window.__endingMeasure,start=performance.now();let ticks=0;
      while(m.state().turn!=='p2'&&performance.now()-start<3000){await new Promise(r=>setTimeout(r,1000/60));h.advanceFor(1/60);ticks++;}
      return {ticks,elapsedMs:performance.now()-start,state:m.state()};
     });
     assert.equal(row.handoff.state.turn,'p2');
     row.finalCollision=await page.evaluate(()=>window.__endingMeasure.collide());
     assert.equal(row.finalCollision.started,false);
    }else assert.equal(row.collision.started,false);
    if(plan.action==='enter'||plan.action==='restart'){
     await page.waitForTimeout(1000);
     if(plan.action==='enter'){await page.keyboard.press('Enter');row.afterEnter=await page.evaluate(()=>window.__endingMeasure.state());assert.equal(row.afterEnter.phase,'scoreboard');}
     else {row.restart=await page.evaluate(()=>window.__endingMeasure.restart());assert(row.restart.started);}
     await page.waitForTimeout(plan.extendedObservation?9500:7000);
    }else await page.waitForTimeout(8000);
    const data=await page.evaluate(()=>window.__endingMeasure.finish());
    fs.writeFileSync(path.join(dir,'bus.f32le'),Buffer.from(data.pcmBase64,'base64'));delete data.pcmBase64;
    for(const r of data.recordings){const bytes=Buffer.from(r.base64,'base64');r.bytes=bytes.length;fs.writeFileSync(path.join(dir,`recorder-${r.id}.webm`),bytes);delete r.base64;}
    fs.writeFileSync(path.join(dir,'timeline.json'),JSON.stringify(data,null,2)+'\n');
    row.timing=summarize(data.events);row.files=inventory(dir);
    assert(data.recordings.some(r=>r.id>0&&r.bytes>1000),'Actual run recorder produced no usable bytes');
    assert.equal(row.errors.length,0);assert(row.timing.endingStarts.length>0,'No actual ending source start');
    assert(row.timing.recorderStops.length>0,'No actual recorder-stop call');
    row.completed=true;
   });
   console.log(JSON.stringify({name,timing:row.timing}));
   fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2)+'\n');
  }
  assert.equal(inventory(root).sha256,before.sha256);assert.equal(inventory(bundle).sha256,derived.sha256);
  report.completed=true;
 }catch(e){report.error=String(e.stack||e);process.exitCode=1;}
 fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2)+'\n');
 fs.writeFileSync(path.join(out,'output-inventory.json'),JSON.stringify(inventory(out),null,2)+'\n');
})();
