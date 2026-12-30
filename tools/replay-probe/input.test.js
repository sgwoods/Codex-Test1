const test = require('node:test');
const assert = require('node:assert/strict');
const {run, actions, hashes, hash} = require('./probe');

// Preserve sub-tick key timestamps as well as the tick that consumed each edge.
function capture(hz) {
  const frames = run(hz);
  const ticks = frames.map(({tick, cursor, state}, i) => ({
    tick, edges: actions.slice(frames[i-1]?.cursor ?? 0, cursor),
    digest: hash(JSON.stringify(state))
  }));
  const held = frames.find(f => Object.values(f.keys).some(Boolean));
  return JSON.parse(JSON.stringify({hz, hashes, ticks, held}));
}

function replay(record, checkpoint) {
  assert.deepEqual(record.hashes, hashes, 'different simulation sources');
  const stream = record.ticks.flatMap(t => t.edges);
  const frames = run(record.hz, stream, checkpoint);
  assert.equal(frames.length, record.ticks.length - (checkpoint?.tick ?? 0));
  for (const {tick, state} of frames) {
    if (hash(JSON.stringify(state)) !== record.ticks[tick-1].digest) return tick;
  }
  return null;
}

for (const hz of [30,60,120]) {
  test('Aurora motion and combat tick transport at ' + hz + ' Hz', () => {
    const record = capture(hz);
    assert.ok(record.held);
    assert.equal(replay(record), null);
    assert.equal(replay(record, record.held), null);
    const first = record.ticks.find(t => t.edges.length);
    first.edges.shift();
    assert.equal(replay(record), first.tick);
    record.hashes = {};
    assert.throws(() => replay(record), /different simulation sources/);
  });
}
