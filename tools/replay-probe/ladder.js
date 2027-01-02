'use strict';
const assert = require('node:assert/strict');
const {machine, sources} = require('./ticks');

function trial(seed, persona, safeLane = false, observe = null, limit = 36000) {
  const {ctx,state} = machine(null,seed,3);
  assert.equal(ctx.guardiansHarnessPersonaCfgForKey(persona)?.name, persona);
  if (safeLane) {
    assert.equal(persona,'professional');
    const original = ctx.guardiansPersonaEffectiveCfg;
    ctx.guardiansPersonaEffectiveCfg = (s,cfg) => {
      const result = {...original(s,cfg)};
      const expert = original(s,ctx.guardiansHarnessPersonaCfgForKey('expert'));
      for (const key of Object.keys(expert))
        if (key.startsWith('safeLane')) result[key] = expert[key];
      return result;
    };
  }
  let ticks = 0, shots = 0;
  while (!state.gameOver && ticks < limit) {
    const input = ctx.galaxyGuardiansHarnessPersonaInput(state,persona);
    if (observe) observe(state,input,ticks);
    if (input.fire) shots++;
    ctx.stepGalaxyGuardiansRuntime(state,1/60,input);
    ticks++;
  }
  if (state.gameOver) assert.ok(state.gameOverReason);
  return {seed,persona,safeLane,ticks,shots,score:state.score,stage:state.stage,
    lives:state.lives,remaining:state.aliens.filter(a=>a.hp>0).length,
    reason:state.gameOver ? state.gameOverReason : 'time_cap'};
}

function measure() {
  const rows = [];
  for (let seed=81001; seed<=81010; seed++) {
    for (const persona of ['novice','advanced','expert','professional'])
      rows.push(trial(seed,persona));
    rows.push(trial(seed,'professional',true));
  }
  return {sources,rows};
}

if (require.main === module) {
  const report = measure();
  if (process.argv.includes('--check')) assert.deepEqual(report,require('./ladder.json'));
  else console.log(JSON.stringify(report,null,2));
}
module.exports = {trial};
