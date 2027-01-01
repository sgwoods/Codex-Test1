// Offline verification against the original supplement's 15 unresolved URLs.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const [base,dir] = process.argv.slice(2);
const refs = new Set(JSON.parse(fs.readFileSync(path.join(base,'receipt.json'),'utf8'))
  .filter(row=>row.status===404).map(row=>row.ref));
assert.equal(refs.size,15);
for (const line of fs.readFileSync(path.join(dir,'receipt.jsonl'),'utf8').trim().split('\n')) {
  const {ref,sha,size}=JSON.parse(line);
  assert(/^[a-f0-9]{64}$/.test(ref) && refs.delete(ref));
  const bytes=fs.readFileSync(path.join(dir,ref));
  assert.equal(bytes.length,size);
  assert.equal(bytes.readBigUInt64BE(),0x89504e470d0a1a0an);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
}
assert.equal(refs.size,0);
console.log('15 GitHub PNG references, lengths and SHA-256 hashes verified.');
