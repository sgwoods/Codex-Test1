'use strict';
function summarize(events){
 const finalLoss=events.find(e=>e.kind==='game_event'&&e.type==='game_over');
 if(!finalLoss)throw new Error('Missing actual game_over event');
 const relative=e=>({...e,sinceFinalLossMs:e.wallMs-finalLoss.wallMs});
 return {finalLossWallMs:finalLoss.wallMs,
  requests:events.filter(e=>e.kind==='audio_request'&&e.cue==='gameOver').map(relative),
  endingStarts:events.filter(e=>e.kind==='source_start'&&e.cue==='gameOver').map(relative),
  endingEnds:events.filter(e=>e.kind==='source_ended'&&e.cue==='gameOver').map(relative),
  endingStops:events.filter(e=>e.kind==='source_stop'&&e.cue==='gameOver').map(relative),
  recorderStops:events.filter(e=>e.kind==='recorder_stop_call').map(relative),
  recorderStopped:events.filter(e=>e.kind==='recorder_stopped').map(relative)};
}
module.exports={summarize};
