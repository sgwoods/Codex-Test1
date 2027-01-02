'use strict';
const {trial} = require('./ladder');
const {sources} = require('./ticks');
const rows = [];
const differences = [];
const limit = 43200;
for (let seed = 82001; seed <= 82005; seed++) {
  for (const persona of ['novice','advanced','expert'])
    rows.push(trial(seed,persona,false,null,limit));
  const stock = [];
  const keys = input => [input.left,input.right,input.fire].map(Number).join('');
  rows.push(trial(seed,'professional',false,(_,input)=>stock.push(keys(input)),limit));
  let first = null;
  rows.push(trial(seed,'professional',true,(_,input,tick)=>{
    if (!first && tick < stock.length && keys(input)!==stock[tick])
      first = {tick,stock:stock[tick],candidate:keys(input)};
  },limit));
  differences.push({seed,first});
}
const report = {sources,limit,rows,differences};
if (process.argv.includes('--check'))
  require('node:assert/strict').deepEqual(report, require('./holdout.json'));
else console.log(JSON.stringify(report,null,2));
