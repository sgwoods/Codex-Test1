'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const test=require('node:test'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../../src/js/05-player-flow.js'),'utf8');
const start=source.indexOf('function handlePlayerTwoWaitKey('),end=source.indexOf('function handlePlayerTwoGameOverKey(',start);
assert(start>=0&&end>start);
function fixture(extra={}){
 const launches=[];const c=vm.createContext({started:false,gameOverState:null,
 selectedWatchPersona:()=> 'advanced',selectedWatchScope:()=> 'game',
 armWatchMode:(...args)=>launches.push(args),...extra});
 vm.runInContext(source.slice(start,end),c);return {c,launches};
}
for(const code of ['Enter','Space'])test(`focused Watch consumes ${code} exactly once`,()=>{
 const {c,launches}=fixture();let prevented=0;
 const e={code,target:{closest:s=>s==='[data-watch-mode]'?{}:null},preventDefault(){prevented++;}};
 assert.equal(c.handlePlayerTwoWaitKey(e),true);assert.equal(prevented,1);assert.equal(launches.length,1);
 assert.equal(launches[0][0],'advanced');assert.equal(launches[0][1].source,'keyboard');
 assert.equal(c.handlePlayerTwoWaitKey({...e,repeat:true}),true);assert.equal(launches.length,1);
});
for(const extra of [{started:true},{gameOverState:{editing:true}},{gameOverState:{}}])
 test(`Watch activation leaves active/results ownership unchanged ${JSON.stringify(extra)}`,()=>{
  const {c,launches}=fixture(extra);
  assert.equal(c.handlePlayerTwoWaitKey({code:'Enter',target:{closest:()=>({})},preventDefault(){throw Error('consumed');}}),false);
  assert.equal(launches.length,0);
 });
test('unfocused Enter remains available to ordinary game launch',()=>{
 const {c,launches}=fixture();assert.equal(c.handlePlayerTwoWaitKey({code:'Enter',target:{closest:()=>null}}),false);
 assert.equal(launches.length,0);
});
