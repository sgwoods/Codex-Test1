'use strict';
const {diagnose,fixtures}=require('./diagnose');
const {replay}=require('./moving');

function* fresh(){
  let seed=0x5a49f14c;
  function int(lo,hi){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return lo+Math.floor(seed/4294967296*(hi-lo+1));
  }
  for(const kind of ['body','turn','bullet'])for(let i=0;i<300;i++){
    // Shuffle a fixed 250 ms budget so even the slowest bullet passes the ship.
    const cadence=[1,2,3,4,1,2,3,4,1,2,3,4];
    for(let j=cadence.length-1;j>0;j--){
      const k=int(0,j);
      [cadence[j],cadence[k]]=[cadence[k],cadence[j]];
    }
    const trial={name:'professional',kind,sign:int(0,1)?1:-1,phase:0,
      offset:int(0,96),speed:int(80,200),fall:int(280,380),turnTick:int(2,6),
      spacing:int(18,64),secondSpeed:int(50,180),secondY:int(280,300),
      initialSpeed:int(180,385),cadence};
    // Keep the same primary and cadence for the second-threat ablation.
    yield {...trial,pair:false};
    yield {...trial,pair:true};
  }
}

function compare(panel){
  const rows=[],examples={};
  for(const f of panel){
    let row=rows.find(r=>r.kind===f.kind && r.pair===f.pair);
    if(!row){
      row={kind:f.kind,pair:f.pair,n:0,hits:0};
      for(const k of ['shadow','padded'])row[k]={hits:0,saved:0,newHits:0};
      rows.push(row);
    }
    const candidate=replay(f,'joint');
    row.n++;
    row.hits+=Number(candidate.hit);
    for(const k of ['shadow','padded']){
      const base=replay(f,k);
      row[k].hits+=Number(base.hit);
      if(base.hit===candidate.hit)continue;
      const outcome=base.hit?'saved':'newHits';
      row[k][outcome]++;
      if(f.pair && k==='padded')examples[outcome]??={fixture:f,base,candidate};
    }
  }
  return {rows,examples};
}

function measure(){
  return {baseline:'5a49f14c0cb2c2aacbbc12840870ca047ee4e428',
    runtimeSha256:require('./evidence.json').runtimeSha256,
    failures:diagnose().map(d=>({...d,joint:replay(d.fixture,'joint')})),
    development:compare(fixtures(false)),consumed:compare(fixtures(true)),fresh:compare(fresh())};
}
if(require.main===module)console.log(JSON.stringify(measure(),null,2));
module.exports={fresh,measure};
