'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {run, actions, start, session, hashes, hash} = require('./probe');
const digest = obj => hash(JSON.stringify(obj));

function first(reference, actual, hz) {
  assert.equal(reference.length, actual.length);
  for (const [i, frame] of reference.entries()) {
    assert.equal(frame.tick, actual[i].tick);
    const a = frame.state, b = actual[i].state;
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    const field = ['p','stats','pb'].flatMap(group =>
      Object.keys({...a[group], ...b[group]}).map(k => [group,k])
    ).find(([group,k]) => JSON.stringify(a[group][k]) !== JSON.stringify(b[group][k]));
    assert(field, 'Unclassified state mismatch');
    const [group,k] = field;
    return {tick:frame.tick, t:start.t+frame.tick/hz, field:field.join('.'),
      expected:a[group][k] ?? null, actual:b[group][k] ?? null};
  }
  return null;
}

function measure(hz) {
  const frames = run(hz);
  assert.deepEqual(run(hz), frames);
  const held = frames.find(f => f.keys.ArrowLeft && f.state.p.vx);
  const flying = frames.find(f => f.state.pb.length && f.state.p.cd);
  for (const checkpoint of [held, flying]) {
    assert.deepEqual(run(hz,actions,checkpoint),frames.slice(checkpoint.tick));
  }
  const late = structuredClone(actions);
  late[0].t += 1/hz;
  const fire = actions.find(a => a.code === 'Space' && a.action === 'down');
  const noFire = actions.filter(a => a !== fire);
  const lost = {...held,keyState:{}};
  const delayed = first(frames,run(hz,late),hz);
  const dropped = first(frames,run(hz,noFire),hz);
  const missingClock = first(frames.slice(held.tick),run(hz,actions,lost),hz);
  assert.equal(delayed.tick,held.tick);
  assert.equal(delayed.field,'p.x');
  assert.equal(dropped.tick,Math.ceil((fire.t-start.t)*hz));
  assert.equal(dropped.field,'p.cd');
  assert.equal(missingClock.tick,held.tick+1);
  assert.equal(missingClock.field,'p.x');

  // Last completed step, not interpolated or snapped to a future frame.
  const samples = session.snapshots.filter(s => s.t > start.t && s.t <= 6).map(s => {
    const f = frames.findLast(f => start.t+f.tick/hz <= s.t);
    const x = f ? f.state.p.x : start.player.x;
    return {t:s.t,tick:f?.tick ?? 0,archive:s.player.x,probe:+x.toFixed(2)};
  });
  const mismatches = samples.filter(s => s.archive !== s.probe);
  assert(mismatches.length);
  return {hz, ticks:frames.length, traceSha256:digest(frames), shots:frames.at(-1).state.stats.shots,
    repeat:true, restoredAfterTicks:[held.tick,flying.tick], delayed,dropped,missingClock,
    archiveX:{compared:samples.length,mismatches:mismatches.length,first:mismatches[0]}};
}

const report = {
  method:Object.fromEntries(['probe.js','measure.js'].map(f=>[f,hash(fs.readFileSync(require.resolve('./'+f)))])),
  hashes, controls:actions.length, startT:start.t,
  archiveShots:session.events.filter(e=>e.type==='player_shot' && e.t>=start.t && e.t<=6).length,
  results:[30,60,120].map(measure)
};
if (process.argv.includes('--check')) assert.deepEqual(report,require('./evidence.json'));
else console.log(JSON.stringify(report,null,2));
