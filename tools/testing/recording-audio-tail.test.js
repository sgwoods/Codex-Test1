const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = process.env.TAIL_SOURCE_ROOT || path.join(__dirname, '../..');
const boot = fs.readFileSync(path.join(root, 'src/js/00-boot.js'), 'utf8');
const replay = fs.readFileSync(path.join(root, 'src/js/02-replay-telemetry.js'), 'utf8');
function section(text, start, end) {
  const a = text.indexOf(start), b = text.indexOf(end, a);
  assert(a >= 0 && b > a, `Missing extraction boundary: ${start}`);
  return text.slice(a, b);
}
const flush = () => new Promise(resolve => setImmediate(resolve));

function fixture() {
  let now = 0, serial = 0;
  const timers = new Map(), callbacks = [], loads = new Map(), sources = [], stops = [];
  const ctx = vm.createContext({
    aud: 1, audioMuted: false, failStart: false, sourceLoop: false, performance: {now: () => now},
    window: {__platinumAudioDebug: {reference: {startedHistory: [], blockedHistory: []}}},
    VIDEO_REC: {active: 1, rec: null, sessionId: 'same-session'},
    VIDEO_REC_INCLUDE_AUDIO: false, REC: {id: 'same-session'},
    shouldCaptureRunVideo: () => true, pickVideoMime: () => '',
    c: {captureStream: () => ({getVideoTracks: () => []})},
    MediaStream: class {addTrack() {} getTracks() {return [];}},
    MediaRecorder: class {
      start() {this.state = 'recording';}
      requestData() {}
      stop() {this.state = 'inactive'; stops.push({rec: this, at: now});}
    },
    currentReplayMeta: () => ({score: 123}), syncRecordUi() {}, flushAfterRecordingStops() {},
    setTimeout(fn, delay) {const id = ++serial; timers.set(id, {at: now + delay, fn}); callbacks.push(fn); return id;},
    clearTimeout(id) {timers.delete(id);},
    AC: () => ({currentTime: now / 1000, state: 'running',
      createGain: () => ({gain: {}, connect() {}}),
      createBufferSource() {
        const listeners = new Set();
        const source = {loop: ctx.sourceLoop, connect() {}, start() {if(ctx.failStart) throw new Error('start failed');},
          stop() {source.end();},
          addEventListener(type, fn) {if(type === 'ended') listeners.add(fn);},
          removeEventListener(type, fn) {listeners.delete(fn);},
          end() {for(const fn of [...listeners]) fn();}, listeners};
        sources.push(source); return source;
      }}),
    load(clip) {
      if(!loads.has(clip)) {
        let resolve, reject;
        const promise = new Promise((yes, no) => {resolve = yes; reject = no;});
        loads.set(clip, {promise, resolve, reject});
      }
      return loads.get(clip).promise;
    }
  });
  vm.runInContext('const sfx={referenceActive:[],referencePending:new Set(),referenceCooldowns:{},bus:{},logCueEvent(){},loadReferenceBuffer:load,' +
    section(boot, ' stopReferenceClips(predicate=null){', ' loadReferenceBuffer(src=') + '};globalThis.sfx=sfx;' +
    replay.slice(replay.indexOf('function freezeRunRecordingMeta(){')), ctx);
  function newRecorder() {
    const rec = {state: 'recording', requestData() {}, stop() {this.state = 'inactive'; stops.push({rec: this, at: now});}};
    ctx.VIDEO_REC.rec = rec; ctx.VIDEO_REC.active = 1; return rec;
  }
  newRecorder();
  function advance(target) {
    for(;;) {
      const next = [...timers].filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
      if(!next) break;
      timers.delete(next[0]); now = next[1].at; next[1].fn();
    }
    now = target;
  }
  function play(cue = 'highScoreFirst', clip = cue, extra = {}) {
    ctx.sfx.playReferenceClip(clip, {cueEntry: {cue}, ...extra});
  }
  async function start(cue = 'highScoreFirst', duration = 8, extra = {}) {
    play(cue, cue, extra); loads.get(cue).resolve({duration}); await flush(); return sources.at(-1);
  }
  return {ctx, timers, callbacks, loads, sources, stops, newRecorder, advance, play, start,
    arm: () => ctx.stopRunRecordingAfterAudioTail(7000, ctx.VIDEO_REC.sessionId)};
}

test('unattended recording still stops at seven seconds and freezes metadata', () => {
  const f = fixture(); f.arm(); f.advance(6999); assert.equal(f.stops.length, 0);
  f.advance(7000); assert.equal(f.stops.length, 1); assert.equal(f.stops[0].at, 7000);
  assert.equal(f.stops[0].rec.replayStopMeta.score, 123);
});

for(const cue of ['highScoreFirst', 'highScoreOther']) test(`${cue} actual start retains recording through its ended event`, async () => {
  const f = fixture(); f.arm(); f.advance(1000); const source = await f.start(cue);
  f.advance(7000); assert.equal(f.stops.length, 0);
  f.advance(9000); source.end(); f.advance(9149); assert.equal(f.stops.length, 0);
  f.advance(9150); assert.equal(f.stops[0].at, 9150);
});

