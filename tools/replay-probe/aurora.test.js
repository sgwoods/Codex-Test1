'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {capture,replay,sources,hash} = require('./aurora');

const frames = capture();
const tickOf = type => frames.findIndex(f=>f.events.some(e=>e.type===type))+1;
const clear = tickOf('challenge_clear');
const transition = tickOf('challenge_transition_started');
const spawn = tickOf('stage_spawn');
const from = 1400;
const changed = frames.slice();
const commit = frames[spawn-1];
changed[spawn-1] = {...commit,input:{...commit.input,dt:1/60}};
const last = frames.at(-1).after.world;
const live = world => world.e.filter(e=>e.hp>0).length;
const report = {
  sources, method:hash(fs.readFileSync(require.resolve('./aurora'))),
  trace:hash(JSON.stringify(frames.map(f=>hash(JSON.stringify(f))))),
  ticks:frames.length, steps:[...new Set(frames.map(f=>f.input.dt))],
  edges:frames.reduce((n,f)=>n+f.input.edges.length,0),
  clear,transition,from,spawn,spawnLive:live(commit.after.world),
  final:{stage:last.stage,score:last.score,simT:last.simT,...last.stats,
    live:live(last),enemyBullets:last.eb.length},
  firstDifference:{
    launch:replay(frames),resume:replay(frames,from),
    delayed:replay(frames,spawn-1,s=>s.world.nextStageT+=.02),
    rng:replay(frames,spawn-1,s=>s.external.RNG_STATE++),
    timestep:replay(changed,from)
  }
};

if (process.argv.includes('--report')) {
  console.log(JSON.stringify(report,null,2));
} else {
  test('challenge resolves through timed handoff into live stage 4 combat',()=>{
    assert.equal(frames[0].after.world.stage,3);
    assert(clear>0 && clear<transition && transition<from && from<spawn);
    assert(frames[from-1].after.world.nextStageT>0);
    assert.equal(report.spawnLive,40);
    assert.equal(last.stage,4);
    assert(last.stats.hits>commit.after.world.stats.hits && last.eb.length>0);
  });
  test('all variable-step world fields and emitted events replay exactly',()=>{
    assert.equal(report.steps.length,5);
    assert.equal(report.firstDifference.launch,null);
    assert.equal(report.firstDifference.resume,null);
  });
  test('timer, RNG and step faults localize independently at spawn',()=>{
    const {delayed,rng,timestep}=report.firstDifference;
    for (const fault of [delayed,rng,timestep]) {
      assert.equal(fault.tick,spawn);
      assert.notEqual(fault.expected,fault.actual);
    }
    assert.deepEqual(delayed,{tick:spawn,field:'world.stage',expected:4,actual:3});
    assert.equal(rng.field,'world.e.0.id');
    assert.equal(timestep.field,'world.simT');
  });
  test('trace matches measured baseline',()=>{
    assert.deepEqual(report,require('./aurora-evidence.json'));
  });
}
