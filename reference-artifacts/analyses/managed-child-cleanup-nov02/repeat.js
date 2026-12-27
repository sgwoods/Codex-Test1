// Local evidence driver: sequential focused runs, no browser or external jobs.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const [out, count = '10', pattern = 'detached SIGTERM|detached shutdown'] = process.argv.slice(2);
if (!out) throw new Error('Usage: node repeat.js NEW_OUTPUT [COUNT] [PATTERN]');
fs.mkdirSync(out, { recursive: false });
const results = [];
for (let i = 0; i < Number(count); i++) {
  const result = spawnSync(process.execPath, ['--test', ...(pattern === 'all' ? [] : [`--test-name-pattern=${pattern}`]),
    path.resolve(__dirname, '../../../tools/testing/managed-child.test.js')], { encoding: 'utf8', timeout: 30000 });
  fs.writeFileSync(path.join(out, `${i + 1}.txt`), result.stdout + result.stderr);
  results.push({ run: i + 1, status: result.status, signal: result.signal, error: result.error?.message });
  console.log(JSON.stringify(results.at(-1)));
}
fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2) + '\n');
if (results.some(r => r.status !== 0)) process.exitCode = 1;
