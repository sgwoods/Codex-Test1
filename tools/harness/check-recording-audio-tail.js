#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {withHarnessPage} = require('./browser-check-util');
const {inventory, digest, sourceIdentity} = require('../testing/run-evidence');
const {createFrozenOutput} = require('./frozen-output');
const {summarize} = require('./measure-ending-timeline');

const [input, output, mode = 'matrix', expected = 'candidate'] = process.argv.slice(2);
assert(input && output && ['matrix', 'smoke'].includes(mode) && ['candidate', 'baseline'].includes(expected),
  'Usage: node tools/harness/check-recording-audio-tail.js BUNDLE NEW_OUTPUT [matrix|smoke] [candidate|baseline]');
const {root, out} = createFrozenOutput(input, output);
const before = inventory(root);
const fixture = fs.readFileSync(path.join(__dirname, 'ending-measurement-fixture.js'), 'utf8');
const controls = `
window.__tailCheck = {
 async prepare(temperature){
  for(const clip of ['assets/reference-audio/galaga3-name-entry-1st.m4a','assets/reference-audio/galaga3-name-entry-2nd-5th.m4a']){
   if(temperature==='cold')delete sfx.referenceBuffers[clip];
   else if(!await sfx.loadReferenceBuffer(clip))throw new Error('Missing name-entry asset');
  }
 },
 exit(){const before=performance.now();exportAndReturnToWaitMode('recording_tail_fixture_exit');return {before,after:performance.now()};},
 restart(){const before=performance.now();const state=window.__endingMeasure.restart();return {before,after:performance.now(),state};}
};
`;
const bundle = path.join(out, 'derived-input');
fs.cpSync(root, bundle, {recursive: true});
const original = fs.readFileSync(path.join(bundle, 'index.html'), 'utf8');
const marker = '// Harness hooks and startup loop.';
assert.equal(original.split(marker).length, 2);
fs.writeFileSync(path.join(bundle, 'index.html'), original.replace(marker, fixture + controls + '\n' + marker));
const derived = inventory(bundle);
const report = {expected, source: sourceIdentity(), originalInput: before, derivedInput: derived, methodHashes: {}, cases: [],
  limitations: ['Controlled lethal collision and rank-one fixture, not natural career or real account.',
    'Offline browser: localhost GET/HEAD only; score, account, replay and download writes intercepted.',
    'Warm/cold refers to application decode cache and disabled HTTP cache, not cold OS caches.',
    'PCM is actual post-volume WebAudio bus, not microphone/device output; native WebM retained separately.',
    'Load-conditioned timing observations, not a performance benchmark or acoustic fidelity pass.',
    'Actual Rival P1-to-P2 final loss covered; P2-to-P1 natural return and physical devices are not.']};
for(const name of ['check-recording-audio-tail.js', 'ending-measurement-fixture.js', 'measure-ending-timeline.js',
  'browser-check-util.js', 'browser-launch.js', 'frozen-output.js']) {
  const file = path.join(__dirname, name);
  report.methodHashes[name] = digest(fs.readFileSync(file));
  fs.copyFileSync(file, path.join(out, name));
}
const plans = mode === 'smoke' ? [{temperature: 'warm', action: 'enter', repeat: 1}] :
  ['warm', 'cold'].flatMap(temperature => ['unattended', 'enter', 'enter-restart', 'enter-exit', 'rival']
    .flatMap(action => [1, 2].map(repeat => ({temperature, action, repeat}))));