test('early cue completion does not shorten the original seven-second tail', async () => {
  const f = fixture(); f.arm(); f.advance(1000); const source = await f.start();
  f.advance(2000); source.end(); f.advance(6999); assert.equal(f.stops.length, 0);
  f.advance(7000); assert.equal(f.stops.length, 1);
});

for(const mode of ['pending', 'rejected', 'empty', 'muted', 'cancelled']) test(`${mode} decode does not extend recording`, async () => {
  const f = fixture(); f.arm(); f.advance(1000); f.play();
  if(mode === 'rejected') f.loads.get('highScoreFirst').reject(new Error('decode failed'));
  if(mode === 'empty') f.loads.get('highScoreFirst').resolve(null);
  if(mode === 'muted') {f.ctx.audioMuted = true; f.loads.get('highScoreFirst').resolve({duration: 8});}
  if(mode === 'cancelled') {f.ctx.sfx.stopCueNames(['highScoreFirst']); f.loads.get('highScoreFirst').resolve({duration: 8});}
  await flush(); f.advance(7000); assert.equal(f.stops.length, 1); assert.equal(f.sources.length, 0);
});

for(const cue of ['gameOver', 'challengeResults', 'formationArrival']) test(`${cue} is not an extension cue`, async () => {
  const f = fixture(); f.arm(); f.advance(1000); await f.start(cue, 20);
  f.advance(7000); assert.equal(f.stops.length, 1);
});

test('missing ended event has a duration-based watchdog', async () => {
  const f = fixture(); f.arm(); f.advance(1000); await f.start();
  f.advance(9499); assert.equal(f.stops.length, 0); f.advance(9500); assert.equal(f.stops.length, 1);
});

test('long finite sources cannot exceed the fifteen-second absolute cap', async () => {
  const f = fixture(); f.arm(); f.advance(1000); await f.start('highScoreFirst', 100);
  f.advance(14999); assert.equal(f.stops.length, 0); f.advance(15000); assert.equal(f.stops.length, 1);
});

test('nonfinite decoded duration does not extend recording', async () => {
  const f = fixture(); f.arm(); f.advance(1000); await f.start('highScoreFirst', Infinity);
  f.advance(7000); assert.equal(f.stops.length, 1);
});

test('immediate exit cancels tail and releases its ended listener', async () => {
  const f = fixture(); f.arm(); f.advance(1000); const source = await f.start();
  f.advance(2000); f.ctx.stopRunRecording(); assert.equal(f.stops[0].at, 2000);
  assert.equal(f.timers.size, 0); assert.equal(source.listeners.size, 1);
  source.end(); f.advance(20000); assert.equal(f.stops.length, 1);
});

test('stale callbacks cannot stop a new recorder even with a reused session ID', async () => {
  const f = fixture(); f.arm(); f.advance(1000); const source = await f.start();
  const stale = [...f.callbacks]; f.ctx.stopRunRecording(); const rec = f.newRecorder(); f.arm();
  for(const fn of stale) fn(); source.end(); f.advance(7999);
  assert.equal(f.ctx.VIDEO_REC.rec, rec); assert.equal(f.stops.length, 1);
  f.advance(8000); assert.equal(f.stops.length, 2);
});

test('old pending decode cannot extend a replacement recorder', async () => {
  const f = fixture(); f.arm(); f.advance(1000); f.play();
  f.ctx.stopRunRecording(); f.newRecorder(); f.arm();
  f.loads.get('highScoreFirst').resolve({duration: 20}); await flush();
  f.advance(8000); assert.equal(f.stops.length, 2);
});

test('one ended layer does not discard another active results layer', async () => {
  const f = fixture(); f.arm(); f.advance(1000); const first = await f.start();
  f.advance(2000); const second = await f.start('highScoreOther', 9);
  f.advance(9000); first.end(); f.advance(10000); assert.equal(f.stops.length, 0);
  f.advance(11000); second.end(); f.advance(11150); assert.equal(f.stops.length, 1);
});

test('duplicate tail scheduling does not reset the absolute deadline or lose active cues', async () => {
  const f = fixture(); f.arm(); f.advance(1000); await f.start('highScoreFirst', 100);
  f.advance(6000); f.arm(); f.advance(14999); assert.equal(f.stops.length, 0);
  f.advance(15000); assert.equal(f.stops.length, 1);
});

test('decode resolving after the recorder stopped does not reopen recording', async () => {
  const f = fixture(); f.arm(); f.play(); f.advance(7000);
  f.loads.get('highScoreFirst').resolve({duration: 8}); await flush();
  f.advance(20000); assert.equal(f.stops.length, 1); assert.equal(f.ctx.VIDEO_REC.active, 0);
});

test('already queued superseded timeout cannot stop an extended tail', async () => {
  const f = fixture(); f.arm(); const old = f.callbacks.at(-1);
  f.advance(1000); await f.start(); f.advance(7000); old();
  assert.equal(f.stops.length, 0); f.advance(9500); assert.equal(f.stops.length, 1);
});

