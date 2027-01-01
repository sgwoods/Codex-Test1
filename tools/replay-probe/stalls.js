'use strict';
const assert = require('node:assert/strict');
const {trial} = require('./ladder');
const {sources} = require('./ticks');
const baseline = require('./ladder.json');
const rows = baseline.rows.filter(r=>r.reason==='time_cap').map(row=>{
  let stage, remaining, since, fires, idleReady, lastFire;
  const result = trial(row.seed,row.persona,row.safeLane,(state,input,tick)=>{
    const live = state.aliens.filter(a=>a.hp>0).length;
    if(stage!==state.stage || remaining!==live) {
      stage=state.stage;
      remaining=live;
      since=tick;
      fires=idleReady=0;
      lastFire=null;
    }
    if(input.fire) {
      fires++;
      lastFire=tick;
    } else if(state.player.visible && !state.player.shot && state.player.cooldown<=0 && !(state.resetT>0)) {
      idleReady++;
    }
  });
  assert.deepEqual(result,row);
  const extended = trial(row.seed,row.persona,row.safeLane,null,43200);
  return {seed:row.seed,stage,remaining,since,tailTicks:row.ticks-since,fires,idleReady,lastFire,extended};
});
assert.equal(rows.length,2);
if(process.argv.includes('--check')) assert.deepEqual({sources,rows},require('./stalls.json'));
else console.log(JSON.stringify({sources,rows},null,2));
