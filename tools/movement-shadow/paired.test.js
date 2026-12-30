'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {replay}=require('./moving');
const {measure}=require('./paired');
const evidence=require('./paired-evidence.json');

test('paired panel reproduces every row and retained trace',()=>{
  assert.deepEqual(measure(),evidence);
  for(const split of [evidence.development,evidence.heldOut]){
    for(const row of split.rows)for(const key of ['shadow','brake','frozen']){
      const control=row[key];
      assert.equal(row.hits,control.hits-control.saved+control.newHits);
    }
  }
});

test('repair all original Professional failures without hiding replacement failures',()=>{
  const singles=evidence.development.rows.filter(row=>!row.pair);
  assert.equal(singles.reduce((n,r)=>n+r.repaired,0),28);
  assert.equal(singles.reduce((n,r)=>n+r.shadow.newHits,0),2);
  const old=require('./moving-evidence.json').examples.regressed.fixture;
  assert.equal(replay(old,'brake').hit,true);
  assert.equal(replay(old,'padded').hit,false);
});

test('held-out regression remains visible against shadow',()=>{
  const fixture={name:'professional',kind:'body',sign:-1,phase:2,offset:37,heldOut:true};
  assert.equal(replay(fixture,'shadow').hit,false);
  assert.deepEqual(replay(fixture,'padded'),{hit:true,actions:[-1,1,-1,-1,-1]});
});

test('second threat influences trajectory; hidden turn cannot change earlier choices',()=>{
  const f={name:'professional',kind:'body',phase:0,sign:1,offset:44,pair:true};
  const actions=changes=>replay({...f,...changes},'padded').actions;
  assert.deepEqual(actions({}).slice(0,5),actions({kind:'turn'}).slice(0,5));
  assert.notDeepEqual(actions({}),actions({pair:false}));
  assert.deepEqual(replay({...f,name:'expert'},'brake'),replay({...f,name:'expert'},'padded'));
});
