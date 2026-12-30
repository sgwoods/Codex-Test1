// Shared session logging, replay persistence, and recording helpers.

// Keep aggregate counters independent of recordings and restorable game state.
let metricRun=null;
function discardMetricRun(){metricRun=null;}
let metricHarnessStart=false;
function metricStage(value){
 return Math.min(999,Math.max(0,Math.trunc(Number(value)||0)));
}
function finishMetricRun(event='game_abandoned'){
 const run=metricRun;
 metricRun=null;
 if(!run||typeof platformMetric!=='function')return;
 const seconds=Math.min(86400,Math.max(0,Math.floor((performance.now()-run.start)/1000)));
 platformMetric(event,run.game,run.mode,run.stage,seconds);
}
function reachMetricStage(value){
 const run=metricRun;
 if(!run)return;
 run.stage=metricStage(value);
 if(run.seen.has(run.stage))return;
 run.seen.add(run.stage);
 if(typeof platformMetric==='function')platformMetric('stage_reached',run.game,run.mode,run.stage);
}
function beginMetricRun(game,state,cfg={},review=false){
 finishMetricRun();
 if(typeof platformMetric!=='function'||state.attract||!metricsEnabled())return;
 const customStart=typeof DEFAULT_TEST_CFG!=='undefined'&&
  ['stage','ships','startKind','extendFirst','extendRecurring'].some(k=>cfg[k]!=null&&cfg[k]!==DEFAULT_TEST_CFG[k]);
 const test=metricHarnessStart||review||customStart||window.__platinumHarnessPersona||window.__auroraHarnessPersona;
 const mode=test?'test':state.watchMode?'watch':state.playerTwo?.enabled?'rival':'human';
 const stage=metricStage(state.stage);
 metricRun={game,mode,stage,start:performance.now(),seen:new Set()};
 platformMetric('game_started',game,mode,stage);
 if(mode==='watch')platformMetric('watch_started',game,mode,stage);
 reachMetricStage(stage);
}
function reportMetricError(){
 if(typeof platformMetric!=='function')return;
 const demo=typeof S!=='undefined'&&S.attract;
 platformMetric('runtime_error',metricRun?.game||'platform',metricRun?.mode||(demo?'demo':'human'),metricRun?.stage||0);
}
if(typeof window!=='undefined'){
 // Start keepalive before teardown. Never replay an ambiguous POST on the next load.
 window.navigation?.addEventListener?.('navigate',e=>{
  const run=metricRun;
  if(!run||e.navigationType!=='reload')return;
  setTimeout(()=>{
   if(metricRun===run&&!e.defaultPrevented&&!e.signal.aborted)finishMetricRun();
  },0);
 });
 window.addEventListener?.('pagehide',e=>{if(!e.persisted)finishMetricRun()});
 window.addEventListener?.('error',reportMetricError);
 window.addEventListener?.('unhandledrejection',reportMetricError);
}

