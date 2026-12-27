const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

function fixture(t) {
  const root = fs.mkdtempSync(path.resolve('portability-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = name => path.join(root, name);
  const write = (name, data) => {
    fs.mkdirSync(path.dirname(file(name)), { recursive: true });
    fs.writeFileSync(file(name), data);
  };
  const git = (...args) => execFileSync('git', args, { cwd: root });
  git('init', '-q');
  write('.gitignore', 'private-artifacts/\nrestore/\n');
  git('add', '.gitignore');
  git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture', '--no-gpg-sign');
  function run(status, ...args) {
    const result = spawnSync(process.execPath, [path.join(__dirname, 'portability.js'), ...args], {
      cwd: root, encoding: 'utf8'
    });
    assert.equal(result.status, status, result.stderr + result.stdout);
    assert.doesNotMatch(result.stdout + result.stderr, /RECOVERY-KEY|SENSITIVE|\.env/);
    return result.stdout && JSON.parse(result.stdout);
  }
  return { file, write, run, git };
}

const scope = 'private-artifacts/persistent/example';
const manifest = 'private-artifacts/portability/sample.json';

test('relative inventory excludes sensitive files; exact restore detects drift', t => {
  const { file, write, run } = fixture(t);
  write(scope + '/nested/run.json', 'abc');
  write(scope + '/RECOVERY-KEY.txt', 'SENSITIVE');
  write(scope + '/.env.local', 'SENSITIVE');
  const result = run(0, 'inventory', 'sample', scope);
  assert.equal(result.skipped, 2);
  assert.equal(result.bytes, 3);
  const raw = fs.readFileSync(file(manifest), 'utf8');
  assert.doesNotMatch(raw, /SENSITIVE|RECOVERY|\.env|portability-test-/);
  assert.equal(fs.statSync(file(manifest)).mode & 0o077, 0);
  run(1, 'inventory', 'sample', scope);
  run(1, 'verify', 'sample', '.');
  const verify = code => run(code, 'verify', 'sample', 'restore');
  const restored = 'restore/' + scope + '/nested/run.json';
  write(restored, 'abc');
  assert.equal(verify(0).verified, true);
  write(restored, 'abd');
  assert.equal(verify(1).changed, 1);
  write('restore/' + scope + '/other', 'x');
  fs.unlinkSync(file(restored));
  const failure = verify(1);
  assert.equal(failure.missing, 1);
  assert.equal(failure.extra, 1);
});

test('reject missing, empty, traversal, symlink and unsafe scopes', t => {
  const { file, write, run } = fixture(t);
  write(scope + '/.env', 'SENSITIVE');
  for (const folder of [scope, scope + '/absent', scope + '/..', 'private-artifacts/worktrees', '.git']) {
    run(1, 'inventory', 'sample', folder);
  }
  fs.symlinkSync(file('.gitignore'), file(scope + '/link'));
  run(1, 'inventory', 'sample', scope);
  assert.equal(fs.existsSync(file(manifest)), false);
});

test('startup reports local commits beyond a tracking branch without fetching', t => {
  const { git, run } = fixture(t);
  git('branch', 'baseline');
  git('branch', '--set-upstream-to=baseline');
  git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-qm', 'next', '--no-gpg-sign');
  assert.deepEqual(run(2, 'startup').tracking, { ahead: 1, behind: 0 });
});

test('startup distinguishes clean, ignored handoff, Git operation and dirty state', t => {
  const { file, write, run } = fixture(t);
  assert.equal(run(0, 'startup').review, false);
  const marker = 'private-artifacts/portability/IN_PROGRESS.md';
  write(marker, 'SENSITIVE');
  assert.equal(run(2, 'startup').handoff, true);
  fs.unlinkSync(file(marker));
  write('.git/rebase-merge/test', '');
  assert.deepEqual(run(2, 'startup').pending, ['rebase-merge']);
  write('SENSITIVE', '');
  assert.equal(run(2, 'startup').dirty, true);
});
