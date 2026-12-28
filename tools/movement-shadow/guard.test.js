'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {measure,independent,seeds}=require('./guard');
const {fresh:consumed}=require('./joint');
const {replay}=require('./moving');
const evidence=require('./guard-evidence.json');

test('guard receipts reproduce and every old divergence is attributed',()=>{
  assert.deepEqual(measure(),evidence);
  assert.equal(evidence.consumed.failures.length,15);
  for(const f of evidence.consumed.failures){
    assert.equal(f.contact.primary,true);
    assert.equal(f.joint[0],f.padded[0]);
    assert.equal(f.joint[1],f.fixture.sign);
    assert.notEqual(f.padded[1],f.fixture.sign);
  }
});

test('fresh primaries are unique, matched, and distinct from consumed panel',()=>{
  const seen=new Set([...consumed()].map(key));
  function key(f){return JSON.stringify(Object.entries(f).sort());}
  for(const seed of seeds){
    const trials=[...independent(seed)];
    assert.equal(trials.length,900);
    for(let i=0;i<trials.length;i+=2){
      const f=trials[i];
      assert.deepEqual(trials[i+1],{...f,pair:true});
      assert.equal(seen.has(key(f)),false);
      seen.add(key(f));
      assert.equal(f.cadence.reduce((a,b)=>a+b),30);
      assert.ok(f.cadence.every(dt=>dt>=1 && dt<=4));
    }
  }
});

test('future turn and tick changes cannot alter pre-observation actions',()=>{
  for(const f of independent(seeds[0])){
    if(f.kind!=='turn')continue;
    const n=f.turnTick+1;
    const prefix=x=>replay(x,'guard').actions.slice(0,n);
    assert.deepEqual(prefix(f),prefix({...f,kind:'body',
      cadence:f.cadence.map((dt,i)=>i<n?dt:1)}));
  }
});

test('simultaneous gains and replacement failures persist for each seed',()=>{
  for(const {examples} of evidence.independent){
    for(const [key,hit] of [['saved',false],['newHits',true]]){
      const {fixture}=examples[key];
      assert.equal(replay(fixture,'joint').hit,!hit);
      assert.equal(replay(fixture,'guard').hit,hit);
    }
  }
});
