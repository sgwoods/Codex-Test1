'use strict';
const {replay}=require('./moving');
const {fresh:consumed}=require('./joint');

const seeds=[0x2679676e,0x9e3779b9,0x243f6a88];
function* independent(seed){
  // Independent xorshift32 streams; allocate 250 ms between 12 ticks.
  function draw(a,b){
    seed^=seed<<13;
    seed^=seed>>>17;
    seed^=seed<<5;
    return a+Math.floor((seed>>>0)/4294967296*(b-a+1));
  }
  for(const kind of ['body','turn','bullet'])for(let i=0;i<150;i++){
    const cadence=Array(12).fill(1);
    for(let left=18;left;){
      const j=draw(0,11);
      if(cadence[j]<4){cadence[j]++;left--;}
    }
    const trial={name:'professional',kind,phase:0,sign:draw(0,1)?1:-1,
      cadence,offset:draw(0,96),initialSpeed:draw(180,385),speed:draw(80,200),
      fall:draw(280,380),turnTick:draw(2,6),spacing:draw(18,64),
      secondSpeed:draw(50,180),secondY:draw(280,300)};
    yield {...trial,pair:false};
    yield {...trial,pair:true};
  }
}

function compare(panel,diagnose=false){
  const examples={},failures=[];
  const rows=[false,true].map(pair=>({pair,n:0,hits:0,
    joint:{hits:0,saved:0,newHits:0},padded:{hits:0,saved:0,newHits:0},
    previous:0,repaired:0}));
  for(const fixture of panel){
    const row=rows[Number(fixture.pair)];
    const contact={};
    const joint=replay(fixture,'joint',contact);
    const padded=replay(fixture,'padded');
    const guard=replay(fixture,'guard');
    row.n++;
    row.hits+=Number(guard.hit);
    for(const [key,base] of Object.entries({joint,padded})){
      row[key].hits+=Number(base.hit);
      if(base.hit===guard.hit)continue;
      const outcome=guard.hit?'newHits':'saved';
      row[key][outcome]++;
      if(key==='joint' && fixture.pair)examples[outcome]??={fixture,base,guard};
    }
    if(joint.hit && !padded.hit){
      row.previous++;
      row.repaired+=Number(!guard.hit);
      if(diagnose)failures.push({fixture,contact,joint:joint.actions,padded:padded.actions,guard});
    }
  }
  return {rows,examples,failures};
}

function measure(){
  return {baseline:'2679676eb6dbbc2d5d49c7d5924bbfe20458a9e6',
    runtimeSha256:require('./evidence.json').runtimeSha256,
    consumed:compare(consumed(),true),
    independent:seeds.map(seed=>({seed,...compare(independent(seed))}))};
}
if(require.main===module)console.log(JSON.stringify(measure(),null,2));
module.exports={measure,independent,seeds};
