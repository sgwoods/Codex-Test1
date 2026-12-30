'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');

const hash = data => createHash('sha256').update(data).digest('hex');
const sources = {};
const scripts = ['game-pack', 'gameplay-adapter', 'runtime'].map(name => {
  const filename = '13-galaxy-guardians-' + name + '.js';
  const code = fs.readFileSync(path.join(__dirname, '../../src/js', filename), 'utf8');
  sources[filename] = hash(code);
  return new vm.Script(code, {filename});
});
const copy = value => JSON.parse(JSON.stringify(value));

function machine(checkpoint, seed = 1979, maxPlayableStage) {
  const ctx = vm.createContext({
    window:{}, applicationReleaseRecord:(_, defaults) => defaults, buildPlatformInfo:() => ({}),
    keys:{}, S:{watchMode:true, watchPersona:'advanced'}
  });
  for (const script of scripts) script.runInContext(ctx);
  const state = checkpoint ? copy(checkpoint.state) : ctx.createGalaxyGuardiansRuntimeState({seed,maxPlayableStage});
  // rngSeed is the initial seed. Rebuild the runtime closure at its exact draw offset.
  const next = state.rng || ctx.guardiansRuntimeRng(state.rngSeed);
  let draws = 0;
  state.rng = () => { draws++; return next(); };
  while (draws < (checkpoint?.draws ?? 0)) state.rng();
  function snapshot() {
    const {rng, ...data} = state;
    return {state:structuredClone(data), draws};
  }
  return {ctx,state,snapshot};
}

function capture() {
  const {ctx,state,snapshot} = machine();
  const tape = {sources, initial:snapshot(), ticks:[]};
  ctx.active = state;
  vm.runInContext('GALAXY_GUARDIANS_ACTIVE_DEV_STATE=active',ctx);
  // The step is the observation boundary. Suppress only post-step shell sinks.
  ctx.syncGalaxyGuardiansShellState = () => {};
  ctx.mirrorGalaxyGuardiansRuntimeEvents = () => {};
  ctx.playGalaxyGuardiansRuntimeCues = () => {};
  const step = ctx.stepGalaxyGuardiansRuntime;
  ctx.stepGalaxyGuardiansRuntime = (s,dt,input) => {
    const tick = {dt,input:structuredClone(input),memory:structuredClone(s.personaMemory)};
    const result = step(s,dt,input);
    tape.ticks.push({...tick,after:snapshot()});
    return result;
  };
  for (let i=0; i<720; i++) ctx.updateGalaxyGuardiansDevPreview(1/60);
  assert.equal(tape.ticks.length,720);
  return tape;
}

function difference(a,b,field='') {
  if (Object.is(a,b)) return null;
  if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) {
    for (const key of new Set([...Object.keys(a),...Object.keys(b)])) {
      const diff = difference(a[key],b[key],field ? field+'.'+key : key);
      if (diff) return diff;
    }
    return null;
  }
  return {field,expected:a ?? null,actual:b ?? null};
}

function replay(tape, {from=0, checkpoint, regenerate=false, omitMemory=false, worldOnly=false}={}) {
  assert.deepEqual(tape.sources,sources);
  assert(Number.isInteger(from) && from>=0 && from<tape.ticks.length);
  const {ctx,state,snapshot} = machine(checkpoint ?? (from ? tape.ticks[from-1].after : tape.initial));
  for (let i=from; i<tape.ticks.length; i++) {
    const {dt,input,memory,after} = tape.ticks[i];
    if (regenerate) {
      const live = ctx.galaxyGuardiansHarnessPersonaInput(state,'advanced');
      const diff = difference(input,live,'input');
      if (diff) return {tick:i+1,...diff};
    } else if (!omitMemory) {
      state.personaMemory = copy(memory);
    }
    ctx.stepGalaxyGuardiansRuntime(state,dt,input);
    const actual = snapshot();
    const diff = worldOnly ? difference(after.state,actual.state,'state') : difference(after,actual);
    if (diff) return {tick:i+1,...diff};
  }
  return null;
}

module.exports = {capture,replay,hash,machine,sources};
