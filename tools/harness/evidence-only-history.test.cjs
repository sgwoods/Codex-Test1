const test = require('node:test');
const assert = require('node:assert/strict');
const {evidenceOnly} = require('./evidence-only-history.cjs');
test('report churn is allowed but inputs and unrelated history fail closed', () => {
  const sha = 'a'.repeat(40);
  const run = (file, value=1, ancestor=sha) => evidenceOnly(([cmd,arg]) => {
    if (cmd==='rev-parse') return sha;
    if (cmd==='rev-list') return ancestor;
    if (cmd==='diff') return 'ACTIVE_WORK.md\0'+file+'\0';
    if (cmd==='show') return JSON.stringify({commit:arg,value:arg.startsWith('HEAD')?value:1});
    throw Error(cmd);
  },sha);
  const stamp='reference-artifacts/ingestion/challenge-motion-primitives/aurora-0.1.json';
  assert.equal(run(stamp),true);
  assert.equal(run(stamp,2),false);
  const live = 'reference-artifacts/analyses/challenge-motion-primitives/latest.json';
  assert.equal(run(live),true);
  assert.equal(run(live,2),false);
  assert.equal(run(' '+live),false);
  assert.equal(run(live.replace('latest','unknown')),false);
  assert.equal(run('reference-artifacts/analyses/code-review/latest.json'),true);
  assert.equal(run('docs/qual143.md',1,'other'),false);
  for(const file of ['src/game.js','tools/build/publish.js','release-dashboard.json','other.json'])
    assert.equal(run(file),false);
  assert.equal(evidenceOnly(()=>{throw Error('missing');},sha),false);
});
