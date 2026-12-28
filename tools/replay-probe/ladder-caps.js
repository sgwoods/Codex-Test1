'use strict';
const assert = require('node:assert/strict');
const {trial} = require('./ladder');
const baseline = require('./ladder.json');
assert.deepEqual(require('./ticks').sources,baseline.sources);

for (const [seed,lastKill,ready,offAim,blocked,ticks,shots,score] of [
  [81006,35070,10669,9027,1332,39942,313,7840],
  [81009,35795,11198,9870,1021,36945,290,6380]
]) {
  const old = baseline.rows.find(r=>r.seed===seed && r.safeLane);
  assert.equal(old.reason,'time_cap');
  let checkpoint;
  const end = trial(seed,'professional',true,{
    limit:72000,trace:row=>{checkpoint=row;}
  });
  assert.deepEqual(checkpoint,{
    ticks:old.ticks,alive:old.remaining,lastKill,ready,offAim,blocked,
    shots:old.shots,score:old.score,lives:old.lives,stage:old.stage
  });
  assert.deepEqual(end,{...old,ticks,shots,score,remaining:0,reason:'mission_complete'});
  console.log(seed,checkpoint,end);
}
