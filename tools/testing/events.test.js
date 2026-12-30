const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = name => fs.readFileSync(path.join(__dirname, '../../src/js', name), 'utf8');
const aurora = 'aurora-galactica';
const guardians = 'galaxy-guardians-preview';

function fixture() {
  const events = [], listeners = {};
  const ctx = vm.createContext({
    window: {addEventListener(name, fn) { listeners[name] = fn; },
      navigation: {addEventListener(name, fn) { listeners[name] = fn; }}},
    setTimeout(fn) { ctx.flush = fn; },
    DEFAULT_TEST_CFG: {stage: 1},
    performance: {now: () => ctx.now},
    now: 0, events, listeners,
    metricsEnabled:()=>true,
    platformMetric: (...args) => events.push(args)
  });
  vm.runInContext(source('02-replay-telemetry.js'), ctx);
  return ctx;
}

test('reload sends once before teardown or falls back to pagehide',()=>{
  for(const early of [true,false]){
    const c=fixture();
    c.beginMetricRun(aurora,{stage:1});
    c.listeners.navigate({navigationType:'reload',signal:{aborted:false}});
    if(early)c.flush();
    assert.equal(c.events.length,early?3:2);
    c.listeners.pagehide({});
    c.flush();
    assert.deepEqual(c.events.slice(2),[['game_abandoned',aurora,'human',1,0]]);
  }
});

test('reload ignores cancellation, withdrawn consent and replacement runs',()=>{
  const c=fixture();
  c.beginMetricRun(aurora,{stage:1});
  const e={navigationType:'reload',signal:{aborted:false}};
  c.listeners.navigate({...e,defaultPrevented:true});
  c.flush();
  c.listeners.navigate({...e,signal:{aborted:true}});
  c.flush();
  c.listeners.navigate(e);
  c.discardMetricRun();
  c.flush();
  assert.equal(c.events.length,2);
  c.beginMetricRun(aurora,{stage:1});
  c.listeners.navigate(e);
  c.beginMetricRun(guardians,{stage:1});
  c.flush();
  c.finishMetricRun('game_completed');
  assert.equal(c.events.at(-1)[0],'game_completed');
});

test('consent starts next game and withdrawal discards active timers',()=>{
  const c=fixture();
  c.metricsEnabled=()=>false;
  c.beginMetricRun(aurora,{stage:1});
  c.metricsEnabled=()=>true;
  c.finishMetricRun();
  assert.equal(c.events.length,0);
  c.beginMetricRun(aurora,{stage:1});
  c.discardMetricRun();
  c.finishMetricRun();
  assert.equal(c.events.length,2);
});
test('Aurora counts each stage once and only one terminal event', () => {
  const c = fixture();
  c.beginMetricRun(aurora, {stage: 1});
  for (const stage of [1, 2, 1, 2]) c.reachMetricStage(stage);
  c.now = 12999;
  c.finishMetricRun('game_completed');
  c.finishMetricRun('game_completed');
  c.listeners.pagehide({});
  assert.deepEqual(c.events, [
    ['game_started', aurora, 'human', 1],
    ['stage_reached', aurora, 'human', 1],
    ['stage_reached', aurora, 'human', 2],
    ['game_completed', aurora, 'human', 2, 12]
  ]);
});

test('Guardians watch, errors and exit use bounded aggregate dimensions only', () => {
  const c = fixture();
  c.beginMetricRun(guardians, {stage: 1, watchMode: true, persona: 'private'});
  c.reachMetricStage(1234);
  c.listeners.error({message: 'private'});
  c.now = 90000000;
  c.listeners.pagehide({persisted: true});
  assert.equal(c.events.length, 5);
  c.listeners.pagehide({});
  c.finishMetricRun();
  assert.deepEqual(c.events, [
    ['game_started', guardians, 'watch', 1],
    ['watch_started', guardians, 'watch', 1],
    ['stage_reached', guardians, 'watch', 1],
    ['stage_reached', guardians, 'watch', 999],
    ['runtime_error', guardians, 'watch', 999],
    ['game_abandoned', guardians, 'watch', 999, 86400]
  ]);
});

test('demo, harness, custom starts and rival never count as human', () => {
  const c = fixture();
  c.beginMetricRun(aurora, {attract: true});
  c.reachMetricStage(1);
  assert.equal(c.events.length, 0);
  c.beginMetricRun(aurora, {stage: 1, playerTwo: {enabled: true}});
  c.beginMetricRun(guardians, {stage: 4}, {stage: 4});
  vm.runInContext('metricHarnessStart=true', c);
  c.beginMetricRun(aurora, {stage: 1});
  assert.deepEqual(c.events.map(e => e[2]), ['rival','rival','rival','test','test','test','test','test']);
  assert.deepEqual(c.events[2], ['game_abandoned', aurora, 'rival', 1, 0]);
  delete c.platformMetric;
  c.finishMetricRun();
  c.beginMetricRun(aurora, {stage: 1});
});

test('replay starts on playback, not resume, and rejects arbitrary game keys', () => {
  const c = fixture();
  const movie = source('06-movie.js');
  const start = movie.indexOf('if(movieVideo){\n movieVideo.addEventListener');
  assert.ok(start >= 0);
  Object.assign(c, {movieVideo: c.window, MOVIE: {current: {gameKey: guardians}},
    updateMovieTimeline() {}, updateMovieControls() {}});
  vm.runInContext(movie.slice(start, movie.indexOf('\n}', start)+2), c);
  c.listeners.playing();
  c.listeners.pause();
  c.listeners.playing();
  c.listeners.ended();
  c.MOVIE.current.gameKey = 'private';
  c.listeners.playing();
  assert.deepEqual(c.events, [
    ['replay_started', guardians, 'replay', 0],
    ['replay_started', 'platform', 'replay', 0]
  ]);
});
