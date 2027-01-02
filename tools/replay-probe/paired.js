'use strict';
const {run}=require('./pro-watch');
const {sources}=require('./ticks');
const rows=[];
const extended=process.argv.includes('--extended');
const first=extended?87001:86001;
for(let seed=first;seed<first+(extended?20:10);seed++){
  rows.push({
    seed,expert:run(seed,'expert'),
    lane:run(seed,'candidate'),pursuit:run(seed,'candidate',false,true)
  });
}
if(process.argv.includes('--check')) require('node:assert/strict').deepEqual({sources,rows},require(extended?'./extended.json':'./paired.json'));
else console.log(JSON.stringify({sources,rows},null,2));
