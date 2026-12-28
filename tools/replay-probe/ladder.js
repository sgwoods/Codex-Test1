'use strict';
const assert = require('node:assert/strict');
const {machine, sources} = require('./ticks');

function trial(seed, persona, safeLane = false, options = {}) {
  const {ctx,state} = machine(null,seed,3);
  assert.equal(ctx.guardiansHarnessPersonaCfgForKey(persona)?.name, persona);
  if (safeLane) {
    assert.ok(['advanced','professional'].includes(persona));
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
  const steps = options.steps ?? [1/60];
  const limit = options.limit ?? 36000;
  let lastKill = 0, previous = 0, blocked = 0, offAim = 0, ready = 0;
  if (options.trace) {
    const select = ctx.guardiansPersonaSelectTarget;
    ctx.guardiansPersonaSelectTarget = (s,cfg) => {
      const target = select(s,cfg);
      const mem = ctx.guardiansPersonaMemory(s,cfg);
      if (target && !s.player.shot && s.player.cooldown <= 0 && s.t >= mem.nextShotAt) {
        ready++;
        const tol = target.role === 'flagship' ? cfg.aimFlagship :
          target.role === 'escort' ? cfg.aimEscort : cfg.aimScout;
        if (Math.abs(target.x-s.player.x) > tol) offAim++;
        else if ((target.mode === 'diving' || target.y >= cfg.openShotY ||
          s.t - mem.stageStartT >= cfg.stageOpeningHold) &&
          cfg.holdFireDuringUrgentThreat && ctx.guardiansPersonaNearestShotThreat(s,cfg)) blocked++;
      }
      return target;
    };
  }
  while (!state.gameOver && ticks < limit) {
    const input = ctx.galaxyGuardiansHarnessPersonaInput(state,persona);
    if (input.fire) shots++;
    ctx.stepGalaxyGuardiansRuntime(state,steps[ticks % steps.length],input);
    ticks++;
    if (options.trace) {
      const alive = state.aliens.filter(a=>a.hp>0).length;
      if (alive < previous) lastKill = ticks;
      previous = alive;
      if (ticks === 36000) options.trace({ticks,alive,lastKill,ready,offAim,blocked,shots,
        score:state.score,lives:state.lives,stage:state.stage});
    }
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
