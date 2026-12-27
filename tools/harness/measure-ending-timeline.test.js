const test=require('node:test'),assert=require('node:assert/strict');
const {summarize}=require('./measure-ending-timeline');
test('uses actual final loss, not earlier Rival ship loss',()=>{
 const r=summarize([{kind:'game_event',type:'ship_lost',wallMs:5},{kind:'game_event',type:'game_over',wallMs:100},
 {kind:'source_start',cue:'gameOver',wallMs:103},{kind:'source_ended',cue:'gameOver',wallMs:4310},
 {kind:'recorder_stop_call',wallMs:7100}]);
 assert.equal(r.endingStarts[0].sinceFinalLossMs,3);assert.equal(r.endingEnds[0].sinceFinalLossMs,4210);
 assert.equal(r.recorderStops[0].sinceFinalLossMs,7000);
});
test('distinguishes explicit stop from ended and recorder callback',()=>{
 const r=summarize([{kind:'game_event',type:'game_over',wallMs:0},{kind:'source_stop',cue:'gameOver',wallMs:1000},
 {kind:'source_ended',cue:'gameOver',wallMs:1010},{kind:'recorder_stop_call',wallMs:998},{kind:'recorder_stopped',wallMs:1020}]);
 assert.equal(r.endingStops[0].wallMs,1000);assert.equal(r.endingEnds[0].wallMs,1010);
 assert.equal(r.recorderStops[0].wallMs,998);assert.equal(r.recorderStopped[0].wallMs,1020);
});
test('refuses to manufacture timing without final loss',()=>assert.throws(()=>summarize([]),/Missing actual/));
