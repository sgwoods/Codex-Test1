'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {launchHarnessBrowser}=require('../harness/browser-launch');
const paired=require('./paired.json');

async function main(){
  const html=fs.readFileSync(process.argv[2]||'dist/dev/index.html','utf8');
  for(const [file,digest] of Object.entries(paired.sources)){
    const code=fs.readFileSync('src/js/'+file,'utf8');
    assert.equal(createHash('sha256').update(code).digest('hex'),digest);
    assert(html.includes(code.trim()),file);
  }
  const browser=await launchHarnessBrowser();
  try{
    const url='http://127.0.0.1:8785/index.html';
    const page=await browser.newPage({serviceWorkers:'block'});
    const hook=async seed=>{
        harnessClockControlled=1;
        installGamePack('galaxy-guardians-preview',{persist:false});
        const original=guardiansPersonaEffectiveCfg,score=guardiansPersonaTargetScore;
        guardiansPersonaEffectiveCfg=(s,c)=>({...original(s,c),safeLane:1,holdFireDuringUrgentThreat:0});
        guardiansPersonaTargetScore=(a,s,c)=>{
          if(a.mode==='diving')return score(a,s,c)+500;
          if(s.aliens.filter(x=>x.hp>0).length>10&&a.role==='flagship')return -1000;
          return score(a,s,c);
        };
        startGalaxyGuardiansDevPreview({watchMode:true,watchPersona:'professional',seed,maxPlayableStage:3});
        const s=GALAXY_GUARDIANS_ACTIVE_DEV_STATE;
        if(!S.watchMode||S.watchPersona!=='professional'||s.rngSeed!==seed)throw Error('Watch launch mismatch');
        const step=stepGalaxyGuardiansRuntime;
        let ticks=0, tape='';
        stepGalaxyGuardiansRuntime=(world,dt,i)=>{
          tape+=JSON.stringify([ticks,Number(i.right)-Number(i.left),Number(i.fire),world.player.x,world.score,world.lives,world.stage]);
          return step(world,dt,i);
        };
        while(!s.gameOver&&ticks<43200){
          updateGalaxyGuardiansDevPreview(1/60);
          if(ticks%600===0)draw();
          ticks++;
        }
        const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(tape));
        return {ticks,score:s.score,lives:s.lives,reason:s.gameOverReason||'time_cap',
          trace:Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')};
    };
    const marker='// Generated from src/js/*.js';
    assert(html.includes(marker));
    const body=html.replace(marker,()=>marker+'\nwindow.__pairedWatch='+hook.toString()+';');
    await page.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body}):r.abort());
    for(const row of paired.rows){
      await page.goto(url,{waitUntil:'domcontentloaded'});
      const result=await page.evaluate(seed=>window.__pairedWatch(seed),row.seed);
      for(const k of Object.keys(result))assert.equal(result[k],row.pursuit[k],row.seed+' '+k);
      console.log(row.seed,result.ticks,result.score,'matched');
    }
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
