#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {digest,sourceIdentity,newRun,writeJson}=require('../testing/run-evidence');

function section(text,start,end){
  const a=text.indexOf(start),b=text.indexOf(end,a+start.length);
  assert(a>=0&&b>a,`Missing executable section: ${start}`);
  return text.slice(a,b);
}
function measure(){
  const sources=Object.fromEntries(['00-boot.js','05-player-flow.js','05-player-combat.js',
    '07-capture-rescue.js','14-entity-model.js','21-render-board.js'].map(name=>
    [name,fs.readFileSync(path.join(__dirname,'../../src/js',name),'utf8')]));
  const boot=sources['00-boot.js'],flow=sources['05-player-flow.js'],render=sources['21-render-board.js'];
  const ctx=vm.createContext({cl:(v,a,b)=>Math.max(a,Math.min(b,v)),
    ex(){},logEvent(){},enemyRef:e=>({id:e.id}),loseShip:s=>{s.testHits++;}});
  vm.runInContext([
    section(boot,'const PLAY_W=','const STAGE1_SCRIPT='),
    section(boot,'const playLane=','const snapshot='),
    section(boot,'function isAuroraRuntimeState(','window.createAuroraRuntimeState='),
    section(render,'function enemyDims(','function enemyUnrotatedCullExtent('),
    section(render,'function enemyCollisionHitbox(','function playerMovementHalfWidth('),
    section(sources['14-entity-model.js'],'function enemyHasCaptureState(','function enemyChallengeUpperBandY('),
    section(sources['07-capture-rescue.js'],'function hasCarriedFighter(','function capturePlayer('),
    section(flow,'function harnessExpertBodyVeto(','function runHarnessPlayer('),
    section(flow,'function stepPlayerMovement(','function updatePlayerControl('),
    section(sources['05-player-combat.js'],'function updateEnemyBullets(','function updateReleasedCapture(')
  ].join('\n'),ctx);
  const report={schemaVersion:1,source:sourceIdentity(),methodSha256:digest(fs.readFileSync(__filename)),
    sourceHashes:Object.fromEntries(Object.entries(sources).map(([k,v])=>[k,digest(v)])),
    limitation:'Forced static-hazard diagnostic, not a full career, human reaction model, or promotion qualification. Bot inertia is NOT enabled in runtime.',
    cases:[]};
  for(const mirrored of [false,true]) for(const dt of [1/120,1/60,1/30]){
    const p={x:mirrored?160:120,y:335,vx:(mirrored?-1:1)*369.6,s:440,
      accel:12,decel:18,manualTapSpeed:248,manualTapWindow:.072,manualReverseWindow:.11,
      spawn:0,captured:false,returning:false};
    const s={p,stage:6,challenge:false,pb:[],eb:[],lives:2,simT:1,captureCountStage:0,
      e:[{id:1,x:mirrored?147:133,y:335,hp:1,t:'bee',dive:1}],testHits:0};
    const cfg={name:'expert',moveMul:.84},preferred=mirrored?-1:1;
    ctx.S=s;
    const axis=ctx.harnessResolveHazardAxis(s,p,cfg,preferred,dt);
    const hp=ctx.playerHitbox();
    const legacyX=ctx.cl(p.x+axis*p.s*dt*cfg.moveMul,hp.w+2,280-hp.w-2);
    const proposed=ctx.stepPlayerMovement({...p,s:p.s*cfg.moveMul,
      manualTapSpeed:p.manualTapSpeed*cfg.moveMul},axis,axis?dt*1000:0,dt,11);
    const hitAt=x=>{
      const trial=structuredClone(s);trial.p.x=x;ctx.S=trial;
      ctx.updateEnemyBullets(trial,dt,trial.p);ctx.updateEnemyBodyCollisions(trial,trial.p);
      return trial.testHits>0;
    };
    report.cases.push({mirrored,dt,preferred,selectedAxis:axis,initial:{...p},
      enemy:{...s.e[0]},legacyX,proposed:{...proposed},
      legacyCollision:hitAt(legacyX),inertiaCollision:hitAt(proposed.x),
      endpointError:proposed.x-legacyX});
  }
  report.falseSafeCases=report.cases.filter(c=>!c.legacyCollision&&c.inertiaCollision).length;
  report.diagnosticPassed=report.falseSafeCases===0;
  report.botMigrationQualified=false;
  report.remainingQualification='Predictor alignment, lifecycle ownership and unchanged full-career gates are required even if these six fixtures pass.';
  return report;
}
if(require.main===module){
  const report=measure(),out=newRun('movement-contract',process.argv[2]);
  writeJson(path.join(out,'report.json'),report);
  console.log(JSON.stringify({out,falseSafeCases:report.falseSafeCases,
    botMigrationQualified:report.botMigrationQualified,limitation:report.limitation},null,2));
}
module.exports={measure};
