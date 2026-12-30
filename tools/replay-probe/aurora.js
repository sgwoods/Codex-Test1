'use strict';
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {session, hash, hashes} = require('./probe');
const sources = {...hashes};
function read(name) {
  const file = 'src/js/' + name + '.js';
  const code = fs.readFileSync(path.resolve(__dirname,'../..',file),'utf8');
  sources[file] = hash(code);
  return code;
}
function part(code,start,end) {
  const a = code.indexOf(start), b = code.indexOf(end,a+start.length);
  assert(a>=0 && b>a,start);
  return code.slice(a,b);
}
const boot = read('00-boot');
const script = new vm.Script([
  part(boot,'function randUnit(', 'let DPR='),
  part(boot,'const PLAY_W=', 'const AC='),
  part(boot,'function createAuroraRuntimeState(', 'const DEFAULT_STARFIELD_PROFILE'),
  part(boot,'const isChallengeStage=', 'const snapshot='),
  part(boot,'const enemyRef=', 'function loadScoreboard('),
  part(boot,'function usesReferenceTimingModel(', 'function usesRuntimeGalagaReferenceAudio('),
  part(boot,'const REFERENCE_BOSS_MOMENT_CUES=', 'function resolvedAudioAtmosphere('),
  part(read('01-runtime-shell'),'function toggleGameplayPause(', 'function setAudioMuted('),
  part(read('01-runtime-shell'),'function movementLeftCodes(', 'function controlMoveHelpHtml('),
  part(read('02-replay-telemetry'),'function fireEnemyBullet(', 'function exportSession('),
  part(read('21-render-board'),'function enemyDims(', 'const AURORA_SHIP_GLYPH_BOUNDS'),
  read('13-aurora-game-pack'),
  part(read('13-game-pack-registry'),'const GAME_PACK_REGISTRY=', '\n{\n const savedGamePackKey='),
  ...['14-entity-model','05-player-flow',
    '05-player-combat','06-enemy-behavior','07-capture-rescue','08-score-awards',
    '09-stage-flow','10-gameplay'].map(read)
].join('\n'));

function machine(saved,scenario) {
  const noop = () => {};
  const events = [];
  const ctx = vm.createContext({
    window:{}, STORAGE_PREFIX:'', GALAXY_GUARDIANS_PACK:{metadata:{gameKey:'unused'}},
    applicationReleaseRecord:(_,defaults)=>defaults, buildPlatformInfo:()=>({}),
    readPref:()=>0, scoreBestKey:()=>'', writePref:noop,
    logEvent:(type,data)=>events.push({type,...data}), logSnapshot:noop, logCarryDebugState:noop,
    usesRuntimeGalagaReferenceAudio:()=>false,
    REFERENCE_TRANSITION_SENSITIVE_CUES:[], settingsOpen:false, syncPauseUi:noop,
    sfx:new Proxy({},{get:()=>noop}),
    BUILD_INFO:{}, started:1, paused:0, harnessClockControlled:1, recShotT:0,
    RNG_SEED:1979, RNG_STATE:1979, keys:{}, keyState:{}, now:0, aux:17
  });
  ctx.performance = {now:()=>ctx.now};
  vm.runInContext('Math.random=()=>((aux=(Math.imul(aux,1664525)+1013904223)>>>0)/4294967296)',ctx);
  script.runInContext(ctx);
  if (scenario?.resize) vm.runInContext(part(boot,'VIS.gx=17;', '\n'),ctx);
  const world = saved ? structuredClone(saved.world) :
    ctx.createAuroraRuntimeState(scenario?.initial ?? {stage:3,p:{x:140,y:340}});
  ctx.setActiveAuroraRuntimeState(world);
  if (saved) Object.assign(ctx,structuredClone(saved.external));
  else {
    ctx.spawnStage(world);
    scenario?.setup(world);
  }

  function snapshot() {
    const {RNG_STATE,keys,keyState,now,aux,recShotT,started,paused} = ctx;
    return structuredClone({world,external:{RNG_STATE,keys,keyState,now,aux,recShotT,started,paused}});
  }
  function step({dt,edges,toggle}) {
    ctx.now += dt*1000;
    if (toggle) ctx.toggleGameplayPause();
    for (const {t,code,type} of edges) {
      const down = type==='key_down';
      if (down && !ctx.keys[code]) ctx.keyState[code] = {downAt:t*1000};
      ctx.keys[code] = Number(down);
    }
    ctx.stepAuroraRuntime(world,dt);
  }
  return {world,events,snapshot,step};
}
function inputs() {
  const edges = session.events.filter(e=>['key_down','key_up'].includes(e.type) &&
    ['ArrowLeft','ArrowRight','Space','KeyA','KeyD'].includes(e.code));
  let now=0, cursor=0;
  return Array.from({length:1800},(_,i)=>{
    const dt = [1/120,1/60,1/30,.013,.019][i%5];
    now += dt*1000;
    const batch=[];
    while (edges[cursor]?.t*1000<=now) {
      const {t,code,type}=edges[cursor++];
      batch.push({t,code,type});
    }
    return {dt,edges:batch};
  });
}

// Retain complete structured graphs, not the rounded telemetry projections.
function capture(schedule=inputs(),scenario) {
  const live = machine(null,scenario);
  const frames = schedule.map(input=>{
    live.events.length=0;
    live.step(input);
    return {input,after:live.snapshot(),events:structuredClone(live.events)};
  });
  return frames;
}

function first(a,b,field='') {
  if (Object.is(a,b)) return null;
  if (a && b && typeof a==='object' && typeof b==='object' && Array.isArray(a)===Array.isArray(b)) {
    for (const k of new Set([...Object.keys(a),...Object.keys(b)])) {
      const child = field ? field+'.'+k : k;
      if (Object.hasOwn(a,k)!==Object.hasOwn(b,k)) return child;
      const diff = first(a[k],b[k],child);
      if (diff) return diff;
    }
    return null;
  }
  return field;
}

// Value comparison alone misses detached copies while the simulation is paused.
function bossIndex(world) {
  return world.p.capBoss ? world.e.indexOf(world.p.capBoss) : null;
}

function replay(frames,from=0,change=()=>{},scenario) {
  assert(Number.isInteger(from) && from>=0 && from<frames.length);
  const saved = from ? structuredClone(frames[from-1].after) : null;
  change(saved);
  const run = machine(saved,scenario);
  for (let i=from;i<frames.length;i++) {
    const {input,after,events}=frames[i];
    run.events.length=0;
    run.step(input);
    const actual = run.snapshot();
    if (bossIndex(after.world)!==bossIndex(actual.world)) {
      return {tick:i+1,field:'world.p.capBossIndex',expected:bossIndex(after.world),actual:bossIndex(actual.world)};
    }
    const field = first(after,actual) || first(events,run.events,'events');
    if (field) {
      const get = obj=>field.split('.').reduce((v,k)=>v?.[k],obj);
      return {tick:i+1,field,expected:get({...after,events}),actual:get({...actual,events:run.events})};
    }
  }
  return null;
}
module.exports = {capture,replay,sources,hash};
