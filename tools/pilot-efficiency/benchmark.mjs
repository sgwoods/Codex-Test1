import assert from 'node:assert/strict';
import { run } from 'node:test';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { basename } from 'node:path';

const files = ['player-movement', 'recording-audio-tail', 'gameplay-clock',
  'reference-audio-cancellation', 'player-two-hud', 'watch-keyboard-activation']
  .map(name => fileURLToPath(new URL('../testing/' + name + '.test.js', import.meta.url)));

async function measure(concurrency) {
  const results = [];
  const start = performance.now();
  for await (const { type, data } of run({ files, concurrency, isolation: 'process', timeout: 10000 })) {
    if (type === 'test:fail' || type === 'error') throw data.details?.error ?? data;
    if (type !== 'test:pass') continue;
    assert(!data.skip && !data.todo, data.name);
    results.push(JSON.stringify([basename(data.file), data.name, type]));
  }
  const ms = performance.now() - start;
  for (const file of files) {
    const names = results.filter(row => JSON.parse(row)[0] === basename(file));
    assert(names.length, file);
  }
  return { ms, output: results.sort().join('\n') };
}

console.log(process.version, process.platform, process.arch);
const reference = await measure(1);
const parallel = await measure(2);
assert.equal(parallel.output, reference.output);
console.log(reference.output.split('\n').length, createHash('sha256').update(reference.output).digest('hex'));
const times = { 1: [], 2: [] };
for (const workers of [1,2,2,1,1,2,2,1]) {
  const { ms, output } = await measure(workers);
  assert.equal(output, reference.output);
  times[workers].push(ms);
  console.log(workers, ms.toFixed(2));
}
function median(values) {
  const sorted = values.toSorted((a,b) => a-b);
  return (sorted[1] + sorted[2]) / 2;
}
const serial = median(times[1]), dual = median(times[2]);
console.log({ serial, dual, speedup: serial / dual, savedPercent: 100 * (1 - dual / serial) });
