'use strict';
const {replay}=require('./moving');

function* fixtures(heldOut){
  for(const pair of [false,true])for(const kind of ['body','turn','bullet']){
    for(const sign of [-1,1])for(let phase=0;phase<(heldOut?4:3);phase++){
      for(let offset=heldOut?1:0;offset<=96;offset+=2){
        yield {name:'professional',kind,pair,heldOut,sign,phase,offset};
      }
    }
  }
}

function diagnose(){
  const failures=[];
  for(const fixture of fixtures(true)){
    const contact={};
    const padded=replay(fixture,'padded',contact);
    if(!padded.hit)continue;
    const shadow=replay(fixture,'shadow');
    if(shadow.hit)continue;
    const alone=replay({...fixture,pair:false},'padded');
    failures.push({fixture,contact,alone:alone.hit,actions:padded.actions,
      divergence:padded.actions.findIndex((axis,i)=>axis!==shadow.actions[i])+1});
  }
  return failures;
}
module.exports={diagnose,fixtures};
