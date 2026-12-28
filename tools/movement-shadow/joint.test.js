'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {measure,fresh}=require('./joint');
const {replay}=require('./moving');
const report=require('./joint-evidence.json');

test('all historical and fresh outcomes reproduce',()=>{
  assert.deepEqual(measure(),report);
});

test('attribute each original regression and retain unresolved secondary hits',()=>{
  const failures=report.failures;
  assert.equal(failures.length,22);
  assert.equal(failures.filter(f=>f.fixture.pair).length,16);
  assert.equal(failures.filter(f=>f.contact.secondary).length,10);
  for(const f of failures){
    assert.equal(f.divergence,2);
    assert.notEqual(f.contact.primary,f.contact.secondary);
    assert.equal(f.alone,f.contact.primary);
    if(f.joint.hit)assert.ok(f.contact.secondary);
  }
  assert.equal(failures.filter(f=>f.joint.hit).length,8);
});

test('matched fresh trajectories and causal prefixes',()=>{
  const trials=[...fresh()];
  assert.equal(trials.length,1800);
  for(let i=0;i<trials.length;i+=2){
    const f=trials[i+1];
    assert.deepEqual({...f,pair:false},trials[i]);
    assert.equal(f.cadence.reduce((a,b)=>a+b),30);
    if(f.kind!=='turn')continue;
    const n=f.turnTick+1;
    const prefix=x=>replay(x,'joint').actions.slice(0,n);
    assert.deepEqual(prefix(f),prefix({...f,kind:'body',
      cadence:f.cadence.map((dt,j)=>j<n?dt:1)}));
  }
});

test('fresh simultaneous win and regression against padded both persist',()=>{
  for(const [key,hit] of [['saved',false],['newHits',true]]){
    const {fixture}=report.fresh.examples[key];
    assert.equal(replay(fixture,'padded').hit,!hit);
    assert.equal(replay(fixture,'joint').hit,hit);
  }
});
