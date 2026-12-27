'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const hash = value => require('node:crypto').createHash('sha256').update(value).digest('hex');
const root = path.resolve(__dirname, '../..');
const hashes = {};
function read(file) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  hashes[file] = hash(source);
  return source;
}
function section(source, start, end) {
  const a = source.indexOf(start);
  const b = end ? source.indexOf(end, a + start.length) : source.length;
  assert(a >= 0 && b > a, start);
  return source.slice(a, b);
}
const file = 'reference-artifacts/preserved-sources/neo-galaga-history-2026-03-to-2026-04/sessions/neo-galaga-session-ngt-1774353057804-3.json';
const { session } = JSON.parse(read(file));
const parser = vm.createContext({ fs, path });
vm.runInContext(section(read('tools/harness/run-gameplay.js'), 'function inferConfig(', 'function specFromScenario('), parser);
const spec = parser.specFromSession(path.join(root, file));
const start = session.snapshots[0];
const actions = spec.actions.filter(a => a.t <= 6 && a.t >= start.t && a.code !== 'Enter');
assert(actions.every((a,i) => !i || actions[i-1].t <= a.t));
assert.equal(spec.config.challenge, true);

const boot = read('src/js/00-boot.js');
const flow = read('src/js/05-player-flow.js');
const gameplay = read('src/js/10-gameplay.js');
const runtime = new vm.Script([
  section(boot, 'const PLAY_W=', '\n'),
  section(boot, 'function isAuroraRuntimeState(', 'window.createAuroraRuntimeState='),
  'function init(){return {' + section(boot, 'p:{x:0,y:0,vx:0,s:440', '\n') + '}}',
  section(read('src/js/01-runtime-shell.js'), 'function movementLeftCodes(', 'function controlMoveHelpHtml('),
  section(read('src/js/21-render-board.js'), 'function playerMovementHalfWidth(', 'const AURORA_SHIP_GLYPH_BOUNDS'),
  section(flow, 'function keyHeldMs(', 'function harnessSelectTarget('),
  section(flow, 'function stepPlayerMovement('),
  section(read('src/js/05-player-combat.js'), 'function bulletsMax(', 'function updateEnemyBullets('),
  'function timers(p,dt){' + section(gameplay,'p.cd=Math.max(0,p.cd-dt)', 'S.banner=') + '}'
].join('\n'));

function run(hz, stream = actions, checkpoint) {
  let now;
  const ctx = vm.createContext({
    performance: { now: () => now }, cl: (x,a,b) => Math.min(b,Math.max(a,x)),
    harnessPersonaCfg: () => null, logProfessionalHandoff(){}, logEvent(){}, sfx:{shot(){}}
  });
  runtime.runInContext(ctx);
  const c = checkpoint ? JSON.parse(JSON.stringify(checkpoint)) : {
    tick: 0, cursor: 0, keys: {}, keyState: {},
    state: { p: {...ctx.init().p, ...start.player}, challenge: spec.config.challenge,
      e: [], eb: [], pb: [], stats: {shots:0} }
  };
  const s = c.state;
  Object.assign(ctx, {keys:c.keys, keyState:c.keyState});
  const frames = [];
  while (start.t + (c.tick+1)/hz <= 6) {
    const t = start.t + ++c.tick/hz;
    now = t*1000;
    while (c.cursor < stream.length && stream[c.cursor].t <= t) {
      const a = stream[c.cursor++];
      const down = a.action === 'down';
      if (down && !c.keys[a.code]) c.keyState[a.code] = {downAt:a.t*1000};
      c.keys[a.code] = Number(down);
    }
    ctx.timers(s.p,1/hz);
    ctx.updatePlayerControl(s,1/hz,s.p);
    ctx.updatePlayerBullets(s,1/hz);
    frames.push(structuredClone(c));
  }
  return frames;
}

module.exports = {run, actions, start, session, hashes, hash};
