'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const legacyMovement=require('./fixtures/player-movement-3439042e');
const flow=fs.readFileSync(path.join(__dirname,'../../src/js/05-player-flow.js'),'utf8');
const section=(start,end)=>{
  const a=flow.indexOf(start),b=end?flow.indexOf(end,a+start.length):flow.length;
  assert(a>=0&&b>a,`Missing executable section: ${start}`);
  return flow.slice(a,b);
};
const player=(extra={})=>({x:140,vx:0,s:440,accel:12,decel:18,manualTapSpeed:248,
  manualTapWindow:.072,manualReverseWindow:.11,spawn:0,captured:false,returning:false,
  inputResetHoldT:0,...extra});
function context(){
  const ctx=vm.createContext({PLAY_W:280,cl:(v,a,b)=>Math.max(a,Math.min(b,v)),keys:{},
    movementLeftCodes:()=>['ArrowLeft','KeyA','KeyZ'],movementRightCodes:()=>['ArrowRight','KeyD','KeyC'],
    keyHeldMs:()=>100,playerMovementHalfWidth:p=>p.dual?18:11,playerHitbox:()=>({w:7,h:6}),
    isAuroraRuntimeState:()=>true,harnessPersonaCfg:s=>s.persona||null,
    logProfessionalHandoff(){},runHarnessPlayer(){ctx.botCalls++;},runAttractPlayer(){ctx.attractCalls++;},
    shoot(){ctx.shots++;},botCalls:0,attractCalls:0,shots:0});
  vm.runInContext(section('function stepPlayerMovement(',null),ctx);
  return ctx;
}

for(const dt of [1/240,1/120,1/60,.033,1/30,.001,0]){
  test(`human extraction exactly preserves frozen motion at dt=${dt}`,()=>{
    const ctx=context();
    for(const hw of [11,18]) for(const x of [hw+2,hw+2.01,140,278-hw-.01,278-hw])
      for(const vx of [-440,-248,-8,-7.99,0,7.99,8,248,440]) for(const axis of [-1,0,1])
        for(const held of [0,.001,71.999,72,72.001,109.999,110,110.001,500]){
          const p=player({x,vx}),before=JSON.stringify(p);
          const expected=legacyMovement({...p},axis,held,dt,hw);
          const actual=ctx.stepPlayerMovement(p,axis,held,dt,hw);
          assert.equal(actual.x,expected.x);assert.equal(actual.vx,expected.vx);
          assert.equal(JSON.stringify(p),before,'Prediction mutated input');
        }
  });
}
test('mixed timestep hold/reverse/release traces preserve human motion exactly',()=>{
  const ctx=context();
  for(const dual of [false,true]){
    const p=player({dual}),oracle={...p},hw=dual?18:11;
    let age=0,previousAxis=0;
    for(let tick=0;tick<600;tick++){
      const axis=[1,-1,0,-1,1,0][Math.floor(tick/20)%6];
      const dt=[1/240,1/60,.033,1/120][tick%4],previousAge=age;
      age=axis?(axis===previousAxis?age:0)+dt*1000:0;
      if(axis&&axis===previousAxis)assert(age>previousAge);
      previousAxis=axis;
      Object.assign(p,ctx.stepPlayerMovement(p,axis,age,dt,hw));
      legacyMovement(oracle,axis,age,dt,hw);
      assert.equal(p.x,oracle.x);assert.equal(p.vx,oracle.vx);
    }
  }
});
for(const code of ['ArrowLeft','KeyA','KeyZ','ArrowRight','KeyD','KeyC']){
  test(`real control adapter uses kernel for ${code}`,()=>{
    const ctx=context(),p=player(),axis=['ArrowLeft','KeyA','KeyZ'].includes(code)?-1:1;
    const expected=legacyMovement({...p},axis,100,1/60,11);
    ctx.keys[code]=true;ctx.updatePlayerControl({attract:false},1/60,p);
    assert.equal(p.x,expected.x);assert.equal(p.vx,expected.vx);
  });
}
test('simultaneous opposite aliases coast and Space retains human firing',()=>{
  const ctx=context(),p=player({vx:100}),expected=legacyMovement({...p},0,0,1/60,11);
  Object.assign(ctx.keys,{KeyZ:true,KeyD:true,Space:true});
  ctx.updatePlayerControl({},1/60,p);
  assert.equal(p.x,expected.x);assert.equal(p.vx,expected.vx);assert.equal(ctx.shots,1);
});
for(const mode of ['watch','rival','attract','spawn','captured','returning','reset']){
  test(`${mode} ownership and lifecycle gates remain outside the human kernel`,()=>{
    const ctx=context(),p=player(),s={persona:{name:'expert'}};
    ctx.keys.ArrowRight=true;ctx.keys.Space=true;
    if(mode==='watch')s.watchMode=true;
    if(mode==='rival')s.playerTwo={enabled:true,activeTurn:'p2'};
    if(mode==='attract')s.attract=true;
    if(mode==='spawn')p.spawn=1;
    if(mode==='captured')p.captured=true;
    if(mode==='returning')p.returning=true;
    if(mode==='reset'){p.inputResetHoldT=.24;p.vx=100;}
    ctx.updatePlayerControl(s,1/60,p);
    assert.equal(p.x,140);assert.equal(p.vx,0);
    assert.equal(ctx.botCalls,['watch','rival'].includes(mode)?1:0);
    assert.equal(ctx.attractCalls,mode==='attract'?1:0);
    assert.equal(ctx.shots,['spawn','captured','returning'].includes(mode)?1:0);
  });
}
test('restored human lane velocity is used without mutation of other lane',()=>{
  const ctx=context(),p=player({x:100,vx:-150}),rival=player({x:200,vx:50});
  const before=JSON.stringify(rival),expected=legacyMovement({...p},1,100,1/60,11);
  ctx.keys.ArrowRight=true;
  ctx.updatePlayerControl({playerTwo:{enabled:true,activeTurn:'p1',p2:rival}},1/60,p);
  assert.equal(p.x,expected.x);assert.equal(p.vx,expected.vx);assert.equal(JSON.stringify(rival),before);
});