test('a rejected source.start does not count as playback', async () => {
  const f = fixture(); f.arm(); f.ctx.failStart = true; await f.start();
  f.advance(7000); assert.equal(f.stops.length, 1);
});

test('future-scheduled sources are not treated as already playing', async () => {
  const f = fixture(); f.arm(); await f.start('highScoreFirst', 8, {delay: 10});
  f.advance(7000); assert.equal(f.stops.length, 1);
});

test('actual finite crop duration, not the full buffer, determines watchdog', async () => {
  const f = fixture(); f.arm(); f.advance(6000);
  await f.start('highScoreFirst', 100, {clipStart: 2, clipDuration: 2});
  f.advance(8499); assert.equal(f.stops.length, 0);
  f.advance(8500); assert.equal(f.stops.length, 1);
});

test('starting another whitelisted cue near the cap cannot move the cap', async () => {
  const f = fixture(); f.arm(); f.advance(1000); await f.start('highScoreFirst', 100);
  f.advance(14000); await f.start('highScoreOther', 100);
  f.advance(15000); assert.equal(f.stops.length, 1); assert.equal(f.timers.size, 0);
  for(const source of f.sources) assert.equal(source.listeners.size, 1);
});

test('late ended from a replaced recorder does not alter the new deadline', async () => {
  const f = fixture(); f.arm(); f.advance(1000); const oldSource = await f.start();
  f.advance(2000); f.ctx.stopRunRecording(); f.newRecorder(); f.arm();
  f.advance(8000); oldSource.end(); f.advance(9000); assert.equal(f.stops.length, 2);
});

test('a stale session arm cannot freeze metadata or schedule a new recorder stop', () => {
  const f = fixture();
  f.ctx.stopRunRecordingAfterAudioTail(7000, 'previous-session');
  assert.equal(f.ctx.VIDEO_REC.rec.replayStopMeta, undefined);
  assert.equal(f.timers.size, 0); f.advance(20000); assert.equal(f.stops.length, 0);
});

test('actual startRunRecording stops the old tail and isolates a same-ID replacement', async () => {
  const f = fixture(); f.arm(); f.advance(1000); const oldSource = await f.start();
  const oldTimers = [...f.callbacks];
  f.advance(2000); f.ctx.startRunRecording();
  const replacement = f.ctx.VIDEO_REC.rec;
  assert.equal(f.stops.length, 1); assert.equal(f.stops[0].at, 2000);
  assert.equal(replacement.state, 'recording'); assert.equal(f.timers.size, 0);
  oldSource.end(); for(const fn of oldTimers) fn(); f.advance(20000);
  assert.equal(f.ctx.VIDEO_REC.rec, replacement); assert.equal(f.ctx.VIDEO_REC.active, 1);
});

test('new actual recorder keeps its own cue lifetime after an old decode resolves', async () => {
  const f = fixture(); f.arm(); f.advance(1000); f.play('highScoreFirst', 'old');
  f.advance(2000); f.ctx.startRunRecording(); f.arm();
  f.advance(3000); const current = await f.start('highScoreOther', 8);
  f.loads.get('old').resolve({duration: 100}); await flush();
  f.advance(9000); assert.equal(f.stops.length, 1);
  f.advance(11000); current.end(); f.advance(11150); assert.equal(f.stops.length, 2);
});

test('looping whitelisted source cannot extend the recorder tail', async () => {
  const f = fixture(); f.arm(); f.ctx.sourceLoop = true;
  const source = await f.start(); assert.equal(source.loop, true);
  f.advance(7000); assert.equal(f.stops.length, 1);
});

for(const delay of [undefined, 0, 100, 2200, 2400, 4500]) test(`public stop delay ${delay} retains its no-cue deadline`, () => {
  const f = fixture(); f.ctx.window.stopRunRecordingAfterAudioTail(delay);
  const expected = delay === undefined ? 2200 : delay;
  if(expected > 0) {f.advance(expected - 1); assert.equal(f.stops.length, 0);}
  f.advance(expected); assert.equal(f.stops[0].at, expected);
});

test('later shorter public delay still advances the original no-cue deadline', () => {
  const f = fixture(); f.arm(); f.advance(1000);
  f.ctx.window.stopRunRecordingAfterAudioTail(100);
  f.advance(1099); assert.equal(f.stops.length, 0);
  f.advance(1100); assert.equal(f.stops[0].at, 1100);
});

test('later longer public delay cannot postpone the original no-cue deadline', () => {
  const f = fixture(); f.ctx.window.stopRunRecordingAfterAudioTail(100);
  f.advance(50); f.arm(); f.advance(100); assert.equal(f.stops[0].at, 100);
});

test('public shorter delay retains eligible cue and does not reset the hard cap', async () => {
  const f = fixture(); f.arm(); f.advance(1000); await f.start('highScoreFirst', 100);
  f.ctx.window.stopRunRecordingAfterAudioTail(100);
  f.advance(14999); assert.equal(f.stops.length, 0);
  f.advance(15000); assert.equal(f.stops[0].at, 15000);
});
