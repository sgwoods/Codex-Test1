const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');

const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args], {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']
}).trim();
const home = 'private-artifacts/portability';
const roots = ['private-artifacts', 'reference-video', 'reference-analysis', 'harness-artifacts', 'reference-artifacts'];
const operations = ['MERGE_HEAD', 'REBASE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD',
  'BISECT_START', 'rebase-apply', 'rebase-merge', 'sequencer', 'index.lock'];
const sensitive = /secret|password|passwd|credential|cookie|token|session|auth|key|\.env|\.pem|\.p12|\.pfx|id_rsa|id_ed25519|icloud-recovery|^worktrees$|^node_modules$|^portability$|^\./i;
const safe = name => /^[a-zA-Z0-9_ -][a-zA-Z0-9_. -]*$/.test(name) && !sensitive.test(name);
const stat = file => fs.lstatSync(file, { throwIfNoEntry: false });

function check(ok) {
  if (!ok) throw Error('Invalid input, unsafe path or incomplete evidence');
}

function startup(head) {
  const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
  const upstream = branch !== 'HEAD' && git('for-each-ref', '--format=%(upstream)', 'refs/heads/' + branch);
  let tracking = null;
  if (upstream) {
    const [ahead, behind] = git('rev-list', '--left-right', '--count', 'HEAD...' + upstream).split(/\s+/).map(Number);
    tracking = { ahead, behind };
  }
  const dirty = Boolean(git('status', '--porcelain', '--untracked-files=normal'));
  const pending = operations.filter(op => stat(git('rev-parse', '--git-path', op)));
  const stashCount = git('stash', 'list', '--format=%H').split('\n').filter(Boolean).length;
  const linked = git('worktree', 'list', '--porcelain').split('\n').filter(line => line.startsWith('worktree ')).length;
  const evidence = Object.fromEntries(roots.map(root => [root, stat(root)?.isDirectory() ?? false]));
  const handoff = evidence['private-artifacts'] && stat(home)?.isDirectory() && Boolean(stat(home + '/IN_PROGRESS.md'));
  const review = dirty || pending.length > 0 || branch === 'HEAD' || stashCount > 0 || handoff ||
    Boolean(tracking && (tracking.ahead || tracking.behind));
  console.log(JSON.stringify({ head, branch, tracking, dirty, pending, stashCount, linked, evidence, handoff, review }));
  if (review) process.exitCode = 2;
}

async function scan(base, scope) {
  const parts = scope.split('/');
  check(roots.includes(parts[0]) && parts.every(safe));
  check(parts[0] !== 'private-artifacts' || parts.length > 1);
  let dir = base;
  for (const part of parts) {
    dir = path.join(dir, part);
    check(stat(dir)?.isDirectory());
  }
  const files = [];
  let skipped = 0;
  async function visit(folder, prefix) {
    for (const name of fs.readdirSync(folder).sort()) {
      if (!safe(name)) {
        skipped++;
        continue;
      }
      const file = path.join(folder, name);
      const relative = prefix + name;
      const info = fs.lstatSync(file);
      if (info.isDirectory()) {
        await visit(file, relative + '/');
        continue;
      }
      check(info.isFile() && info.nlink === 1);
      const hash = createHash('sha256');
      const stream = fs.createReadStream(file, { flags: fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW });
      for await (const chunk of stream) hash.update(chunk);
      const after = fs.lstatSync(file);
      check(info.ino === after.ino && info.ctimeMs === after.ctimeMs && info.size === stream.bytesRead);
      files.push({ path: relative, bytes: info.size, sha256: hash.digest('hex') });
    }
  }
  await visit(dir, '');
  check(files.length);
  return { files, skipped };
}

async function main([mode, id, arg, ...extra]) {
  check(!git('rev-parse', '--show-prefix') && !extra.length);
  const head = git('rev-parse', 'HEAD');
  if (mode === 'startup' && id === undefined) return startup(head);
  check(['inventory', 'verify'].includes(mode) && id && /^[a-zA-Z0-9_-]+$/.test(id) && safe(id) && arg);
  const target = home + '/' + id + '.json';
  check(stat('private-artifacts')?.isDirectory() && git('check-ignore', target) === target);
  let scope, expected;
  if (mode === 'inventory') {
    scope = arg;
    if (!stat(home)) fs.mkdirSync(home, { mode: 0o700 });
    check(stat(home).isDirectory() && !stat(target));
  } else {
    check(stat(home)?.isDirectory() && stat(target)?.isFile() && stat(arg)?.isDirectory());
    expected = JSON.parse(fs.readFileSync(target, 'utf8'));
    check(expected.version === 1 && Array.isArray(expected.files) && expected.files.length);
    for (const entry of expected.files) {
      check(typeof entry.path === 'string' && entry.path.split('/').every(safe) &&
        Number.isSafeInteger(entry.bytes) && entry.bytes >= 0 && /^[a-f0-9]{64}$/.test(entry.sha256));
    }
    scope = expected.scope;
    check(fs.realpathSync(arg) !== fs.realpathSync('.'));
  }
  const { files, skipped } = await scan(expected ? arg : '.', scope);
  const summary = { count: files.length, bytes: files.reduce((sum, f) => sum + f.bytes, 0), skipped };
  if (!expected) {
    const manifest = { version: 1, head, created: new Date().toISOString(), scope, skipped, files };
    fs.writeFileSync(target, JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    console.log(JSON.stringify({ ...summary, target, head }));
    return;
  }
  const actual = new Map(files.map(f => [f.path, f]));
  let missing = 0, changed = 0;
  for (const entry of expected.files) {
    const match = actual.get(entry.path);
    if (!match) missing++;
    else if (entry.bytes !== match.bytes || entry.sha256 !== match.sha256) changed++;
    actual.delete(entry.path);
  }
  const verified = !missing && !changed && !actual.size;
  console.log(JSON.stringify({ ...summary, missing, changed, extra: actual.size, verified }));
  if (!verified) process.exitCode = 1;
}

main(process.argv.slice(2)).catch(error => {
  console.error('Portability check failed: ' + (error.code || 'check arguments, scope, manifest and checkout root'));
  process.exitCode = 1;
});