function runAfterRecordingStops(fn){
 if(typeof fn!=='function')return;
 if(!VIDEO_REC.rec&&!VIDEO_REC.active){fn();return;}
 VIDEO_REC.afterStop.push(fn);
}
function flushAfterRecordingStops(){
 const queued=VIDEO_REC.afterStop.splice(0,VIDEO_REC.afterStop.length);
 for(const fn of queued)try{fn();}catch{}
}
function resetSession(reason='boot'){
 sessionN++;
 REC={id:`ngt-${Date.now()}-${sessionN}`,build:BUILD,reason,createdAt:new Date().toISOString(),url:location.href,viewport:{w:innerWidth,h:innerHeight,dpr:window.devicePixelRatio||1},userAgent:navigator.userAgent,events:[],snapshots:[]};
 REC.t0=performance.now();
 recShotT=0;
 if(typeof sfx!=='undefined'&&sfx){
  if(typeof sfx.stopReferenceClips==='function')sfx.stopReferenceClips();
  if(sfx.referenceCooldowns)sfx.referenceCooldowns=Object.create(null);
 }
 if(RNG_SEED)REC.seed=RNG_SEED;
}
function logEvent(type,data={}){
 if(!REC)resetSession();
 REC.events.push(Object.assign({t:recTime(),type},data));
}
let carryDebugLastState='';
let rescueDebugLastState='';
function setCarryDebug(enabled,label='manual'){
 window.__platinumCarryDebug=enabled?1:0;
 window.__auroraCarryDebug=window.__platinumCarryDebug;
 carryDebugLastState='';
 rescueDebugLastState='';
 logEvent('carry_debug_toggle',{enabled:!!enabled,label});
}
function carryRelationState(){
 const p=S.p;
 if(p.captured&&p.capBoss&&p.capBoss.hp>0){
  return {
   mode:'captured',
   bossId:p.capBoss.id,
   bossX:+p.capBoss.x.toFixed(2),
   bossY:+p.capBoss.y.toFixed(2),
   fighterX:+p.x.toFixed(2),
   fighterY:+p.y.toFixed(2),
   relation:p.y>p.capBoss.y?'below':'above',
   dive:p.capBoss.dive||0
  };
 }
 const carryingBoss=S.e.find(e=>e.hp>0&&e.carry);
 if(carryingBoss){
  const target=typeof carriedFighterTarget==='function'?carriedFighterTarget(carryingBoss):null;
  return {
   mode:'carried',
   bossId:carryingBoss.id,
   bossX:+carryingBoss.x.toFixed(2),
   bossY:+carryingBoss.y.toFixed(2),
   fighterX:target?+target.x.toFixed(2):null,
   fighterY:target?+target.y.toFixed(2):null,
   relation:target&&target.y<carryingBoss.y?'above':'below',
   dive:carryingBoss.dive||0
  };
 }
 return null;
}
function rescuePodDebugState(){
 if(!S.cap)return null;
 return {
  mode:'rescue_pod',
  x:+S.cap.x.toFixed(2),
  y:+S.cap.y.toFixed(2),
  podMode:S.cap.mode||'fall',
  side:S.cap.side||0,
  playerX:+S.p.x.toFixed(2),
  playerY:+S.p.y.toFixed(2)
 };
}
function logCarryDebugState(reason='tick'){
 if(!(window.__platinumCarryDebug??window.__auroraCarryDebug))return;
 const state=carryRelationState();
 const key=state?`${state.mode}:${state.bossId}:${state.relation}:${state.dive}`:'none';
 if(key===carryDebugLastState&&reason==='tick')return;
 carryDebugLastState=key;
 logEvent('carry_relation_state',Object.assign({reason},state||{mode:'none'}));
 const rescueState=rescuePodDebugState();
 const rescueKey=rescueState?`${rescueState.podMode}:${rescueState.x}:${rescueState.y}`:'none';
 if(rescueKey!==rescueDebugLastState||reason!=='tick'){
  rescueDebugLastState=rescueKey;
  logEvent('rescue_pod_state',Object.assign({reason},rescueState||{mode:'none'}));
 }
}
window.setCarryDebug=setCarryDebug;
window.logCarryDebugState=logCarryDebugState;
window.getCarryRelationState=carryRelationState;
window.getRescuePodDebugState=rescuePodDebugState;
function logSnapshot(tag='tick',state){
 if(!isAuroraRuntimeState(state))state=currentAuroraRuntimeState();
 if(!REC)resetSession();
 REC.snapshots.push(Object.assign({t:recTime(state),tag},snapshot(state)));
}
function fireEnemyBullet(state,e,vx,vy,kind){
 if(!isAuroraRuntimeState(state)){kind=vy;vy=vx;vx=e;e=state;state=currentAuroraRuntimeState();}
 const S=state;
 S.eb.push({x:e.x,y:e.y+24,vx,vy,kind,sourceId:e.id,sourceType:e.t,sourceDive:e.dive});
 logEvent('enemy_bullet_fired',Object.assign({stage:S.stage,kind,x:+e.x.toFixed(2),y:+(e.y+24).toFixed(2),vx:+vx.toFixed(2),vy:+vy.toFixed(2),bulletLane:playLane(e.x),playerLane:playLane(S.p.x)},enemyRef(e)));
 sfx.enemyShot();
}
function logEnemyAttackStart(state,e,mode,extra={}){
 if(!isAuroraRuntimeState(state)){extra=mode||{};mode=e;e=state;state=currentAuroraRuntimeState();}
 const S=state;
 const targetLane=Number.isFinite(extra?.targetX)?playLane(extra.targetX):null;
 logEvent('enemy_attack_start',Object.assign({stage:S.stage,mode,x:+e.x.toFixed(2),y:+e.y.toFixed(2),originLane:playLane(e.x),targetLane,playerLane:playLane(S.p.x)},enemyRef(e),extra));
}
function exportSession(opts={}){
 if(!REC)resetSession();
 if(opts.auto&&autoExportedSessionId===REC.id)return;
 logSnapshot('export');
 const out=JSON.stringify({session:Object.assign({},REC,{duration:recTime(),eventCount:REC.events.length,snapshotCount:REC.snapshots.length})},null,2);
 const fileBase=`neo-galaga-session-${REC.id}`;
 downloadBlob(new Blob([out],{type:'application/json'}),`${fileBase}.json`);
 if(typeof getSystemStatusReport==='function'){
  const systemOut=JSON.stringify(getSystemStatusReport(40),null,2);
  downloadBlob(new Blob([systemOut],{type:'application/json'}),`${fileBase}-system-status.json`);
 }
 if(opts.auto)autoExportedSessionId=REC.id;
 if(!opts.silent)showToast('Session log and system status downloaded');
}
function downloadBlob(blob,file){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=file;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function videoRecordSupported(){return !!(c.captureStream&&window.MediaRecorder);}
function localReplaySupported(){
 return !!(window.AuroraReplayStore&&typeof window.AuroraReplayStore.supported==='function'&&window.AuroraReplayStore.supported());
}
function shouldCaptureRunVideo(){
 if(window.__platinumHarnessDisableRecording||window.__auroraHarnessDisableRecording)return false;
 return videoRecordSupported()&&(VIDEO_REC.enabled||localReplaySupported());
}
function pickVideoMime(){
 const list=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
 for(const m of list)if(!window.MediaRecorder||!MediaRecorder.isTypeSupported||MediaRecorder.isTypeSupported(m))return m;
 return '';
}
function syncRecordUi(){
 const supported=videoRecordSupported();
 recordBtn.disabled=!supported;
 recordBtn.classList.toggle('active',VIDEO_REC.enabled||VIDEO_REC.active);
 recordBtn.textContent=supported?(VIDEO_REC.active?(VIDEO_REC.enabled?'Recording Video...':'Recording Replay...'):`Auto Video: ${VIDEO_REC.enabled?'On':'Off'}`):'Auto Video: Unsupported';
}
function currentReplayMeta(){
 const pilotUserId=typeof LEADERBOARD!=='undefined'&&LEADERBOARD?.user?.id?String(LEADERBOARD.user.id):'';
 const pilotEmail=typeof LEADERBOARD!=='undefined'&&LEADERBOARD?.user?.email?String(LEADERBOARD.user.email):'';
 const pilotInitials=typeof preferredInitialsFromUser==='function'?preferredInitialsFromUser():'';
 const gameKey=typeof currentGamePackKey==='function'?currentGamePackKey():'aurora-galactica';
 const pack=typeof currentGamePack==='function'?currentGamePack():null;
 return {
  id:VIDEO_REC.sessionId||REC?.id||`replay-${Date.now()}`,
  source:'game_native',
  build:BUILD,
  gameKey,
  gameTitle:pack?.metadata?.title||scoreGameTitleForKey(gameKey),
  gameVersionLine:pack?.metadata?.versionLine||pack?.metadata?.version||'',
  createdAt:REC?.createdAt||new Date().toISOString(),
  duration:recTime(),
  score:S.score|0,
  stage:S.stage|0,
  challenge:!!S.challenge,
  attract:!!S.attract,
  displayStage:gameKey==='aurora-galactica'?displayStageNumber(S.stage,!!S.challenge):(S.stage|0),
  completedAt:typeof gameOverState!=='undefined'&&gameOverState?.score===(S.score|0)&&gameOverState?.stage===(S.stage|0)?new Date().toISOString():'',
  scoreEntryId:typeof gameOverState!=='undefined'&&gameOverState?.score===(S.score|0)&&gameOverState?.stage===(S.stage|0)?String(gameOverState.entryId||''):'',
  reason:REC?.reason||'unknown',
  persona:S.harnessPersona||null,
  watchMode:!!S.watchMode,
  watchPersona:S.watchPersona||'',
  playerTwo:typeof playerTwoSnapshot==='function'?playerTwoSnapshot():null,
  pilotUserId,
  pilotEmail,
  pilotInitials,
  stats:{shots:S.stats?.shots|0,hits:S.stats?.hits|0}
 };
}
async function persistLocalReplay(blob,meta){
 if(!blob||!meta||!localReplaySupported())return;
 const replayReason=String(meta.reason||'').trim();
 const playableStartReason=replayReason==='game_start'||replayReason==='guardians_dev_preview_start';
 if(meta.attract||!playableStartReason||meta.duration<3)return;
 try{
  await window.AuroraReplayStore.saveReplay(Object.assign({},meta,{
   blob,
   mime:blob.type||VIDEO_REC.mime||'video/webm'
  }));
  if(typeof window.refreshMovieCatalog==='function')window.refreshMovieCatalog({silent:1});
 }catch(err){
  console.warn('local replay save failed',err);
 }
}
function freezeRunRecordingMeta(){
 if(!VIDEO_REC.active||!VIDEO_REC.rec)return;
 if(!VIDEO_REC.rec.replayStopMeta)VIDEO_REC.rec.replayStopMeta=currentReplayMeta();
}
function cancelRunRecordingAudioTail(){
 const tail=VIDEO_REC.audioTail;
 if(!tail)return;
 VIDEO_REC.audioTail=null;
 clearTimeout(tail.timer);
 for(const [source,entry] of tail.sources)source.removeEventListener('ended',entry.ended);
 tail.sources.clear();
}
function scheduleRunRecordingAudioTail(tail){
 if(VIDEO_REC.audioTail!==tail)return;
 clearTimeout(tail.timer);
 const revision=tail.revision=(tail.revision||0)+1;
 let deadline=tail.baseDeadline;
 for(const entry of tail.sources.values())deadline=Math.max(deadline,entry.deadline);
 deadline=Math.min(tail.maxDeadline,Math.max(deadline,tail.drainDeadline));
 tail.timer=setTimeout(()=>{
  if(VIDEO_REC.audioTail!==tail||tail.revision!==revision||VIDEO_REC.rec!==tail.rec||!VIDEO_REC.active)return;
  if(String(VIDEO_REC.sessionId||'')!==tail.sessionId)return;
  stopRunRecording();
 },Math.max(0,deadline-performance.now()));
}
function retainRunRecordingForReferenceSource(source,owner,duration,delay=0){
 const tail=VIDEO_REC.audioTail;
 if(!tail||!VIDEO_REC.active||VIDEO_REC.rec!==owner||tail.rec!==owner)return;
 if(source.__cue!=='highScoreFirst'&&source.__cue!=='highScoreOther')return;
 if(source.loop||!Number.isFinite(duration)||duration<=0||delay!==0)return;
 if(tail.sources.has(source))return;
 const ended=()=>{
  source.removeEventListener('ended',ended);
  if(VIDEO_REC.audioTail!==tail)return;
  tail.sources.delete(source);
  tail.drainDeadline=performance.now()+150;
  scheduleRunRecordingAudioTail(tail);
 };
 // The watchdog bounds missing ended callbacks; the absolute cap bounds all cues.
 tail.sources.set(source,{ended,deadline:performance.now()+duration*1000+500});
 source.addEventListener('ended',ended,{once:true});
 scheduleRunRecordingAudioTail(tail);
}
function stopRunRecording(){
 cancelRunRecordingAudioTail();
 if(!VIDEO_REC.active||!VIDEO_REC.rec){flushAfterRecordingStops();return;}
 freezeRunRecordingMeta();
 VIDEO_REC.active=0;
 VIDEO_REC.stopMeta=VIDEO_REC.rec.replayStopMeta;
 if(sfx.recOsc){try{sfx.recOsc.stop();}catch{}try{sfx.recOsc.disconnect();}catch{}sfx.recOsc=null}
 if(sfx.recGain){try{sfx.recGain.disconnect();}catch{}sfx.recGain=null}
 const rec=VIDEO_REC.rec;
 VIDEO_REC.rec=null;
 try{if(rec.state==='recording'&&typeof rec.requestData==='function')rec.requestData();}catch{}
 try{rec.stop();}catch{}
 syncRecordUi();
}
function stopRunRecordingAfterAudioTail(delayMs=2200,sessionId=''){
 if(!VIDEO_REC.active||!VIDEO_REC.rec){flushAfterRecordingStops();return;}
 const targetSession=String(sessionId||VIDEO_REC.sessionId||'');
 if(targetSession!==String(VIDEO_REC.sessionId||''))return;
 freezeRunRecordingMeta();
 const delay=Math.max(0,Number.isFinite(+delayMs)?+delayMs:2200);
 const now=performance.now();
 if(VIDEO_REC.audioTail?.rec===VIDEO_REC.rec){
  const tail=VIDEO_REC.audioTail;
  tail.baseDeadline=Math.min(tail.baseDeadline,now+delay);
  scheduleRunRecordingAudioTail(tail);
  return;
 }
 cancelRunRecordingAudioTail();
 const tail={rec:VIDEO_REC.rec,sessionId:targetSession,baseDeadline:now+delay,
  maxDeadline:now+15000,drainDeadline:0,sources:new Map(),timer:null};
 VIDEO_REC.audioTail=tail;
 scheduleRunRecordingAudioTail(tail);
}
if(typeof window!=='undefined')window.stopRunRecordingAfterAudioTail=stopRunRecordingAfterAudioTail;
function startRunRecording(){
 if(!shouldCaptureRunVideo())return;
 if(VIDEO_REC.active)stopRunRecording();
 const mime=pickVideoMime();
 VIDEO_REC.mime=mime;
 const videoStream=c.captureStream(60),stream=new MediaStream();
 for(const t of videoStream.getVideoTracks())stream.addTrack(t);
 if(VIDEO_REC_INCLUDE_AUDIO&&sfx.tap){
  const A=AC();A.resume?.();
  sfx.recGain=A.createGain();
  sfx.recGain.gain.value=.00035;
  sfx.recOsc=A.createOscillator();
  sfx.recOsc.type='sine';
  sfx.recOsc.frequency.value=23;
  sfx.recOsc.connect(sfx.recGain);
  sfx.recGain.connect(sfx.tap);
  sfx.recOsc.start();
  for(const t of sfx.tap.stream.getAudioTracks())stream.addTrack(typeof t.clone==='function'?t.clone():t);
 }
 VIDEO_REC.stream=stream;
 const chunks=[];
 VIDEO_REC.chunks=chunks;
 VIDEO_REC.sessionId=REC?.id||`run-${Date.now()}`;
 VIDEO_REC.file=`neo-galaga-video-${VIDEO_REC.sessionId}.webm`;
 VIDEO_REC.stopMeta=null;
 const file=VIDEO_REC.file;
 const currentStream=VIDEO_REC.stream;
 const rec=mime?new MediaRecorder(currentStream,{mimeType:mime}):new MediaRecorder(currentStream);
 rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
 rec.onstop=()=>{
  const blob=new Blob(chunks,{type:mime||'video/webm'});
  const replayMeta=rec.replayStopMeta;
  if(currentStream)for(const t of currentStream.getTracks())t.stop();
  if(VIDEO_REC.stream===currentStream)VIDEO_REC.stream=null;
  if(VIDEO_REC.chunks===chunks)VIDEO_REC.chunks=[];
  if(blob.size>0){
   persistLocalReplay(blob,replayMeta);
   if(VIDEO_REC.enabled){
    downloadBlob(blob,file);
    showToast('Run video downloaded');
   }
  }
  if(VIDEO_REC.stopMeta===replayMeta)VIDEO_REC.stopMeta=null;
  flushAfterRecordingStops();
 };
 rec.start(250);
 VIDEO_REC.rec=rec;
 VIDEO_REC.active=1;
 syncRecordUi();
}
