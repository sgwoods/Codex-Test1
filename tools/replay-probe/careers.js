'use strict';
const assert = require('node:assert/strict');
const {machine, sources, hash} = require('./ticks');

function career(persona, seed, mixed, maxStage) {
  const schedule = mixed ? [1/120,1/60,1/30,1/120] : [1/60];
  const live = machine(null, seed, maxStage);
  const {state} = live;
  assert.equal(live.ctx.guardiansHarnessPersonaCfgForKey(persona)?.name,persona);
  const changes = [];
  let restored, tick = 0;
  function advance(sim, dt) {
    const input = sim.ctx.galaxyGuardiansHarnessPersonaInput(sim.state, persona);
    sim.ctx.stepGalaxyGuardiansRuntime(sim.state, dt, input);
    return input;
  }
  while (!state.gameOver && tick < 36000) {
    const dt = schedule[tick % schedule.length];
    const {stage,lives} = state;
    const input = advance(live, dt);
    tick++;
    if (restored) {
      assert.deepEqual({...advance(restored,dt)}, {...input}, 'input at '+tick);
      if (tick%60===0 || state.gameOver || stage!==state.stage || lives!==state.lives)
        assert.deepEqual(restored.snapshot(), live.snapshot(), 'world at '+tick);
    }
    if (stage!==state.stage || lives!==state.lives)
      changes.push([tick,state.stage,state.lives]);
    if (tick===120) restored = machine(JSON.parse(JSON.stringify(live.snapshot())));
  }
  assert.ok(tick>120 && state.gameOver, 'expected natural ending: '+persona+' '+seed);
  assert.ok(state.gameOverReason);
  assert.equal(state.completed === 1, state.gameOverReason === 'mission_complete');
  if (state.completed) assert.equal(state.stage,state.maxPlayableStage);
  else assert.equal(state.lives,0);
  return {persona,seed,mixed,maxStage:state.maxPlayableStage,tick,changes,stage:state.stage,score:state.score,
    reason:state.gameOverReason,final:hash(JSON.stringify(live.snapshot()))};
}

if (require.main===module) {
  const rows = [];
  for (const persona of ['novice','advanced','expert','professional'])
    for (const seed of [1979,42719])
      for (const mixed of [false,true])
        for (const cap of [undefined,3]) rows.push(career(persona,seed,mixed,cap));
  const report = {sources,rows};
  for (let i=0; i<rows.length; i+=2) {
    const [preview,long] = rows.slice(i,i+2);
    assert.equal(preview.maxStage,1);
    assert.equal(long.maxStage,3);
    assert.equal(preview.reason==='mission_complete', long.stage>1);
  }
  if (process.argv.includes('--check')) assert.deepEqual(report,require('./careers.json'));
  else console.log(JSON.stringify(report,null,2));
}
module.exports = {career};
