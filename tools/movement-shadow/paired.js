'use strict';
const {replay}=require('./moving');

function measureSplit(heldOut){
  const rows=[],examples={};
  for(const pair of [false,true])for(const kind of ['body','turn','bullet']){
    const row={pair,kind,n:0,hits:0};
    const controls=['frozen','shadow','brake'];
    for(const policy of controls)row[policy]={hits:0,saved:0,newHits:0};
    row.previousShadowRegressions=0;
    row.repaired=0;
    for(const sign of [-1,1])for(let phase=0;phase<(heldOut?4:3);phase++){
      for(let offset=heldOut?1:0;offset<=96;offset+=2){
        const fixture={name:'professional',kind,pair,heldOut,sign,phase,offset};
        const candidate=replay(fixture,'padded');
        const bases={};
        row.n++;
        row.hits+=Number(candidate.hit);
        for(const policy of controls){
          const base=bases[policy]=replay(fixture,policy);
          row[policy].hits+=Number(base.hit);
          if(base.hit===candidate.hit)continue;
          const outcome=base.hit?'saved':'newHits';
          row[policy][outcome]++;
          if(policy==='shadow'){
            const key=(pair?'pair':'single')+'-'+outcome;
            examples[key]??={fixture,base,candidate};
          }
        }
        if(bases.brake.hit&&!bases.shadow.hit){
          row.previousShadowRegressions++;
          if(!candidate.hit)row.repaired++;
        }
      }
    }
    rows.push(row);
  }
  return {rows,examples};
}

function measure(){
  return {baseline:'6682ee8c94f42748c16656398beaf5815e53559e',
    runtimeSha256:require('./evidence.json').runtimeSha256,
    development:measureSplit(false),heldOut:measureSplit(true)};
}
if(require.main===module)console.log(JSON.stringify(measure(),null,2));
module.exports={measure,measureSplit};
