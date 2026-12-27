'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {measure}=require('./measure-player-movement-contract');
test('frozen Expert predictor cannot qualify inertial motion by endpoint alone',()=>{
  const result=measure();
  assert.equal(result.cases.length,6);
  assert(result.falseSafeCases>0,'Diagnostic no longer reproduces mismatch; reassess migration decision');
  assert.equal(result.botMigrationQualified,false);
  for(const mirrored of [false,true]){
    const row=result.cases.find(c=>c.mirrored===mirrored&&c.dt===1/60);
    assert.equal(row.selectedAxis,0);assert.equal(row.legacyCollision,false);
    assert.equal(row.inertiaCollision,true);
    assert(Math.abs(row.endpointError)>4);
  }
});
