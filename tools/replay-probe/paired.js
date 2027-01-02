'use strict';
const {run}=require('./pro-watch');
const {sources}=require('./ticks');
const rows=[];
for(let seed=86001;seed<=86010;seed++){
  rows.push({
    seed,expert:run(seed,'expert'),
    lane:run(seed,'candidate'),pursuit:run(seed,'candidate',false,true)
  });
}
if(process.argv.includes('--check')) require('node:assert/strict').deepEqual({sources,rows},require('./paired.json'));
else console.log(JSON.stringify({sources,rows},null,2));
