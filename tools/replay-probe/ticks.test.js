'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const {capture,replay,hash} = require('./ticks');

const original = capture();
const serialized = JSON.stringify(original);
const tape = JSON.parse(serialized);
const from = 360;
const mid = tape.ticks[from-1].after;
const reset = {from,checkpoint:{...mid,draws:0}};

function perturb(index,change) {
  const ticks = tape.ticks.slice();
  ticks[index] = change(ticks[index]);
  return replay({...tape,ticks});
}

const {state,draws} = tape.ticks.at(-1).after;
const report = {
  sources:tape.sources,
  method:hash(fs.readFileSync(require.resolve('./ticks'))),
  tapeSha256:hash(serialized),
  ticks:tape.ticks.length, from, midDraws:mid.draws,
  final:{draws,score:state.score,lives:state.lives,events:state.events.length,...state.stats},
  firstDifference:{
    recorded:replay(tape),
    regenerated:replay(tape,{regenerate:true}),
    resumed:replay(tape,{from}),
    resumedRegenerated:replay(tape,{from,regenerate:true}),
    lostMemory:replay(tape,{omitMemory:true}),
    droppedFire:perturb(8,t=>({...t,input:{...t.input,fire:0}})),
    changedDt:perturb(99,t=>({...t,dt:1/30})),
    resetRng:replay(tape,reset),
    resetRngWorldOnly:replay(tape,{...reset,worldOnly:true})
  }
};
if (process.argv.includes('--report')) {
  console.log(JSON.stringify(report,null,2));
} else {
  const d = report.firstDifference;
  test('independent adapter captures and JSON transport preserve the trace',()=>{
    assert.deepEqual(tape,original);
    assert.equal(hash(JSON.stringify(capture())),report.tapeSha256);
    assert(state.events.some(e=>e.type==='player_lost'));
    assert(state.events.some(e=>e.type==='wave_reset'));
    assert.throws(()=>replay({...tape,sources:{}}),assert.AssertionError);
  });
  test('recorded and independently regenerated decisions match through life reset',()=>{
    for (const result of [d.recorded,d.regenerated,d.resumed,d.resumedRegenerated]) {
      assert.equal(result,null);
    }
  });
  test('first differing tick and field localize independent faults',()=>{
    for (const [result,tick,field] of [
      [d.lostMemory,1,'state.personaMemory'],
      [d.droppedFire,9,'state.stats.shots'],
      [d.changedDt,100,'state.t'],
      [d.resetRng,361,'draws'],
      [d.resetRngWorldOnly,387,'state.nextDiveAt']
    ]) {
      assert.equal(result.tick,tick);
      assert.equal(result.field,field);
      assert.notDeepEqual(result.actual,result.expected);
    }
  });
  test('measured baseline matches retained evidence',()=>{
    assert.deepEqual(report,require('./ticks-evidence.json'));
  });
}
