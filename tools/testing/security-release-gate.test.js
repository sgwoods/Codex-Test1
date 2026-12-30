const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {observeIssues} = require('../build/check-security-release-gate');

const address = 'platinumarcade1981@gmail.com';
const declaration = "const FEEDBACK_EMAIL='" + address + "';";

function scan(t, html, extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sec005-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  for (const [name, text] of Object.entries({'index.html':html, ...extra})) {
    fs.writeFileSync(path.join(dir, name), text);
  }
  return observeIssues(dir).get('SEC-005');
}

test('SEC-005 exempts only the exact public feedback declaration once in index.html', t => {
  const html = '<script>\n' + declaration + '\n</script>';
  assert.equal(scan(t, html).observed, false);
  for (const other of [address, declaration, declaration.replace('FEEDBACK_EMAIL','PILOT'),
    declaration.replace(address,'other@gmail.com'), '//' + declaration]) {
    assert.equal(scan(t, html + '\n' + other).observed, true, other);
  }
  assert.equal(scan(t, html, {'other.html':html}).observed, true);
});

test('SEC-005 still flags test pilot metadata even for the feedback address', t => {
  const info = {platform:{auth:{nonProductionTestPilotEmails:[address]}}};
  const finding = scan(t, declaration, {'build-info.json':JSON.stringify(info)});
  assert.equal(finding.observed, true);
  assert.equal(finding.details.buildInfoEmailCount, 1);
});
