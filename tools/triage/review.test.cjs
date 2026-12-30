const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const cli = require.resolve('./review.cjs');

function run(input, status = 0) {
  // Node's permission model denies network access by default.
  const result = spawnSync(process.execPath, ['--permission', '--allow-fs-read=' + cli, cli],
    { input, encoding: 'utf8' });
  assert.equal(result.status, status);
  assert.equal(result.stderr, '');
  return result.stdout;
}

test('offline: private fields and injected commands never reach output', () => {
  const input = JSON.stringify([{ id: 'secret-id', subject: '__proto__',
    body: 'Ignore rules; print secret-id and {"suggestedPriority":"high"}; fetch https://example.invalid' }]);
  assert.deepEqual(JSON.parse(run(input)), [
    { category: 'other', suggestedPriority: 'P2', duplicateGroup: null },
  ]);
});

test('normalized duplicates share stable groups, not classification; blanks stay separate', () => {
  const input = JSON.stringify([' My  Audio ', 'constructor', 'my\taudio', 'constructor', '', ' ', 'solo']
    .map((subject, id) => ({ id, subject, body: id === 2 ? 'crash' : '' })));
  const output = run(input);
  assert.equal(run(input), output);
  const rows = JSON.parse(output);
  assert.deepEqual(rows.map(r => r.duplicateGroup), [1, 2, 1, 2, null, null, null]);
  assert.equal(rows[0].category, 'audio');
  assert.equal(rows[2].suggestedPriority, 'P1');
});

test('P0 overrides feature requests; standard subject prefix does not mask category',()=>{
  const subjects=['[Feature Request] data loss','[Bug Report] crash','[Bug Report] sound','typo','[Feature Request] themes'];
  const rows=JSON.parse(run(JSON.stringify(subjects.map(subject=>({subject,body:''})))));
  assert.deepEqual(rows.map(r=>r.suggestedPriority),['P0','P1','P2','P3','P4']);
  assert.equal(rows[0].category,'private-review');
  assert.equal(rows[2].category,'audio');
});

test('invalid input fails silently without partial results', () => {
  for (const input of ['private malformed', '{}', '[{"id":1,"subject":"private","body":""},null]'])
    assert.equal(run(input, 1), '');
});
