'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {observe}=require('./brake');
const {measure,replay}=require('./moving');
const evidence=require('./moving-evidence.json');

test('derive body motion only across continuous observations',()=>{
  const e={id:1,dive:1,x:120,y:300,hp:1};
  const state={stage:6,simT:1,e:[e]};
  const old={...state,simT:1-1/64,e:[{...e,x:122,y:295}]};
  const velocity=prior=>observe(state,prior).map(({vx,vy})=>[vx,vy]);
  assert.deepEqual(velocity(old),[[-128,320]]);
  for(const prior of [undefined,state,{...old,stage:5},{...old,simT:.9},
    {...old,e:[{...e,dive:0,x:119}]},{...old,e:[{...e,x:170}]}]){
    assert.deepEqual(velocity(prior),[[0,0]]);
  }
});

test('hidden turn cannot influence choices before it is observed',()=>{
  for(const name of ['expert','professional']){
    const fixture={name,phase:1,sign:1,offset:38};
    const prefix=kind=>replay({...fixture,kind},'brake').actions.slice(0,5);
    assert.equal(prefix('body').length,5);
    assert.deepEqual(prefix('body'),prefix('turn'));
  }
});

test('retain both an early reversal save and a Professional regression',()=>{
  const {saved,regressed}=evidence.examples;
  assert.equal(replay(saved.fixture,'shadow').hit,true);
  const result=replay(saved.fixture,'brake');
  assert.equal(result.hit,false);
  assert.deepEqual(result.actions.slice(0,2),[-1,1]);
  assert.equal(replay(regressed.fixture,'shadow').hit,false);
  assert.equal(replay(regressed.fixture,'brake').hit,true);
});

test('paired outcomes match the complete moving panel',()=>{
  assert.deepEqual(measure(),evidence);
});
