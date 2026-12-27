'use strict';
const assert=require('node:assert/strict');
const r=require('./shadow').runtime();
const fixtures=require('../harness/measure-player-movement-contract').measure().cases;
assert.equal(fixtures.length,6);
const report={baseline:'f4f64ac7a816484a13bd85067a39f5b91a8fc564',runtimeSha256:r.hash};
const times=[1/120,1/60,1/30];
function trace(name,dual){
  let p={...fixtures[0].initial,dual},oracle={...p};
  const rows=[];
  // Explicit durations independent of the shadow hold accumulator.
  for(const [owner,axis,index,units] of [
    ['human',1,2,4],[name,1,0,1],[name,1,2,5],[name,1,2,9],
    [name,-1,1,2],[name,-1,0,3],[name,0,1,0],
    [name,-1,2,4],['human',-1,0,1],[name,-1,1,2]
  ]){
    const dt=times[index];
    oracle={...oracle,...r.manual(oracle,owner,axis,dt,units*1000/120)};
    p=r.advance(p,owner,axis,dt);
    assert.ok(Math.abs(p.held-units*1000/120)<1e-9);
    assert.deepEqual([p.x,p.vx],[oracle.x,oracle.vx]);
    rows.push([owner,axis,index,p.held,p.x,p.vx]);
  }
  return rows;
}

for(const name of ['expert','professional']){
  const summary=report[name]={trace:trace(name,false),controls:[],grid:{}};
  trace(name,true);
  for(const dual of [false,true]){
    const p={...fixtures[0].initial,x:260,dual};
    const wall=r.advance(p,name,1,1/30);
    assert.deepEqual([wall.x,wall.vx],[dual?260:267,0]);
  }
  const start={...fixtures[0].initial,owner:'human',axis:1,held:150};
  const fresh=r.advance(start,name,1,1/60);
  assert.notEqual(fresh.x,r.manual(start,name,1,1/60,166).x);
  assert.notEqual(r.project(start,name,-1,[1/120,1/30]),
    r.project(start,name,-1,[1/120,1/120]));

  function compare(c,e,eb,next){
    const state={p:c.initial,e,eb,pb:[],stage:6,lives:2,simT:1};
    const decide=(shadow,t=next)=>r.decide(state,name,c.preferred,[c.dt,t],shadow);
    const frozen=decide(false),shadow=decide(true);
    const hit=x=>r.collision(state,x,c.dt);
    for(const result of [frozen,shadow]){
      result.actualX=r.manual(state.p,name,result.axis,c.dt,result.axis?c.dt*1000:0).x;
      result.predictedHit=hit(result.x);
      result.hit=hit(result.actualX);
    }
    assert.equal(shadow.x,shadow.actualX);
    return {frozen,shadow,constantAxis:decide(true,c.dt).axis};
  }
  for(const c of fixtures){
    const row=compare(c,[c.enemy],[],c.dt);
    assert.equal(row.frozen.predictedHit,false);
    assert.equal(row.frozen.hit,true);
    if(name==='expert'){
      assert.equal(row.frozen.axis,c.selectedAxis);
      assert.equal(row.frozen.actualX,c.proposed.x);
    }
    summary.controls.push({dt:c.dt,mirror:c.mirrored,...row});
  }
  for(const kind of ['body','bullet']){
    const counts=summary.grid[kind]={cases:0,falseSafe:0,shadowFalseSafe:0,
      frozenHits:0,shadowHits:0,saved:0,regressed:0,mixedAxisChanges:0};
    for(const c of fixtures)for(const next of times)for(let offset=-24;offset<=24;offset++){
      const x=c.initial.x+c.preferred*offset;
      const body=kind==='body';
      const {frozen:f,shadow:s,constantAxis}=compare(c,body?[{...c.enemy,x}]:[],
        body?[]:[{x,y:330,vx:0,vy:180}],next);
      counts.cases++;
      if(!f.predictedHit&&f.hit)counts.falseSafe++;
      if(!s.predictedHit&&s.hit)counts.shadowFalseSafe++;
      if(f.hit)counts.frozenHits++;
      if(s.hit)counts.shadowHits++;
      if(f.hit&&!s.hit)counts.saved++;
      if(!f.hit&&s.hit)counts.regressed++;
      if(s.axis!==constantAxis)counts.mixedAxisChanges++;
    }
    assert.ok(counts.falseSafe>0);
    assert.equal(counts.shadowFalseSafe,0);
    assert.ok(counts.shadowHits>0&&counts.shadowHits<counts.cases);
    assert.equal(counts.regressed,0);
    assert.equal(counts.saved,name==='professional'&&kind==='bullet'?21:0);
    assert.equal(counts.mixedAxisChanges,name==='expert'?0:kind==='body'?24:56);
  }
}
if(process.argv.includes('--check'))assert.deepEqual(report,require('./evidence.json'));
console.log(JSON.stringify(report,null,2));
