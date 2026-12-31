// Dec 30 snapshot, offline only. Never print player content or attachment URLs.
const {execFileSync} = require('node:child_process');
const {readFileSync} = require('node:fs');
const {resolve, join} = require('node:path');
const assert = require('node:assert/strict');
const hash = data => require('node:crypto').createHash('sha256').update(data).digest('hex');
const [base, supplement] = process.argv.slice(2).map(p => resolve(p));
const zip = join(base,'windigo.zip');
const manifest = readFileSync(join(base,'sha256'),'utf8').trim().split(/\r?\n/);
for (const name of ['github.json','comments.json','windigo.zip']) {
  assert(manifest.includes(hash(readFileSync(join(base,name)))+'  '+name), 'base checksum mismatch');
}
const audit = JSON.parse(execFileSync(process.execPath,[join(__dirname,'audit-export.cjs'),zip]));
assert.deepEqual([audit.topics,audit.groups,audit.messages,audit.attachmentReferences],[86,121,2028,43]);
const lines = execFileSync('unzip',['-p',zip,'messages/*.jsonl'],{encoding:'utf8',maxBuffer:128*1024*1024});
const refs = new Set(lines.trim().split('\n').flatMap(line =>
  (JSON.parse(line).attachments || []).map(a => hash(a.url))));
const saved = new Set();
const counts = new Map();
for (const row of JSON.parse(readFileSync(join(supplement,'receipt.json'),'utf8'))) {
  assert(refs.delete(row.ref),'unknown or duplicate reference');
  counts.set(row.status,(counts.get(row.status)||0)+1);
  if (row.status !== 'saved') continue;
  assert(/^[a-f0-9]{64}$/.test(row.sha));
  const bytes = readFileSync(join(supplement,row.sha));
  assert(bytes.length === row.bytes && hash(bytes) === row.sha,'image mismatch');
  saved.add(row.sha);
}
assert.deepEqual([refs.size,saved.size,counts.get('saved'),counts.get(404),counts.get('needs-auth')],[0,19,19,15,9]);
assert(readFileSync(join(supplement,'workflow-prompts.rtf')).length > 0);
console.log('Snapshot matches expected counts. 19 images verified; 24 unresolved. Inspect five prompts manually.');
