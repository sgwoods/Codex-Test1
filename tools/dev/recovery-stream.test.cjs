const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {spawnSync} = require('node:child_process');
const path = require('node:path');

test('archive round trip rejects wrong key, missing end and corrupt part', t=>{
  const cwd=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'aurora-roundtrip-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  const run=(mode,key='key')=>spawnSync(process.execPath,
    [path.join(__dirname,'recovery-stream.cjs'),mode,'data',key],{cwd,input:'test fixture'});
  fs.writeFileSync(path.join(cwd,'key'),'aa'.repeat(32));
  fs.writeFileSync(path.join(cwd,'wrong'),'bb'.repeat(32));
  assert.equal(run('seal').status,0);
  const restored=run('open');
  assert.equal(restored.status,0);
  assert.equal(restored.stdout.toString(),'test fixture');
  assert.notEqual(run('open','wrong').status,0);
  fs.unlinkSync(path.join(cwd,'data/000001.gcm'));
  assert.notEqual(run('open').status,0);
  fs.appendFileSync(path.join(cwd,'data/000000.gcm'),'x');
  const corrupt=run('open');
  assert.notEqual(corrupt.status,0);
  assert.equal(corrupt.stdout.length,0);
});