(async () => {
  try {
    for(const plan of plans) {
      const name = `${plan.temperature}-${plan.action}-${plan.repeat}`, dir = path.join(out, name);
      fs.mkdirSync(dir);
      const row = {...plan, name}; report.cases.push(row);
      await withHarnessPage({root: bundle, offline: true, skipStart: true, viewport: {width: 1100, height: 1000}}, async ({page, browser, context}) => {
        row.browser = browser.version(); row.errors = [];
        page.on('pageerror', e => row.errors.push(String(e)));
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', {cacheDisabled: true});
        row.initial = await page.evaluate(plan => window.__endingMeasure.setup({temperature: plan.temperature, rival: plan.action === 'rival'}), plan);
        assert.equal(row.initial.theme, 'galaga-reference-assets'); assert(row.initial.recording);
        await page.evaluate(t => window.__tailCheck.prepare(t), plan.temperature);
        row.collision = await page.evaluate(() => window.__endingMeasure.collide());
        if(plan.action === 'rival') {
          assert.equal(row.collision.turn, 'p1'); assert(row.collision.started);
          row.handoff = await page.evaluate(async () => {
            const m = window.__endingMeasure, start = performance.now(); let ticks = 0;
            while(m.state().turn !== 'p2' && performance.now() - start < 3000) {
              await new Promise(r => setTimeout(r, 1000 / 60)); window.__galagaHarness__.advanceFor(1 / 60); ticks++;
            }
            return {ticks, elapsedMs: performance.now() - start, state: m.state()};
          });
          assert.equal(row.handoff.state.turn, 'p2');
          row.finalCollision = await page.evaluate(() => window.__endingMeasure.collide());
          assert.equal(row.finalCollision.started, false);
        } else assert.equal(row.collision.started, false);
        if(plan.action.startsWith('enter')) {
          await page.waitForTimeout(1000); await page.keyboard.press('Enter');
          row.afterEnter = await page.evaluate(() => window.__endingMeasure.state());
          assert.equal(row.afterEnter.phase, 'scoreboard');
          if(plan.action !== 'enter') {
            await page.waitForTimeout(1000);
            row.actionWindow = await page.evaluate(action => window.__tailCheck[action === 'enter-exit' ? 'exit' : 'restart'](), plan.action);
            await page.waitForTimeout(8000);
          } else await page.waitForTimeout(9500);
        } else await page.waitForTimeout(8000);
        row.beforeCleanup = await page.evaluate(() => window.__endingMeasure.state());
        const data = await page.evaluate(() => window.__endingMeasure.finish());
        fs.writeFileSync(path.join(dir, 'bus.f32le'), Buffer.from(data.pcmBase64, 'base64')); delete data.pcmBase64;
        for(const recording of data.recordings) {
          const bytes = Buffer.from(recording.base64, 'base64'); recording.bytes = bytes.length;
          fs.writeFileSync(path.join(dir, `recorder-${recording.id}.webm`), bytes); delete recording.base64;
        }
        fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify(data, null, 2) + '\n');
        row.files = inventory(dir); row.timing = summarize(data.events);
        const loss = row.timing.finalLossWallMs;
        const start = data.events.filter(e => e.kind === 'recorder_start' && e.wallMs <= loss).at(-1);
        assert(start, 'No recorder owned the final loss');
        const stop = data.events.find(e => e.kind === 'recorder_stop_call' && e.recorderId === start.recorderId);
        assert(stop, 'Original recorder did not stop');
        assert(data.recordings.find(r => r.id === start.recorderId)?.bytes > 1000, 'No usable original recording');
        row.recorderId = start.recorderId; row.stopAfterLossMs = stop.wallMs - loss;
        if(plan.action.startsWith('enter')) {
          const cue = data.events.find(e => e.kind === 'source_start' && e.cue === 'highScoreFirst' && e.wallMs > loss);
          assert(cue, 'Name-entry source did not actually start');
          const ended = data.events.find(e => e.kind === 'source_ended' && e.nodeId === cue.nodeId);
          assert(ended, 'No actual name-entry ended event');
          row.nameEntryStartMs = cue.wallMs - loss; row.nameEntryEndMs = ended.wallMs - loss;
          row.stopAfterNameEntryEndMs = stop.wallMs - ended.wallMs;
          if(plan.action === 'enter') {
            if(expected === 'baseline') {
              assert(row.stopAfterLossMs >= 6990 && row.stopAfterLossMs < 8000, 'Baseline seven-second stop changed');
              assert(ended.wallMs - stop.wallMs > 1000, 'Baseline did not reproduce missing name-entry tail');
            } else {
              assert(stop.wallMs >= ended.wallMs + 140, 'Recording missed observed name-entry tail/drain');
              assert(stop.wallMs - loss < 15500, 'Recording exceeded bounded tail');
            }
            assert.equal(row.beforeCleanup.recording, false);
          } else {
            assert(stop.wallMs >= row.actionWindow.before && stop.wallMs <= row.actionWindow.after,
              'Restart/exit did not stop the original recorder synchronously');
            assert.equal(row.beforeCleanup.recording, plan.action === 'enter-restart');
          }
        } else {
          assert(row.stopAfterLossMs >= 6990 && row.stopAfterLossMs < 8000, 'Unattended seven-second policy changed');
          assert.equal(row.beforeCleanup.recording, false);
        }
        assert.equal(row.errors.length, 0); row.passed = true;
      });
      console.log(JSON.stringify({name, passed: row.passed, stopAfterLossMs: row.stopAfterLossMs,
        stopAfterNameEntryEndMs: row.stopAfterNameEntryEndMs}));
      fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(report, null, 2) + '\n');
    }
    assert.equal(inventory(root).sha256, before.sha256);
    assert.equal(inventory(bundle).sha256, derived.sha256);
    report.passed = true;
  } catch(error) {report.error = String(error.stack || error); process.exitCode = 1;}
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(report, null, 2) + '\n');
  fs.writeFileSync(path.join(out, 'output-inventory.json'), JSON.stringify(inventory(out), null, 2) + '\n');
})();
