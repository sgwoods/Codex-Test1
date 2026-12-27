const test = require('node:test');
const assert = require('node:assert/strict');
const compare = require('./a8-pairs');
const data = require('../../reference-artifacts/analyses/persona-calibration-nov01/inertia-a8.json');

test('pair by panel and seed, independently of row ordering',()=>{
  const report = compare({...data,rows:[...data.rows].reverse()});
  const pro = report['professional/matched'];
  assert.equal(pro.limitedPairs,10);
  assert.equal(pro.lowerScores.length,7);
  assert.deepEqual(pro.moreShipsLost.map(p=>[p.seed,p.shipDelta,p.scoreDelta]).sort(),
    [[91003,2,-163520],[91007,3,-94490]]);
  assert.deepEqual(report['novice/matched'].newEarly.sort(),[91003,91010]);
});
test('unmatched observations fail before interpretation',()=>{
  const changed = structuredClone(data);
  changed.rows[0].seed = -1;
  assert.throws(()=>compare(changed),/missing paired seed/);
});
