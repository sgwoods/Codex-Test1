'use strict';
const assert = require('node:assert/strict');
const {trial} = require('./ladder');
const baseline = require('./ladder.json');
assert.deepEqual(require('./ticks').sources,baseline.sources);

const variable = [1/120,1/60,1/30,1/120];
function panel(first,count,steps,persona) {
  const pairs = [];
  for (let seed=first; seed<first+count; seed++) {
    const pair = [false,true].map(lanes=>trial(seed,persona,lanes,{steps}));
    if (first === 81001) assert.deepEqual(pair[0],baseline.rows.find(
      r=>r.seed===seed && r.persona===persona && !r.safeLane));
    pairs.push(pair);
  }
  const summary = [0,1].map(i=>{
    const rows = pairs.map(pair=>pair[i]);
    const scores = rows.map(r=>r.score).sort((a,b)=>a-b);
    return {
      median:(scores[count/2-1]+scores[count/2])/2,
      stage3:rows.filter(r=>r.stage===3).length,
      shotDeaths:rows.filter(r=>r.reason==='enemy_shot').length,
      clears:rows.filter(r=>r.reason==='mission_complete').length,
      caps:rows.filter(r=>r.reason==='time_cap').length
    };
  });
  console.log(first,persona,steps?'variable':'fixed',JSON.stringify(summary),
    pairs.map(([a,b])=>b.score-a.score).join(','));
  assert.ok(summary[1].median > summary[0].median);
  assert.ok(summary[1].clears > summary[0].clears);
  assert.ok(summary[1].shotDeaths < summary[0].shotDeaths);
  assert.ok(pairs.filter(([a,b])=>b.score>a.score).length > count/2);
  assert.equal(summary[0].caps + summary[1].caps,0);
}

panel(81001,10,undefined,'advanced');
for (const steps of [undefined,variable]) {
  for (const persona of ['advanced','professional']) panel(82001,6,steps,persona);
}
