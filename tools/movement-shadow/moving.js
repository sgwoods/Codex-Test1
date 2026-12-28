'use strict';
const runtime=require('./shadow').runtime();
const {brake}=require('./brake');
const initial=require('./evidence.json');
const assert=require('node:assert/strict');
assert.equal(runtime.hash,initial.runtimeSha256);

function replay({name,kind,sign,offset,phase,pair=false,heldOut=false,
  cadence=heldOut?[3,1,4,2]:[1,2,4],speed=heldOut?165:120,fall=heldOut?345:300,
  initialSpeed=369.6,turnTick=heldOut?3:4,spacing=42,secondSpeed=95,secondY=285},policy,diagnostic){
  assert.ok(['frozen','shadow','brake','padded','joint','guard'].includes(policy));
  const p={x:140,y:335,vx:sign*initialSpeed,s:440,accel:12,decel:18,
    manualTapSpeed:248,manualTapWindow:.072,manualReverseWindow:.11,
    spawn:0,captured:false,returning:false};
  const hazard={x:140+sign*offset,y:295};
  const bullet=kind==='bullet';
  const state={p,stage:6,lives:2,simT:0,pb:[],
    e:bullet?[]:[{...hazard,id:1,t:'bee',hp:1,dive:1}],
    eb:bullet?[{...hazard,vx:-sign*speed,vy:fall}]:[]};
  if(pair)state.eb.push({x:140+sign*(offset-spacing),y:secondY,vx:sign*secondSpeed,vy:fall});
  let previous;
  const actions=[];
  for(let tick=0;tick<12;tick++){
    const dt=cadence[(tick+phase)%cadence.length]/120;
    const axis=['brake','padded','joint','guard'].includes(policy)?
      brake(runtime,state,previous,name,sign,dt,policy!=='brake',
        policy==='joint'||policy==='guard',policy==='guard'):
      runtime.decide(state,name,sign,[dt,dt],policy==='shadow',p).axis;
    actions.push(axis);
    previous={stage:state.stage,simT:state.simT,e:structuredClone(state.e)};
    Object.assign(p,runtime.advance(p,name,axis,dt));
    // Hidden trajectory belongs to the simulator, never the resolver.
    for(const body of state.e){
      body.x+=sign*(kind==='turn'&&tick>=turnTick?speed:-speed)*dt;
      body.y+=fall*dt;
    }
    if(runtime.collision(state,p.x,dt)){
      if(diagnostic){
        diagnostic.primary=runtime.collision({...state,eb:state.eb.slice(0,bullet?1:0)},p.x,dt);
        diagnostic.secondary=pair && runtime.collision({...state,e:[],eb:state.eb.slice(-1)},p.x,dt);
      }
      return {hit:true,actions};
    }
    // collision() advances bullets on a clone only.
    for(const b of state.eb){b.x+=b.vx*dt;b.y+=b.vy*dt;}
    state.simT+=dt;
  }
  return {hit:false,actions};
}

function measure(){
  const report={baseline:'aa332e90972ff449820e654f0a4116e5fe6d8a2f',
    runtimeSha256:runtime.hash,rows:[],examples:{}};
  for(const name of ['expert','professional'])for(const kind of ['body','turn','bullet']){
    const row={name,kind,n:0,brakeHits:0};
    const controls=['frozen','shadow'];
    for(const policy of controls)row[policy]={hits:0,saved:0,regressed:0};
    for(const sign of [-1,1])for(const phase of [0,1,2])for(let offset=0;offset<=96;offset+=2){
      const fixture={name,kind,sign,phase,offset};
      const candidate=replay(fixture,'brake');
      row.n++;
      row.brakeHits+=Number(candidate.hit);
      for(const policy of controls){
        const base=replay(fixture,policy);
        row[policy].hits+=Number(base.hit);
        if(base.hit===candidate.hit)continue;
        const outcome=candidate.hit?'regressed':'saved';
        row[policy][outcome]++;
        if(policy==='shadow')report.examples[outcome]??={fixture,base,candidate};
      }
    }
    report.rows.push(row);
  }
  return report;
}
if(require.main===module)console.log(JSON.stringify(measure(),null,2));
module.exports={measure,replay};
