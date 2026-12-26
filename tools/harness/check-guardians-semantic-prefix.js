#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {withHarnessPage}=require('./browser-check-util');
const {createFrozenOutput}=require('./frozen-output');
const {inventory,digest}=require('../testing/run-evidence');
const [bundle,sessionFile,originalFile,output]=process.argv.slice(2);
assert(output,'Usage: node check-guardians-semantic-prefix.js BUNDLE SESSION_JSON RECORD_EXPORT_JSON NEW_OUTPUT');
const {root,out}=createFrozenOutput(bundle,output);
const source=fs.readFileSync(path.join(__dirname,'run-gameplay.js'),'utf8');
const sandbox={fs,path};vm.createContext(sandbox);
vm.runInContext(source.slice(source.indexOf('function inferConfig('),source.indexOf('function specFromScenario(')),sandbox);
const spec=JSON.parse(JSON.stringify(sandbox.specFromSession(path.resolve(sessionFile))));
const original=JSON.parse(fs.readFileSync(originalFile));
const report={spec,input:inventory(root),build:JSON.parse(fs.readFileSync(path.join(root,'build-info.json'))),
 hashes:Object.fromEntries([__filename,path.join(__dirname,'run-gameplay.js'),path.join(__dirname,'browser-check-util.js'),path.join(__dirname,'browser-launch.js'),sessionFile,originalFile].map(f=>[path.resolve(f),digest(fs.readFileSync(f))])),
 comparisons:[],limitations:['Semantic four-second prefix only, not full-state or full-career equivalence.',
 'Original checkpoints recorded score/lives/stage only; original game ownership is supported by opening/export/score event identities, not an independently sampled original gameKey at every quarter-second.',
 'Native capture disabled; no video, audio equivalence, playback metadata or movie-exit acceptance. No synthetic video.']};
fs.copyFileSync(__filename,path.join(out,'method.js'));
async function main(){
 try{
  assert.equal(spec.config.gameKey,'galaxy-guardians-preview');assert.equal(spec.actions.length,0);
  assert.equal(original.sequence.length,16);
  await withHarnessPage({root,offline:true,skipStart:true,seed:spec.seed,viewport:{width:1100,height:1000}},async({page,browser})=>{
   report.browser=browser.version();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.evaluate(()=>{
    window.__semanticWrites=[];
    for(const method of ['setItem','removeItem','clear']){
     const original=Storage.prototype[method];Storage.prototype[method]=function(...args){
      if(method==='clear'||/Top10|ScoreHistory|Best/.test(String(args[0])))window.__semanticWrites.push({method,key:String(args[0]||'')});
      return original.apply(this,args);
     };
    }
    window.__auroraHarnessDisableRecording=1;window.__platinumHarnessDisableRecording=1;
   });
   const stores=()=>page.evaluate(()=>Object.fromEntries(['aurora-galactica','galaxy-guardians-preview'].map(k=>[k,{rows:window.__galagaHarness__.localScoreRows(k),history:window.__galagaHarness__.localScoreHistory(k)}])));
   report.storesBefore=await stores();
   await page.evaluate(()=>{window.__galagaHarness__.showFrontDoor();installGamePack('aurora-galactica',{persist:false});});
   report.beforeGame=await page.evaluate(()=>currentGamePackKey());assert.equal(report.beforeGame,'aurora-galactica');
   await page.evaluate(spec=>window.__galagaHarness__.start({...spec.config,seed:spec.seed,controlledClock:true,autoVideo:false}),spec);
   for(let i=0;i<16;i++){
    const actual=await page.evaluate(()=>{
     const h=window.__galagaHarness__;h.advanceFor(.25);const g=h.guardiansState(),s=h.state();
     return {score:g.score,lives:g.lives,stage:g.stage,gameKey:currentGamePackKey(),simT:s.simT,watchMode:s.watchMode,watchPersona:s.watchPersona,watchScope:s.watchScope,recording:s.recording};
    });
    const expected={...original.sequence[i],gameKey:spec.config.gameKey};
    const passed=Object.entries(expected).every(([k,v])=>actual[k]===v)&&actual.simT===(i+1)/4&&actual.watchMode===true&&actual.watchPersona===spec.config.persona&&actual.watchScope===spec.config.watchScope&&!actual.recording;
    report.comparisons.push({t:(i+1)/4,expected,actual,passed});
   }
   report.storesAfter=await stores();report.scoreWrites=await page.evaluate(()=>window.__semanticWrites);report.pageErrors=errors;
   await page.screenshot({path:path.join(out,'prefix-end.png')});
   assert.deepEqual(report.storesAfter,report.storesBefore);assert.deepEqual(report.scoreWrites,[]);assert.deepEqual(errors,[]);
   assert(report.comparisons.every(r=>r.passed),'Quarter-second comparison mismatch');
  });
  report.browserClosed=true;
 }catch(e){report.error=String(e.stack||e);}
 report.inputUnchanged=inventory(root).sha256===report.input.sha256;
 report.passed=!report.error&&report.inputUnchanged&&report.browserClosed&&report.comparisons.length===16;
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({out,passed:report.passed,comparisons:report.comparisons.length,error:report.error}));
 if(!report.passed)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
