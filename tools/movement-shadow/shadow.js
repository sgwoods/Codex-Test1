#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');

function section(text,start,end){
  const a=text.indexOf(start),b=text.indexOf(end,a+start.length);
  assert(a>=0&&b>a,`Missing executable section: ${start}`);
  return text.slice(a,b);
}
function runtime(){
  const sources=Object.fromEntries(['00-boot.js','05-player-flow.js','05-player-combat.js',
    '07-capture-rescue.js','14-entity-model.js','21-render-board.js'].map(name=>
    [name,fs.readFileSync(path.join(__dirname,'../../src/js',name),'utf8')]));
  const boot=sources['00-boot.js'],flow=sources['05-player-flow.js'],render=sources['21-render-board.js'];
  const ctx=vm.createContext({cl:(v,a,b)=>Math.max(a,Math.min(b,v)),
    keys:{},movementLeftCodes:()=>['left'],movementRightCodes:()=>['right'],
    keyHeldMs:()=>ctx.held,harnessPersonaCfg:()=>null,logProfessionalHandoff(){},
    ex(){},logEvent(){},enemyRef:e=>({id:e.id}),loseShip:s=>{s.testHits++;}});
  vm.runInContext([
    section(boot,'const PLAY_W=','const STAGE1_SCRIPT='),
    section(boot,'const playLane=','const snapshot='),
    section(boot,'function isAuroraRuntimeState(','window.createAuroraRuntimeState='),
    section(render,'function enemyDims(','function enemyUnrotatedCullExtent('),
    section(render,'function enemyCollisionHitbox(','const AURORA_SHIP_GLYPH_BOUNDS'),
    section(sources['14-entity-model.js'],'function enemyHasCaptureState(','function enemyChallengeUpperBandY('),
    section(sources['07-capture-rescue.js'],'function hasCarriedFighter(','function capturePlayer('),
    section(flow,'const HARNESS_PERSONAS=', 'const PLAYER_TWO_PERSONA_ORDER'),
    section(flow,'function harnessExpertBodyVeto(','function runHarnessPlayer('),
    section(flow,'function stepPlayerMovement(','function updatePlayerControl('),
    section(flow,'function updatePlayerControl(', '\n}')+'\n}',
    section(sources['05-player-combat.js'],'function updateEnemyBullets(','function updateReleasedCapture(')
  ].join('\n'),ctx);
  const configs=vm.runInContext('HARNESS_PERSONAS',ctx);
  const hash=createHash('sha256').update(JSON.stringify(sources)).digest('hex');

  function advance(p,owner,axis,dt){
    const scale=owner==='human'?1:configs[owner].moveMul;
    const held=axis?dt*1000+(owner===p.owner&&axis===p.axis?p.held:0):0;
    const subject={...p,s:p.s*scale,manualTapSpeed:p.manualTapSpeed*scale};
    const movement=ctx.stepPlayerMovement(subject,axis,held,dt,ctx.playerMovementHalfWidth(p));
    return {...p,...movement,owner,axis,held};
  }

  function project(p,owner,axis,steps){
    for(const dt of steps)p=advance(p,owner,axis,dt);
    return p.x;
  }
  // Compile independent policy closures. Fail closed if either endpoint changes.
  const policy=section(flow,'function harnessExpertBodyVeto(','function runHarnessPlayer(');
  let shadow=policy;
  for(const suffix of ['', '*step']){
    const expr='cl(p.x+axis*p.s*dt*cfg.moveMul'+suffix+',hp.w+2,PLAY_W-hp.w-2)';
    assert.equal(shadow.split(expr).length,2);
    shadow=shadow.replace(expr,'project(p,cfg.name,axis,times.slice(0,'+(suffix?'step':'1')+'))');
  }
  shadow=shadow.replaceAll('*dt*step','*elapsedAt(step)');
  const compile=body=>vm.runInContext('(project,times,elapsedAt)=>{'+body+
    '\nreturn harnessResolveHazardAxis;}',ctx);
  const frozen=compile(policy)(),candidate=compile(shadow);
  const actuator=section(flow,'function runHarnessPlayer(',' const attackables=');
  const move=vm.runInContext('(p,axis,dt,cfg)=>{const hp=playerHitbox();'+
    actuator.slice(actuator.lastIndexOf(' p.x=cl('))+'return p.x;}',ctx);

  function decide(state,name,preferred,times,inertial,memory){
    const trial=structuredClone(state);
    ctx.S=trial;
    const cfg=configs[name],dt=times[0];
    const resolver=inertial?candidate(project,times,n=>times.slice(0,n).reduce((a,b)=>a+b)):frozen;
    const axis=resolver(trial,trial.p,cfg,preferred,dt);
    if(memory)memory.hHazardObservation=trial.p.hHazardObservation;
    const x=inertial?project(trial.p,name,axis,[dt]):move(trial.p,axis,dt,cfg);
    return {axis,x};
  }

  function collision(state,x,dt){
    const trial=structuredClone(state);
    ctx.S=trial;
    trial.p.x=x;
    trial.testHits=0;
    ctx.updateEnemyBullets(trial,dt,trial.p);
    ctx.updateEnemyBodyCollisions(trial,trial.p);
    return trial.testHits>0;
  }

  function manual(p,owner,axis,dt,held){
    const scale=owner==='human'?1:configs[owner].moveMul;
    const subject={...p,s:p.s*scale,manualTapSpeed:p.manualTapSpeed*scale};
    ctx.keys={left:axis<0,right:axis>0};
    ctx.held=held;
    ctx.S={p:subject,e:[],pb:[],eb:[]};
    ctx.updatePlayerControl(ctx.S,dt,subject);
    return {x:subject.x,vx:subject.vx};
  }
  return {hash,advance,project,decide,collision,manual,configs,
    playerBox:ctx.playerHitbox,bodyBox(state,e){ctx.S=state;return ctx.enemyCollisionHitbox(e);}};
}
module.exports={runtime};
