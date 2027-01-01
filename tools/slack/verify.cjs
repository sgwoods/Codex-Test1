// Offline: compare restored Slack supplement with Dec 30 unresolved refs.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const [original, restored] = process.argv.slice(2);
const refs = new Set(JSON.parse(fs.readFileSync(path.join(original,'receipt.json'),'utf8'))
  .filter(row=>row.status==='needs-auth').map(row=>row.ref));
assert.equal(refs.size,9);
let full=0, partial=0;
for (const line of fs.readFileSync(path.join(restored,'receipt.jsonl'),'utf8').trim().split('\n')) {
  const row=JSON.parse(line);
  assert(/^[a-f0-9]{64}$/.test(row.ref) && refs.delete(row.ref));
  const email=row.status==='emailRepresentation';
  assert(email || row.status==='saved');
  const bytes=fs.readFileSync(path.join(restored,row.ref+(email?'.partial':'')));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha);
  if (email) {
    assert(bytes.length===row.bytes && row.bytes<row.expected);
    partial++;
  } else full++;
}
assert.deepEqual([refs.size,full,partial],[0,7,2]);
console.log('All nine hashes matched. Seven full files; two email representations only.');
