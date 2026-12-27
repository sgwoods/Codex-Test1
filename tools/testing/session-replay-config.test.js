const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const childProcess = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const inputRoot = process.env.SESSION_REVIEW_INPUT_ROOT || root;
const source = process.env.SESSION_PARSER_BASELINE
  ? childProcess.execFileSync('git', ['show', `${process.env.SESSION_PARSER_BASELINE}:tools/harness/run-gameplay.js`], {cwd:root, encoding:'utf8'})
  : fs.readFileSync(path.join(inputRoot, 'tools/harness/run-gameplay.js'), 'utf8');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/guardians-session-export.json'), 'utf8'));
function parse(data, args = {}, scenario = false){
  const context = vm.createContext({fs:{readFileSync:() => JSON.stringify(data)}, path, args});
  const functions = source.slice(source.indexOf('function inferConfig('), source.indexOf('async function replay('));
  const overrides = source.slice(source.indexOf('  if(args.seed'), source.indexOf("  if(args['auto-video']"));
  vm.runInContext(`${functions}\nconst spec = ${scenario ? 'specFromScenario' : 'specFromSession'}('/fixture.json');\n${overrides}\nresult = spec;`, context);
  return JSON.parse(JSON.stringify(context.result));
}
function session(identity = {}){
  return {session:{events:[{t:0.003,type:'stage_spawn',stage:2,...identity},{t:0.004,type:'game_start',...identity}],snapshots:[{tag:'stage_spawn',lives:5}]}};
}

test('actual sanitized Guardians export preserves semantic configuration', () => {
  const spec = parse(fixture);
  assert.deepEqual(spec.config, {stage:1,ships:3,challenge:false,gameKey:'galaxy-guardians-preview',persona:'advanced',watchMode:true,watchScope:'game'});
  assert.equal(spec.seed,1979);
  assert.deepEqual(spec.actions,[]);
  assert.deepEqual(parse({session:{...fixture.session,...spec.config}}).config,spec.config);
});
for(const gameKey of ['aurora-galactica','galaxy-guardians-preview']){
  for(const persona of ['novice','advanced','expert','professional']){
    test(`${gameKey} Watch ${persona} semantic roundtrip`, () => {
      const data = session({gameKey,persona,watchMode:true,watchScope:'challenges'});
      const config = parse(data).config;
      assert.equal(config.gameKey,gameKey);
      assert.equal(config.persona,persona);
      assert.equal(config.watchMode,true);
      assert.equal(config.watchScope,'challenges');
      assert.deepEqual(parse({session:{...data.session,...config}}).config,config);
    });
  }
}
test('human and non-Watch harness persona remain distinct', () => {
  assert.equal(parse(session({persona:null,watchMode:false})).config.persona,null);
  assert.equal(parse(session({persona:'expert',watchMode:false})).config.persona,'expert');
});
for(const [key,value] of Object.entries({gameKey:'unknown',persona:'rival',watchMode:'true',watchScope:'tour'})){
  test(`reject malformed ${key}`, () => assert.throws(() => parse(session({[key]:value})), /Unsupported session/));
  test(`reject conflicting ${key}`, () => {
    const good = {gameKey:'aurora-galactica',persona:'expert',watchMode:true,watchScope:'game'};
    const other = {gameKey:'galaxy-guardians-preview',persona:'advanced',watchMode:false,watchScope:'challenges'};
    const data = session(good);
    data.session[key] = other[key];
    assert.throws(() => parse(data),/Conflicting session/);
  });
}
test('late events and end snapshot cannot override opening identity', () => {
  const data = session({gameKey:'galaxy-guardians-preview',persona:'advanced',watchMode:true});
  data.session.events.push({t:9,type:'stage_spawn',gameKey:'aurora-galactica',persona:'expert'});
  data.session.snapshots.push({tag:'export',gameKey:'aurora-galactica',persona:'expert'});
  assert.equal(parse(data).config.gameKey,'galaxy-guardians-preview');
  assert.equal(parse(data).config.persona,'advanced');
});
test('legacy unidentified session deliberately defaults to Aurora', () => {
  assert.equal(parse(session()).config.gameKey,'aurora-galactica');
  assert.equal(parse({session:{events:[],snapshots:[]}}).config.gameKey,'aurora-galactica');
});
test('Rival root, opening, and later ownership are explicitly unsupported', () => {
  for(const location of ['root','opening','late']){
    const data = session();
    if(location === 'root') data.session.playerTwo = {enabled:true};
    if(location === 'opening') data.session.events[1].playerTwo = {enabled:true};
    if(location === 'late') data.session.snapshots.push({playerTwo:{enabled:true}});
    assert.throws(() => parse(data), /Unsupported Rival/);
  }
  const data = session({playerTwo:{enabled:false}});
  assert.equal(parse(data).config.gameKey,'aurora-galactica');
});
test('Watch without policy and malformed session shape fail clearly', () => {
  assert.throws(() => parse(session({watchMode:true})), /explicit persona/);
  for(const data of [{},{session:{}},{session:{events:[null],snapshots:[]}}]) assert.throws(() => parse(data), /Invalid session/);
});
test('valid zero seed and explicit CLI seed precedence', () => {
  const data = session();
  data.session.seed = 0;
  assert.equal(parse(data).seed,0);
  assert.equal(parse(data,{seed:'91001'}).seed,91001);
  data.session.seed = 1979;
  assert.equal(parse(data,{seed:'0'}).seed,0);
});
test('existing CLI persona override preserves Watch scope and game selection', () => {
  const spec = parse(fixture,{persona:'EXPERT'});
  assert.equal(spec.config.persona,'expert');
  assert.equal(spec.config.watchMode,true);
  assert.equal(spec.config.watchScope,'game');
  assert.equal(spec.config.gameKey,'galaxy-guardians-preview');
  assert.throws(() => parse(session({persona:'invalid'}),{persona:'expert'}),/Unsupported/);
});
test('scenario config pass-through and CLI overrides remain intact', () => {
  const spec = parse({seed:1979,config:{gameKey:'galaxy-guardians-preview',persona:'advanced',watchMode:true,watchScope:'challenges',stage:3,ships:6,audioTheme:'classic'}},{persona:'PROFESSIONAL',seed:'0'},true);
  assert.equal(spec.seed,0);
  assert.equal(spec.config.persona,'professional');
  assert.equal(spec.config.gameKey,'galaxy-guardians-preview');
  assert.equal(spec.config.watchScope,'challenges');
  assert.equal(spec.config.stage,3);
  assert.equal(spec.config.ships,6);
  assert.equal(spec.config.audioTheme,'classic');
});

