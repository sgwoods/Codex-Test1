'use strict';
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {machine,sources} = require('./ticks');

function run(seed, profile, watch=false) {
  const {ctx,state:s} = machine(null,seed,3);
  const persona = profile==='expert' ? profile : 'professional';
  if (profile==='candidate') {
    const original=ctx.guardiansPersonaEffectiveCfg;
    ctx.guardiansPersonaEffectiveCfg=(state,cfg)=>({
      ...original(state,cfg),safeLane:1,holdFireDuringUrgentThreat:0
    });
  }
  const hash=createHash('sha256');
  let ticks=0, firstLoss=null;
  const step=ctx.stepGalaxyGuardiansRuntime;
  ctx.stepGalaxyGuardiansRuntime=(state,dt,input)=>{
    const {x,y}=state.player;
    const lives=state.lives;
    const axis=Number(input.right)-Number(input.left);
    hash.update(JSON.stringify([ticks,axis,Number(input.fire),x,state.score,lives,state.stage]));
    const nearest = list=>list.map(e=>[Math.round(e.x-x),Math.round(e.y-y)])
      .sort(([a,b],[c,d])=>a*a+b*b-c*c-d*d)[0]||null;
    const before=firstLoss?null:{
      tick:ticks,x:Math.round(x),axis,
      shot:nearest(state.enemyShots.filter(e=>e.active!==0)),
      dive:nearest(state.aliens.filter(e=>e.hp>0&&['diving','wrapping'].includes(e.mode)))
    };
    step(state,dt,input);
    if (!firstLoss && state.lives<lives) firstLoss=before;
  };
  if (watch) {
    Object.assign(ctx,{S:{watchMode:true,watchPersona:persona,harnessPersona:persona},
      keys:{ArrowRight:true},__state:s,stopRunRecording(){},advanceSharedStarfield(){}});
    vm.runInContext('GALAXY_GUARDIANS_ACTIVE_DEV_STATE=__state;syncGalaxyGuardiansShellState=mirrorGalaxyGuardiansRuntimeEvents=playGalaxyGuardiansRuntimeCues=function(){};',ctx);
  }
  while(!s.gameOver && ticks<43200) {
    if(watch) ctx.updateGalaxyGuardiansDevPreview(1/60);
    else ctx.stepGalaxyGuardiansRuntime(s,1/60,ctx.galaxyGuardiansHarnessPersonaInput(s,persona));
    ticks++;
  }
  return {seed,profile,ticks,score:s.score,lives:s.lives,reason:s.gameOverReason||'time_cap',
    firstLoss,trace:hash.digest('hex')};
}

const rows=[];
for(let seed=83001;seed<=83005;seed++) {
  for(const profile of ['professional','expert','candidate']) {
    const result=run(seed,profile);
    if(profile==='candidate') assert.deepEqual(run(seed,profile,true),result);
    rows.push(result);
  }
}
const report={sources,rows};
if(process.argv.includes('--check')) assert.deepEqual(report,require('./pro-watch.json'));
else console.log(JSON.stringify(report,null,2));
