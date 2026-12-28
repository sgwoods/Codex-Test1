'use strict';
const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const {capture,replay,sources,hash} = require('./aurora');

// Late stage 1: one damaged boss remains. Only the opening is staged.
const scenario = {
  initial:{stage:1,p:{x:140,y:335}},
  resize:true,
  setup(world) {
    const boss = world.e.find(e=>e.t==='boss' && e.c===6);
    Object.assign(boss,{form:1,x:140,y:45,hp:1});
    Object.assign(world,{e:[boss],scriptI:10,scriptT:29.59,scriptShotT:99});
  }
};
const pauses = [[81,111],[781,801]];
let time = 0;
const schedule = Array.from({length:950},(_,i)=>{
  const dt = [1/120,1/60,1/30,.013,.019][i%5];
  time += dt;
  const tick = i+1;
  const edges = [736,737].includes(tick)
    ? [{code:'Space',type:tick===736?'key_down':'key_up',t:time}] : [];
  return {dt,edges,toggle:pauses.some(pair=>pair.includes(tick))};
});
const frames = capture(schedule,scenario);
const at = tick=>frames[tick-1].after;
const events = frames.flatMap((frame,i)=>frame.events.map(e=>({tick:i+1,...e})));
const milestones = ['capture_started','fighter_captured','player_shot','captured_fighter_released',
  'fighter_rescued','stage_clear'];
const ticks = Object.fromEntries(milestones.map(type=>[type,events.find(e=>e.type===type)?.tick]));
const run = (from,change)=>replay(frames,from,change,scenario);
const {world,external} = frames.at(-1).after;
const report = {
  sources,method:hash(fs.readFileSync(require.resolve('./aurora'))),fixture:hash(fs.readFileSync(__filename)),
  trace:hash(JSON.stringify(frames.map(f=>hash(JSON.stringify(f))))),
  ticks,pauses,frames:frames.length,
  final:{simT:world.simT,wallMs:external.now,score:world.score,lives:world.lives,dual:world.p.dual,...world.stats},
  firstDifference:{
    launch:run(0),beamPaused:run(90),carried:run(400),dockPaused:run(790),
    detached:run(90,s=>{s.world.p.capBoss=structuredClone(s.world.p.capBoss);}),
    unpaused:run(90,s=>{s.external.paused=false;}),
    dockExpired:run(800,s=>{s.world.cap.t=0;})
  }
};

if (process.argv.includes('--report')) {
  console.log(JSON.stringify(report,null,2));
} else {
  test('one projectile releases the diving carrier; auto-dock precedes stage clear',()=>{
    assert.deepEqual(events.filter(e=>milestones.includes(e.type)).map(e=>e.type),milestones);
    assert.equal(events.find(e=>e.type==='fighter_rescued').autoDock,1);
    assert.equal(at(400).world.e[0].carry,1);
    assert.equal(at(790).world.cap.mode,'dock');
    assert.equal(world.cap,null);
    assert.equal(world.p.dual,1);
    assert.equal(world.lives,at(1).world.lives-1);
    assert.equal(world.stats.shots,1);
    assert.equal(world.stats.hits,1);
  });
  test('pause freezes world, keys, RNG and telemetry; wall time continues',()=>{
    for (const [start,resume] of pauses) {
      const before = at(start-1);
      for (let i=start;i<resume;i++) {
        const {world,external} = at(i);
        assert.deepEqual(world,before.world);
        assert.deepEqual(external,{...before.external,now:external.now,paused:true});
        assert(external.now>at(i-1).external.now);
        assert.deepEqual(frames[i-1].events,[]);
      }
      assert.equal(at(resume).external.paused,false);
      assert.equal(at(resume).world.simT,before.world.simT+schedule[resume-1].dt);
    }
  });
  test('fresh VM restores preserve attachment and replay both resume edges',()=>{
    assert.equal(at(90).world.p.capBoss,at(90).world.e[0]);
    const d = report.firstDifference;
    for (const result of [d.launch,d.beamPaused,d.carried,d.dockPaused]) assert.equal(result,null);
  });
  test('detached boss, lost pause and expired dock diverge on the first affected step',()=>{
    const {detached,unpaused,dockExpired} = report.firstDifference;
    assert.deepEqual(detached,{tick:91,field:'world.p.capBossIndex',expected:0,actual:-1});
    assert.equal(unpaused.tick,91);
    assert.match(unpaused.field,/^world\./);
    assert.equal(dockExpired.tick,801);
    assert.notDeepEqual(dockExpired.expected,dockExpired.actual);
  });
  test('capture receipt matches measured baseline',()=>{
    assert.deepEqual(report,require('./rescue-evidence.json'));
  });
}