function auroraOpening(){
  return {session:{events:[
    {type:'game_start',t:.003,stage:2,persona:'expert',watchMode:true,watchScope:'challenges'},
    {type:'stage_spawn',t:.004,stage:2,challenge:true,persona:'expert'},
    {type:'stage_spawn',t:90,stage:3,challenge:false,persona:'advanced',gameKey:'galaxy-guardians-preview'}
  ],snapshots:[{tag:'stage_spawn',stage:2,lives:3}]}};
}
test('Aurora post-start opening spawn preserves forced challenge without later-stage leakage', () => {
  const config=parse(auroraOpening()).config;
  assert.equal(config.challenge,true);
  assert.equal(config.stage,2);
  assert.equal(config.persona,'expert');
  assert.equal(config.gameKey,'aurora-galactica');
});
test('post-start opening spawn identity participates in conflict validation', () => {
  const data=auroraOpening();data.session.events[1].persona='advanced';
  assert.throws(()=>parse(data),/Conflicting session persona/);
});
test('post-start opening identity is read when absent from start', () => {
  const data=auroraOpening();data.session.events[1].gameKey='galaxy-guardians-preview';
  assert.equal(parse(data).config.gameKey,'galaxy-guardians-preview');
});
test('missing opening spawn never searches through gameplay or another stage', () => {
  for(const replacement of [{type:'player_shot',t:.004},{type:'stage_spawn',stage:4,t:90,gameKey:'galaxy-guardians-preview'}]){
    const data=auroraOpening();data.session.events[1]=replacement;
    assert.equal(parse(data).config.gameKey,'aurora-galactica');
    assert.equal(parse(data).config.persona,'expert');
    assert.equal(parse(data).config.challenge,false);
  }
});

const nativeSource=fs.readFileSync(path.join(inputRoot,'tools/harness/check-guardians-replay-offline.js'),'utf8');
function checkFiring(sessions,bounds){
  const context=vm.createContext({assert,sessions,bounds});
  const start=nativeSource.indexOf('function assertHumanFiring(');
  if(start>=0){
    vm.runInContext(nativeSource.slice(start,nativeSource.indexOf('async function main()',start))+'\nassertHumanFiring(sessions,bounds);',context);
  }else{
    // Execute the preserved original assertion to demonstrate its false acceptance.
    const original=nativeSource.split('\n').find(line=>line.includes('assert(sessions.some'));
    assert(original,'Missing original native firing assertion');
    vm.runInContext(original,context);
  }
}
function firingFixture(){
  return {sessions:[{id:'old-watch',events:[{type:'player_shot',t:1}]},{id:'human',events:[
    {type:'player_shot',t:1}, {type:'key_down',code:'Space',t:2},
    {type:'player_shot',t:2.1}, {type:'key_up',code:'Space',t:2.2}
  ]}],bounds:{sessionId:'human',endSessionId:'human',startIndex:1,endIndex:4,startTime:2,endTime:2.2}};
}
test('native firing accepts only a new-session shot during Space',()=>{
  const f=firingFixture();assert.doesNotThrow(()=>checkFiring(f.sessions,f.bounds));
});
test('native firing rejects old Watch and pre-Space human shots',()=>{
  const f=firingFixture();f.sessions[1].events[2]={type:'unrelated',t:2.1};
  assert.throws(()=>checkFiring(f.sessions,f.bounds));
});
test('native firing rejects missing export and session replacement',()=>{
  const f=firingFixture();
  assert.throws(()=>checkFiring(f.sessions.slice(0,1),f.bounds));
  assert.throws(()=>checkFiring(f.sessions,{...f.bounds,endSessionId:'restarted'}));
});
test('native firing rejects shots outside recording-clock bounds and after release',()=>{
  for(const t of [1.9,2.3]){
    const f=firingFixture();f.sessions[1].events[2].t=t;
    assert.throws(()=>checkFiring(f.sessions,f.bounds));
  }
  const f=firingFixture();[f.sessions[1].events[2],f.sessions[1].events[3]]=[f.sessions[1].events[3],f.sessions[1].events[2]];
  assert.throws(()=>checkFiring(f.sessions,f.bounds));
});
test('native firing requires recorded Space press and release',()=>{
  for(const index of [1,3]){
    const f=firingFixture();f.sessions[1].events[index].code='ArrowRight';
    assert.throws(()=>checkFiring(f.sessions,f.bounds));
  }
});
