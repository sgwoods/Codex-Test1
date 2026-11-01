// Injected into a copied built script's lexical scope, never runtime source.
window.__endingMeasure = (() => {
 const events=[], pcm=[], maps=[], recordings=[];
 const ending='assets/reference-audio/galaga-last-ship-destroyed-ambience.m4a';
 const stamp=(kind,extra={})=>events.push({kind,wallMs:performance.now(),audioS:sfx.a?.currentTime??null,...extra});
 const encode=bytes=>{let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);};
 const originalCreate=AudioContext.prototype.createBufferSource;
 let id=0;
 AudioContext.prototype.createBufferSource=function(...args){
  const node=originalCreate.apply(this,args),nodeId=++id;
  const start=node.start,stop=node.stop;
  node.start=function(...args){stamp('source_start',{nodeId,cue:this.__cue||'',clip:this.__clip||'',args,bufferDuration:this.buffer?.duration});return start.apply(this,args);};
  node.stop=function(...args){stamp('source_stop',{nodeId,cue:this.__cue||'',clip:this.__clip||'',args});return stop.apply(this,args);};
  node.addEventListener('ended',()=>stamp('source_ended',{nodeId,cue:node.__cue||'',clip:node.__clip||''}));
  return node;
 };
 const request=sfx.playReferenceClip;
 sfx.playReferenceClip=function(clip,opts={}){stamp('audio_request',{clip,cue:opts.cueEntry?.cue||'',offset:opts.clipStart,duration:opts.clipDuration});return request.call(this,clip,opts);};
 const load=sfx.loadReferenceBuffer;
 sfx.loadReferenceBuffer=function(clip){const cached=!!this.referenceBuffers[clip];stamp('load_request',{clip,cached});const p=load.call(this,clip);p.then(b=>stamp('load_resolved',{clip,cached,duration:b?.duration??null}));return p;};
 const log=logEvent;
 logEvent=function(type,payload){if(['ship_lost','game_over','player_two_life_turn_queued','player_two_life_turn_start','game_start'].includes(type))stamp('game_event',{type,payload});return log.apply(this,arguments);};
 const recorderStart=MediaRecorder.prototype.start,recorderStop=MediaRecorder.prototype.stop;
 MediaRecorder.prototype.start=function(...args){
  const entry={id:recordings.length,chunks:[],base64:null};recordings.push(entry);
  stamp('recorder_start',{recorderId:entry.id,mime:this.mimeType});
  this.addEventListener('dataavailable',e=>{if(e.data.size)entry.chunks.push(e.data);});
  this.addEventListener('stop',async()=>{stamp('recorder_stopped',{recorderId:entry.id});entry.base64=encode(new Uint8Array(await new Blob(entry.chunks).arrayBuffer()));});
  this.__measurementId=entry.id;
  return recorderStart.apply(this,args);
 };
 MediaRecorder.prototype.stop=function(...args){stamp('recorder_stop_call',{recorderId:this.__measurementId});return recorderStop.apply(this,args);};
 // Explicit side-effect boundaries: no scores/accounts/replays are persisted.
 recordScore=function(score,stage,initials){stamp('score_write_intercepted',{score,stage});return{entry:{id:'fixture',score,stage,initials},board:[],rank:1};};
 saveScoreboard=()=>stamp('scoreboard_write_intercepted');
 saveScoreHistory=()=>stamp('history_write_intercepted');
 submitGameOverScore=()=>stamp('remote_submit_intercepted');
 persistLocalReplay=async()=>stamp('replay_write_intercepted');
 downloadBlob=()=>stamp('download_intercepted');
 let processor,mute,renderTimer,recordPcm=false;
 const state=()=>({started:!!started,turn:S.playerTwo?.activeTurn||null,phase:gameOverState?.phase||null,recording:!!VIDEO_REC.active,theme:currentAudioOverrides().audioTheme});
 return {
  events,state,
  async setup({temperature,rival}){
   // Controlled simulation skips draw; feed real canvas frames to native recording.
   renderTimer=setInterval(()=>draw(),1000/30);
   window.__galagaHarness__.start({autoVideo:true,controlledClock:true,stage:1,ships:1,seed:91001,audioTheme:'galaga-reference-assets',playerTwo:false});
   await Promise.all(Object.values(sfx.referenceBuffers));
   await new Promise(r=>setTimeout(r,3400));
   await AC().resume();
   if(temperature==='cold')delete sfx.referenceBuffers[ending];
   else if(!await sfx.loadReferenceBuffer(ending))throw new Error('Missing warm ending');
   if(rival){
    // Explicit unauthenticated Rival lane fixture; normal lane switch/final loss code runs.
    S.playerTwo={enabled:true,activeTurn:'p1',personaKey:'expert',label:'Expert',initials:'EXP',turnModel:'galaga-per-life-alternation',
      p1:playerTwoLaneDefaults('p1',{stage:1,lives:0}),p2:playerTwoLaneDefaults('p2',{stage:1,lives:0})};
    ensurePlayerTwoLaneStates(S.playerTwo);
   }
   processor=AC().createScriptProcessor(2048,1,1);mute=AC().createGain();mute.gain.value=0;
   sfx.bus.connect(processor);processor.connect(mute);mute.connect(AC().destination);
   processor.onaudioprocess=e=>{if(recordPcm){maps.push({wallMs:performance.now(),audioS:AC().currentTime,playbackTime:e.playbackTime,startSample:pcm.length*2048});pcm.push(new Float32Array(e.inputBuffer.getChannelData(0)));}};
   recordPcm=true;stamp('fixture_ready',{temperature,rival,state:state(),sampleRate:AC().sampleRate});
   return state();
  },
  collide(){
   stamp('fixture_collision_before',{state:state()});
   Object.assign(S.p,{inv:0,spawn:0,captured:0,dual:0});
   S.eb.push({x:S.p.x,y:S.p.y,vx:0,vy:0,kind:'measurement-fixture'});
   updateEnemyBullets(S,0,S.p);
   stamp('fixture_collision_after',{state:state()});return state();
  },
  restart(){stamp('fixture_restart');window.__galagaHarness__.start({autoVideo:true,controlledClock:true,stage:1,ships:1,seed:91001,audioTheme:'galaga-reference-assets',playerTwo:false});return state();},
  async finish(){
   stamp('measurement_end',{state:state()});recordPcm=false;
   processor.disconnect();sfx.bus.disconnect(processor);mute.disconnect();
   if(VIDEO_REC.active){stamp('fixture_cleanup_recorder_stop');stopRunRecording();}
   const deadline=performance.now()+3000;
   while(recordings.some(r=>r.base64===null)&&performance.now()<deadline)await new Promise(r=>setTimeout(r,25));
   if(recordings.some(r=>r.base64===null))throw new Error('Recorder export timeout');
   clearInterval(renderTimer);
   const merged=new Float32Array(pcm.length*2048);pcm.forEach((v,i)=>merged.set(v,i*2048));
   return {events,maps,sampleRate:AC().sampleRate,pcmBase64:encode(new Uint8Array(merged.buffer)),recordings:recordings.map(({id,base64})=>({id,base64})),state:state()};
  }
 };
})();
