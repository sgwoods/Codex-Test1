// Harness hooks and startup loop.
window.__galagaHarness__={
 start(cfg={}){
  if(cfg.seed!==undefined)setSeed(cfg.seed);
  window.__platinumHarnessDisableRecording=cfg.autoVideo===false?1:0;
  window.__auroraHarnessDisableRecording=window.__platinumHarnessDisableRecording;
  const requestedGameKey=String(cfg.gameKey||'').trim();
  if(typeof installGamePack==='function'){
   if(requestedGameKey)installGamePack(requestedGameKey,{persist:false});
   else if(cfg.forceAurora!==false)installGamePack('aurora-galactica',{persist:false});
  }
 if(typeof cfg.autoVideo==='boolean'){
   VIDEO_REC.enabled=!!cfg.autoVideo;
   localStorage.setItem(RECORD_PREF_KEY,VIDEO_REC.enabled?'1':'0');
   syncRecordUi();
   if(!cfg.autoVideo&&VIDEO_REC.active&&typeof stopRunRecording==='function')stopRunRecording();
  }
 if(cfg.maxPlayableStage!==undefined){
  const maxPlayableStage=cl(Math.max(1,+cfg.maxPlayableStage||1),1,99)|0;
  window.__platinumHarnessRuntimeOverrides=Object.assign({},window.__platinumHarnessRuntimeOverrides||{},{
   maxPlayableStage
  });
  window.__auroraHarnessRuntimeOverrides=Object.assign({},window.__auroraHarnessRuntimeOverrides||{},{
   maxPlayableStage
  });
 }
 if(typeof cfg.debugCarry==='boolean')window.setCarryDebug(!!cfg.debugCarry,'harness-start');
 if(cfg.stage||cfg.ships||cfg.challenge!==undefined||cfg.startKind!==undefined||cfg.challengeStage!==undefined||cfg.expertPlays!==undefined||cfg.extendFirst!==undefined||cfg.extendRecurring!==undefined||cfg.audioTheme!==undefined||cfg.graphicsTheme!==undefined||cfg.spriteRenderMode!==undefined||cfg.starfieldIntensity!==undefined||cfg.starfieldSpeed!==undefined){
  const currentCfg=loadTestCfg();
  const nextStartKind=cfg.startKind!==undefined?sanitizeStartKind(cfg.startKind):(cfg.challenge?'challenge':'level');
  if(typeof testStartKind!=='undefined'&&testStartKind)testStartKind.value=nextStartKind;
  if(typeof testExpertPlays!=='undefined'&&testExpertPlays)testExpertPlays.value=cfg.expertPlays!==undefined?(typeof sanitizeExpertPlayPersona==='function'?sanitizeExpertPlayPersona(cfg.expertPlays):String(cfg.expertPlays||'human')):(currentCfg.expertPlays||'human');
  testStage.value=cl(+cfg.stage||1,1,99)|0;
  if(typeof testChallengeStage!=='undefined'&&testChallengeStage)testChallengeStage.value=cfg.challengeStage!==undefined?cl(+cfg.challengeStage||1,1,99)|0:(currentCfg.challengeStage||1);
  testShips.value=cl(+cfg.ships||3,1,9)|0;
  testExtendFirst.value=cfg.extendFirst!==undefined?cl(Math.max(0,+cfg.extendFirst||0),0,999999)|0:currentCfg.extendFirst;
  testExtendRecurring.value=cfg.extendRecurring!==undefined?cl(Math.max(0,+cfg.extendRecurring||0),0,999999)|0:currentCfg.extendRecurring;
  testChallenge.checked=nextStartKind==='challenge'||!!cfg.challenge;
  if(cfg.audioTheme!==undefined){
   window.__platinumForceAudioThemePinned=1;
   window.__auroraForceAudioThemePinned=1;
  }
  if(typeof audioTheme!=='undefined'&&audioTheme)audioTheme.value=cfg.audioTheme!==undefined?String(cfg.audioTheme||'auto'):currentAudioOverrides().audioTheme;
  if(typeof graphicsTheme!=='undefined'&&graphicsTheme)graphicsTheme.value=cfg.graphicsTheme!==undefined?String(cfg.graphicsTheme||'auto'):currentCfg.graphicsTheme;
  if(typeof spriteRenderMode!=='undefined'&&spriteRenderMode)spriteRenderMode.value=cfg.spriteRenderMode!==undefined?String(cfg.spriteRenderMode||'auto'):(currentCfg.spriteRenderMode||'auto');
  if(typeof graphicsStarfieldIntensity!=='undefined'&&graphicsStarfieldIntensity)graphicsStarfieldIntensity.value=cfg.starfieldIntensity!==undefined?String(cfg.starfieldIntensity):String(currentCfg.starfieldIntensity);
  if(typeof graphicsStarfieldSpeed!=='undefined'&&graphicsStarfieldSpeed)graphicsStarfieldSpeed.value=cfg.starfieldSpeed!==undefined?String(cfg.starfieldSpeed):String(currentCfg.starfieldSpeed);
  saveTestCfg();
 }
 window.__platinumHarnessPersona=(cfg.persona||'').toLowerCase();
 window.__auroraHarnessPersona=window.__platinumHarnessPersona;
 if(cfg.playerTwoPersona!==undefined&&typeof setPlayerTwoPersona==='function')setPlayerTwoPersona(cfg.playerTwoPersona,{silent:1,source:'harness'});
 if(cfg.playerTwo!==undefined&&typeof setPlayerTwoSelection==='function')setPlayerTwoSelection(!!cfg.playerTwo,{silent:1,source:'harness'});
 const watchPersonaValue=cfg.watchPersona!==undefined?cfg.watchPersona:(cfg.watchMode?cfg.persona:undefined);
 if(watchPersonaValue!==undefined&&typeof setWatchPersona==='function')setWatchPersona(watchPersonaValue,{silent:1,source:'harness'});
 const watchScopeValue=cfg.watchScope!==undefined?cfg.watchScope:(cfg.watchMode&&cfg.scope!==undefined?cfg.scope:undefined);
 if(watchScopeValue!==undefined&&typeof setWatchScope==='function')setWatchScope(watchScopeValue,{silent:1,source:'harness'});
 if(cfg.watchMode&&typeof armWatchMode==='function'){
  armWatchMode(cfg.persona||selectedWatchPersona?.()||'advanced',{
   source:'harness',
   scope:cfg.scope||cfg.watchScope||selectedWatchScope?.()||'game'
  });
 }
 if(typeof setHarnessClockControlled==='function')setHarnessClockControlled(!!cfg.controlledClock);
 if(typeof resetHarnessFrameClock==='function')resetHarnessFrameClock();
 window.__platinumHarnessLaunchCfg=Object.assign({},cfg);
 window.__auroraHarnessLaunchCfg=window.__platinumHarnessLaunchCfg;
 if(!started){
  const startStageMode=String(cfg.stageMode||'internal').toLowerCase()==='display'?'display':'internal';
  const previousPlatinumStageMode=window.__platinumStartStageMode;
  const previousAuroraStageMode=window.__auroraStartStageMode;
  window.__platinumStartStageMode=startStageMode;
  window.__auroraStartStageMode=startStageMode;
  if(typeof metricHarnessStart!=='undefined')metricHarnessStart=true;
  try{start(cfg)}
  finally{
   if(typeof metricHarnessStart!=='undefined')metricHarnessStart=false;
   if(previousPlatinumStageMode===undefined)delete window.__platinumStartStageMode;
   else window.__platinumStartStageMode=previousPlatinumStageMode;
   if(previousAuroraStageMode===undefined)delete window.__auroraStartStageMode;
   else window.__auroraStartStageMode=previousAuroraStageMode;
  }
 }
 if(cfg.controlledClock&&Number.isFinite(+cfg.initialSimT)){
  S.simT=+cfg.initialSimT;
 }
},
 checkAuroraRuntimeStateIsolation(){
  const digest=state=>({
   active:typeof currentAuroraRuntimeState==='function'?currentAuroraRuntimeState()===state:false,
   stage:state.stage,
   score:state.score,
   lives:state.lives,
   stageClock:+(+state.stageClock||0).toFixed(4),
   simT:+(+state.simT||0).toFixed(4),
   enemies:state.e.length,
   liveEnemies:state.e.filter(e=>e.hp>0).length,
   playerBullets:state.pb.length,
   enemyBullets:state.eb.length,
   effects:state.fx.length,
   playerX:+(+state.p.x||0).toFixed(2),
   playerY:+(+state.p.y||0).toFixed(2),
   snapshot:typeof snapshot==='function'?snapshot(state):null
  });
  const aliases=(left,right)=>({
   root:left===right,
   p:left.p===right.p,
   e:left.e===right.e,
   pb:left.pb===right.pb,
   eb:left.eb===right.eb,
   fx:left.fx===right.fx,
   st:left.st===right.st,
   ch:left.ch===right.ch,
   stats:left.stats===right.stats,
   profile:left.profile===right.profile
  });
  if(typeof installGamePack==='function')installGamePack('aurora-galactica',{persist:0});
  if(typeof setHarnessClockControlled==='function')setHarnessClockControlled(1);
  window.__platinumHarnessDisableRecording=1;
  window.__auroraHarnessDisableRecording=1;
  const adapter=typeof getGameplayAdapter==='function'?getGameplayAdapter('aurora-galactica'):null;
  const adapterShape={
   hasAdapter:!!adapter,
   hasStart:typeof adapter?.start==='function',
   hasUpdate:typeof adapter?.update==='function',
   hasSnapshot:typeof adapter?.snapshot==='function'
  };
  const a=createAuroraRuntimeState({best:111});
  const b=createAuroraRuntimeState({best:222});
  const factoryAliases=aliases(a,b);
  if(typeof setSeed==='function')setSeed(12345);
  startAuroraGameplay(a);
  a.stage=2;
  a.score=1234;
  a.stageClock=7;
  a.simT=7;
  a.pb.push({x:10,y:300,v:560,tag:'a-only'});
  a.fx.push({x:1,y:2,vx:0,vy:0,t:1,r:1,c:'#fff',tag:'a-only'});
  const aAfterStart=digest(a);
  if(typeof setSeed==='function')setSeed(67890);
  startAuroraGameplay(b);
  b.stage=5;
  b.score=4321;
  b.stageClock=42;
  b.simT=42;
  b.pb.push({x:20,y:310,v:560,tag:'b-only'});
  b.eb.push({x:30,y:40,vx:0,vy:100,tag:'b-only'});
  const bAfterStart=digest(b);
  const aAfterStartB=digest(a);
  const postStartAliases=aliases(a,b);
  stepAuroraRuntime(a,.125,{});
  const aAfterStep=digest(a);
  const bAfterStepA=digest(b);
  stepAuroraRuntime(b,.25,{});
  const bAfterStep=digest(b);
  const aAfterStepB=digest(a);
  const activeAfterPairStep={
   isA:currentAuroraRuntimeState()===a,
   isB:currentAuroraRuntimeState()===b
  };
  const adapterStartResult=adapter?.start?.();
  const adapterState=typeof auroraGameplayAdapterState==='function'?auroraGameplayAdapterState():null;
  const adapterStateBeforeUpdate=adapterState?digest(adapterState):null;
  adapter?.update?.(1/60,{});
  const adapterStateAfterUpdate=adapterState?digest(adapterState):null;
  const adapterSnapshot=adapter?.snapshot?.();
  return{
   adapterShape,
   factoryAliases,
   postStartAliases,
   aAfterStart,
   bAfterStart,
   aAfterStartB,
   aAfterStep,
   bAfterStepA,
   bAfterStep,
   aAfterStepB,
   activeAfterPairStep,
   adapter:{
    startResult:!!adapterStartResult,
    stateExists:!!adapterState,
    activeAfterStart:adapterState?currentAuroraRuntimeState()===adapterState:false,
    before:adapterStateBeforeUpdate,
    after:adapterStateAfterUpdate,
    snapshot:adapterSnapshot
   }
  };
 },
 async prepareSegmentCaptureAudio(cfg={}){
  const diagnostics={
   requested:1,
   contextStateBefore:null,
   contextStateAfter:null,
   tapAvailableBefore:!!sfx.tap,
   tapAvailableAfter:false,
   trackStates:[],
   warning:''
  };
  let cleanupId='';
  try{
   const A=AC();
   diagnostics.contextStateBefore=String(A.state||'');
   if(typeof unlockAudioFromInteraction==='function')unlockAudioFromInteraction();
   if(A&&typeof A.resume==='function')await A.resume().catch(()=>{});
   diagnostics.contextStateAfter=String(A.state||'');
   diagnostics.tapAvailableAfter=!!sfx.tap;
   const gain=A.createGain();
   const osc=A.createOscillator();
   gain.gain.value=Number.isFinite(+cfg.keepAliveGain)?Math.max(0,Math.min(.01,+cfg.keepAliveGain)):.00035;
   osc.type='sine';
   osc.frequency.value=Number.isFinite(+cfg.keepAliveHz)?Math.max(1,Math.min(80,+cfg.keepAliveHz)):23;
   osc.connect(gain);
   gain.connect(sfx.tap);
   osc.start();
   cleanupId=`segment-audio-${Date.now()}-${Math.random().toString(16).slice(2)}`;
   window.__platinumHarnessAudioCaptureCleanups=window.__platinumHarnessAudioCaptureCleanups||Object.create(null);
   window.__platinumHarnessAudioCaptureCleanups[cleanupId]=()=>{
    try{osc.stop();}catch{}
    try{osc.disconnect();}catch{}
    try{gain.disconnect();}catch{}
   };
   const tracks=Array.from(sfx.tap?.stream?.getAudioTracks?.()||[]);
   diagnostics.trackStates=tracks.map(track=>({
    kind:String(track.kind||''),
    enabled:!!track.enabled,
    muted:!!track.muted,
    readyState:String(track.readyState||'')
   }));
   if(!tracks.length)diagnostics.warning='Audio graph was initialized, but the MediaStreamDestination exposed no audio tracks.';
   return {ok:!!tracks.length,cleanupId,trackCount:tracks.length,tracks,diagnostics};
  }catch(err){
   if(cleanupId&&window.__platinumHarnessAudioCaptureCleanups?.[cleanupId]){
    try{window.__platinumHarnessAudioCaptureCleanups[cleanupId]();}catch{}
    delete window.__platinumHarnessAudioCaptureCleanups[cleanupId];
   }
   diagnostics.warning=String(err?.message||err||'Audio capture preparation failed.');
   return {ok:false,cleanupId:'',trackCount:0,tracks:[],diagnostics};
  }
 },
 finishSegmentCaptureAudio(cleanupId=''){
  const id=String(cleanupId||'');
  const cleanups=window.__platinumHarnessAudioCaptureCleanups;
  if(id&&cleanups?.[id]){
   try{cleanups[id]();}catch{}
   delete cleanups[id];
   return true;
  }
  return false;
 },
 setControlledClock(enabled=1){
  if(typeof setHarnessClockControlled==='function')setHarnessClockControlled(!!enabled);
  return !!enabled;
 },
 advanceFor(seconds=0,opts={}){
  const total=Math.max(0,+seconds||0);
  const step=Math.max(1/240,Math.min(1/30,+opts.step||1/60));
  const stopOnGameOver=!!opts.stopOnGameOver;
  if(typeof setHarnessClockControlled==='function')setHarnessClockControlled(1);
  let elapsed=0;
  while(elapsed<total){
   if(stopOnGameOver&&!started)break;
   const dt=Math.min(step,total-elapsed);
   update(dt);
   elapsed+=dt;
  }
  draw();
  return this.state();
 },
 setCarryDebug(cfg={}){
  const enabled=typeof cfg.enabled==='boolean'?cfg.enabled:!!cfg;
  window.setCarryDebug(enabled,'harness');
  return enabled;
 },
 startAttractDemo(cfg={}){
  if(typeof cfg.debugCarry==='boolean')window.setCarryDebug(!!cfg.debugCarry,'harness-attract');
  window.startAttractDemo({record:cfg.record!==false});
  return true;
 },
 showFrontDoor(){
  started=0;
  paused=0;
  ATTRACT.active=0;
  ATTRACT.phase='';
  ATTRACT.timer=0;
  S.attract=0;
  if(typeof syncPauseUi==='function')syncPauseUi();
  return this.state();
 },
 enterAttractScores(){
  if(typeof window.enterAttractScores==='function')window.enterAttractScores();
  return{
   active:!!ATTRACT.active,
   phase:ATTRACT.phase||'',
   timer:+(+ATTRACT.timer||0).toFixed(3)
  };
 },
 exportAndReset(cfg={}){
  const label=typeof cfg==='string'?cfg:(cfg.label||'harness_export_reset');
  exportAndReturnToWaitMode(label);
  return true;
 },
 setupWaitModeCarriedBossTest(cfg={}){
  started=0;
  paused=0;
  ATTRACT.active=1;
  ATTRACT.phase='demo';
  ATTRACT.timer=Math.max(2,+cfg.timer||9);
  S.attract=1;
  S.challenge=0;
  S.cap=null;
  S.pb.length=0;
  S.eb.length=0;
  S.fx.length=0;
  S.att=0;
  S.recoverT=Math.max(S.recoverT,4);
  S.attackGapT=Math.max(S.attackGapT,4);
  const bosses=S.e.filter(e=>e.hp>0&&e.t==='boss');
  if(!bosses.length)return false;
  const boss=bosses.sort((a,b)=>Math.abs((a.tx||a.x)-PLAY_W/2)-Math.abs((b.tx||b.x)-PLAY_W/2))[0];
  for(const e of S.e){
   if(e.hp<=0)continue;
   e.form=1;
   e.dive=0;
   e.beam=0;
   e.beamT=0;
   e.low=0;
   e.esc=0;
   e.shot=0;
   e.carry=e.id===boss.id?1:0;
   e.x=e.tx;
   e.y=e.ty;
   e.vx=0;
   e.vy=0;
   e.cool=99;
  }
  Object.assign(S.p,{
   x:PLAY_W/2,
   y:PLAY_H-VIS.playerBottom,
   vx:0,
   cd:0,
   inv:0,
   dual:0,
   captured:0,
   returning:0,
   pending:0,
   spawn:0,
   capBoss:null,
   capT:0
  });
  logEvent('harness_wait_mode_carried_boss_setup',{
   boss:boss.id,
   bossX:+boss.x.toFixed(2),
   bossY:+boss.y.toFixed(2),
   stage:S.stage,
   attractPhase:ATTRACT.phase
  });
  if(window.__platinumCarryDebug??window.__auroraCarryDebug)logCarryDebugState('wait-mode-setup');
  return true;
 },
 stop(label='harness'){
  logEvent('harness_stop',{label});
  logSnapshot('harness_stop');
  if(VIDEO_REC.enabled)exportSession({auto:1,silent:1});
  stopRunRecording();
  started=0;paused=0;
  msg.textContent='';
 },
 async seedLocalReplay(cfg={}){
  if(!window.AuroraReplayStore?.supported?.()) return false;
  if(cfg.clearExisting){
   const existing = await window.AuroraReplayStore.listReplays();
   for(const replay of existing) await window.AuroraReplayStore.deleteReplay(replay.id);
  }
  const bytes = Array.isArray(cfg.blobBytes) && cfg.blobBytes.length
   ? cfg.blobBytes
   : [0x1a,0x45,0xdf,0xa3,0x93,0x42,0x82,0x88];
  const blob = new Blob([new Uint8Array(bytes)], { type: cfg.type || 'video/webm' });
 await window.AuroraReplayStore.saveReplay({
   id: cfg.id || `harness-replay-${Date.now()}`,
   createdAt: cfg.createdAt || new Date().toISOString(),
   duration: +cfg.duration || 12,
   score: +cfg.score || 4321,
   stage: +cfg.stage || 2,
   challenge: !!cfg.challenge,
   build: (window.BUILD && window.BUILD.version) || '',
   gameKey: cfg.gameKey || (typeof currentGamePackKey === 'function' ? currentGamePackKey() : 'aurora-galactica'),
   gameTitle: cfg.gameTitle || (typeof currentGamePack === 'function' ? currentGamePack()?.metadata?.title || '' : ''),
   stats: cfg.stats || { shots: 6, hits: 4 },
   source: cfg.source || 'local',
   pilotUserId: cfg.pilotUserId || '',
   pilotEmail: cfg.pilotEmail || '',
   pilotInitials: cfg.pilotInitials || '',
   blob
  });
  return true;
 },
 async checkReplayProfileMetadata(){
  await this.setupPilotRecordsPanelTest({clearExisting:true,userId:'fixture-pilot',email:'fixture@example.test',initials:'TST',score:102410,stage:13});
  S.stage=17;S.score=102410;S.challenge=false;
  gameOverState={score:102410,stage:17,entryId:'fixture-score'};
  const meta=currentReplayMeta();
  meta.id='metadata-browser-fixture';
  await window.AuroraReplayStore.saveReplay({...meta,blob:new Blob(['fixture'],{type:'video/webm'})});
  const catalog=await window.AuroraReplayStore.listReplays();
  const saved=catalog.find(r=>r.id===meta.id);
  window.__platinumReplayCatalog=[saved];
  const rows=pilotLocalReplayRows();
  const score={id:'fixture-score',localScore:1,score:102410,stage:13,at:meta.completedAt,gameKey:meta.gameKey};
  const merged=mergePilotProfileRows([score],rows);
  renderPilotRecords(merged);
  return {saved,rows,merged,rendered:document.getElementById('accountRecordsTop5').textContent};
 },
 async setupPilotRecordsPanelTest(cfg={}){
  const replayCreatedAt=cfg.createdAt || new Date(Date.now()-18*60*1000).toISOString();
  if(window.AuroraReplayStore?.supported?.()){
   const existing=await window.AuroraReplayStore.listReplays();
   for(const replay of existing){
    if(cfg.clearExisting!==false || replay.id=== (cfg.replayId || 'replay-stage7-local')){
     await window.AuroraReplayStore.deleteReplay(replay.id);
    }
   }
   await window.AuroraReplayStore.saveReplay({
    id: cfg.replayId || 'replay-stage7-local',
    createdAt: replayCreatedAt,
    duration: +cfg.duration || 113,
    score: +cfg.score || 654321,
    stage: +cfg.stage || 7,
    challenge: !!cfg.challenge,
    build: (window.BUILD && window.BUILD.version) || '',
    gameKey: cfg.gameKey || (typeof currentGamePackKey === 'function' ? currentGamePackKey() : 'aurora-galactica'),
    gameTitle: cfg.gameTitle || (typeof currentGamePack === 'function' ? currentGamePack()?.metadata?.title || '' : ''),
    stats: cfg.stats || { shots: 12, hits: 8 },
    source: 'local',
    pilotUserId: cfg.userId || 'pilot-swd',
    pilotEmail: cfg.email || 'sgwoods@gmail.com',
    pilotInitials: cfg.initials || 'SWD',
    blob: new Blob([new Uint8Array(cfg.blobBytes || [0x1a,0x45,0xdf,0xa3,0x93,0x42,0x82,0x88])], { type: cfg.type || 'video/webm' })
   });
  }
  window.__platinumReplayCatalog=[{
   id: cfg.replayId || 'replay-stage7-local',
   score: +cfg.score || 654321,
   stage: +cfg.stage || 7,
   createdAt: replayCreatedAt,
   duration: +cfg.duration || 113,
   gameKey: cfg.gameKey || (typeof currentGamePackKey === 'function' ? currentGamePackKey() : 'aurora-galactica'),
   gameTitle: cfg.gameTitle || (typeof currentGamePack === 'function' ? currentGamePack()?.metadata?.title || '' : ''),
   pilotUserId: cfg.userId || 'pilot-swd',
   pilotEmail: cfg.email || 'sgwoods@gmail.com',
   pilotInitials: cfg.initials || 'SWD'
  }];
  window.__auroraReplayCatalog=window.__platinumReplayCatalog;
  LEADERBOARD.configured=1;
  LEADERBOARD.user={
   id: cfg.userId || 'pilot-swd',
   email: cfg.email || 'sgwoods@gmail.com',
   email_confirmed_at: new Date().toISOString(),
   user_metadata: { display_initials: cfg.initials || 'SWD' }
  };
  LEADERBOARD.profile={user_id:LEADERBOARD.user.id,display_initials:cfg.initials || 'SWD'};
  LEADERBOARD.remote.mine=[
   {
    id:'remote-top-run',
    initials:cfg.initials || 'SWD',
    score:+cfg.score || 654321,
    stage:+cfg.stage || 7,
    at:'',
    verified:true,
    gameKey: cfg.gameKey || (typeof currentGamePackKey === 'function' ? currentGamePackKey() : 'aurora-galactica'),
    gameTitle: cfg.gameTitle || (typeof currentGamePack === 'function' ? currentGamePack()?.metadata?.title || '' : '')
   },
   {
    id:'remote-backup-run',
    initials:cfg.initials || 'SWD',
    score:100020,
    stage:4,
    at:'',
    verified:true,
    gameKey: cfg.gameKey || (typeof currentGamePackKey === 'function' ? currentGamePackKey() : 'aurora-galactica'),
    gameTitle: cfg.gameTitle || (typeof currentGamePack === 'function' ? currentGamePack()?.metadata?.title || '' : '')
   }
  ];
  LEADERBOARD.cacheStamp.mine=Date.now();
  LEADERBOARD.accountPanelOpen=1;
  LEADERBOARD.panelOpen=0;
  syncLeaderboardPanelVisibility();
  syncAccountPanelVisibility();
  syncAccountUi();
  return true;
 },
 openMoviePanel(){
  if(typeof window.refreshMovieCatalog === 'function')window.refreshMovieCatalog({ silent: 1 });
  if(typeof movieDockBtn !== 'undefined' && movieDockBtn)movieDockBtn.click();
  return !!(typeof window.isMoviePanelOpen === 'function' && window.isMoviePanelOpen());
 },
 startSelectedMovieReplay(){
  if(typeof movieStartBtn !== 'undefined' && movieStartBtn)movieStartBtn.click();
  return true;
 },
 closeMoviePanel(){
  if(typeof window.closeMoviePanel === 'function')window.closeMoviePanel();
  return true;
 },
 openWaitLeaderboard(view='all'){
  startAttractDemo({ record: false });
  if(typeof openLeaderboardPanel === 'function')openLeaderboardPanel(view);
  return true;
 },
 seedLocalLeaderboard(rows=[]){
  const seeded=(Array.isArray(rows)?rows:[]).map((row,idx)=>({
   id:String(row?.id||`seed-${idx+1}`),
   initials:sanitizeInitials(row?.initials||'YOU').padEnd(3,'-').slice(0,3),
   score:+row?.score|0,
   stage:+row?.stage|0,
   at:String(row?.at||new Date().toISOString()),
   build:String(row?.build||BUILD||''),
   gameKey:typeof normalizeScoreRecordGameKey==='function'
    ? normalizeScoreRecordGameKey(row?.gameKey||currentScoreStorageGameKey())
    : String(row?.gameKey||'aurora-galactica').trim()||'aurora-galactica',
   gameTitle:typeof scoreGameTitleForKey==='function'
    ? scoreGameTitleForKey(row?.gameKey||currentScoreStorageGameKey(),row?.gameTitle||'')
    : String(row?.gameTitle||'').trim()
  }));
  const grouped=new Map();
  for(const row of seeded){
   const key=row.gameKey||'aurora-galactica';
   if(!grouped.has(key))grouped.set(key,[]);
   grouped.get(key).push(row);
  }
  if(typeof saveScoreboard==='function'){
   for(const [gameKey,gameRows] of grouped.entries())saveScoreboard(gameRows,gameKey);
  }
  return seeded.length;
 },
 setLeaderboardDateFilter(value=''){
  LEADERBOARD.filterAfterDate=String(value||'').trim();
  writePref(LEADERBOARD_DATE_FILTER_KEY,LEADERBOARD.filterAfterDate);
  if(typeof renderLeaderboardPanel==='function')renderLeaderboardPanel();
  return LEADERBOARD.filterAfterDate;
 },
 restartCurrentConfig(){
  S.lives = -1;
  gameOver();
  metricHarnessStart=true;
  try{start()}finally{metricHarnessStart=false}
  return snapshot();
 },
 setBoardMessage(cfg={}){
  paused = !!cfg.paused;
  if(typeof syncPauseUi === 'function')syncPauseUi();
  if(cfg.mode === 'alert'){
   S.banner = 0;
   S.bannerTxt = '';
   S.bannerSub = '';
   S.bannerMode = '';
   S.alertTxt = String(cfg.text || '');
   S.alertT = Math.max(0.1, +cfg.duration || 1.2);
   return true;
  }
  if(cfg.mode === 'banner'){
   S.alertT = 0;
   S.alertTxt = '';
   S.bannerMode = String(cfg.bannerMode || '');
   S.bannerTxt = String(cfg.title || '');
   S.bannerSub = String(cfg.subtitle || '');
   S.banner = Math.max(0.1, +cfg.duration || 1.2);
   return true;
  }
  return false;
 },
 commentatorState(){
  return window.__platinumCommentator?.state?.()||null;
 },
 setCommentatorEnabled(enabled=true){
  return window.__platinumCommentator?.setEnabled?.(!!enabled,{log:1,source:'harness'})||null;
 },
 queueCommentator(cfg={}){
  return !!window.__platinumCommentator?.queueForHarness?.(
   cfg.key||'harness',
   cfg.title||'TACTICAL UPDATE',
   cfg.lines||['Harness callout'],
   Object.assign({force:1,minGap:0,duration:+cfg.duration||1.5},cfg.opts||{})
  );
 },
 triggerShipLoss(cfg={}){
  const reserveLives = Math.max(0, Number.isFinite(+cfg.reserveLives) ? (+cfg.reserveLives|0) : 1);
  S.lives = reserveLives;
  S.alertTxt = '';
  S.alertT = 0;
  S.eb.length = 0;
  S.recoverT = 0;
  S.attackGapT = 0;
  const p = S.p;
  p.inv = 0;
  p.spawn = 0;
  p.captured = 0;
  p.dual = cfg.dual ? 1 : 0;
  loseShip({ cause: cfg.cause || 'harness_ship_loss' });
 return {
  alertTxt: S.alertTxt || '',
  livesAfter: S.lives,
  dualAfter: !!p.dual,
  started: !!started,
  spawn: +(+p.spawn || 0).toFixed(3),
  inv: +(+p.inv || 0).toFixed(3)
  };
 },
 awardScore(cfg={}){
  const points=Math.max(0,+cfg.points||0);
  if(points>0)awardScorePoints(points);
 return{
   score:S.score,
   lives:Math.max(0,S.lives+1),
   nextExtendScore:+(S.nextExtendScore||0),
   extendAwards:+(S.extendAwards||0),
   extendFlashT:+(+S.extendFlashT||0).toFixed(3),
   extendFlashShips:+(S.extendFlashShips||0),
   bannerMode:S.bannerMode||'',
   alertTxt:S.alertTxt||'',
   bannerTxt:S.bannerTxt||'',
   bannerSub:S.bannerSub||''
  };
 },
 inputState(){
  return{
   leftCodes:typeof movementLeftCodes==='function'?[...movementLeftCodes()]:[],
   rightCodes:typeof movementRightCodes==='function'?[...movementRightCodes()]:[],
   playerX:+(+S.p.x||0).toFixed(2),
   playerVx:+(+S.p.vx||0).toFixed(2),
   inputResetHoldT:+(+S.p.inputResetHoldT||0).toFixed(3),
   spawn:+(+S.p.spawn||0).toFixed(3),
   started:!!started,
   keys:Object.keys(keys||{}).filter(code=>!!keys[code]),
   keyStateCount:Object.keys(keyState||{}).length
  };
 },
 resetInputState(reason='harness'){
  if(typeof resetActiveInputState==='function')resetActiveInputState(reason);
  return this.inputState();
 },
 setupPlayerTwoModeTest(cfg={}){
  window.__platinumHarnessPlayerTwoAuth=!!cfg.signedIn;
  window.__auroraHarnessPlayerTwoAuth=window.__platinumHarnessPlayerTwoAuth;
  const initials=sanitizeInitials(cfg.initials||'SGW').padEnd(3,'-').slice(0,3);
  LEADERBOARD.configured=1;
  LEADERBOARD.user=cfg.signedIn===false?null:{
   id:String(cfg.userId||'pilot-player-two'),
   email:String(cfg.email||'pilot@example.com'),
   email_confirmed_at:new Date().toISOString(),
   user_metadata:{display_initials:initials}
  };
  LEADERBOARD.profile=LEADERBOARD.user?{user_id:LEADERBOARD.user.id,display_initials:initials}:null;
  LEADERBOARD.accountNotice='';
  if(typeof syncAccountUi==='function')syncAccountUi();
  return this.playerTwoState();
 },
 setPlayerTwoMode(cfg={}){
  if(cfg.persona!==undefined&&typeof setPlayerTwoPersona==='function')setPlayerTwoPersona(cfg.persona,{silent:1,source:'harness'});
  if(cfg.enabled!==undefined&&typeof setPlayerTwoSelection==='function')setPlayerTwoSelection(!!cfg.enabled,{silent:!!cfg.silent,source:'harness'});
  return this.playerTwoState();
 },
 playerTwoState(){
 return{
   selection:typeof playerTwoSelectionState==='function'?playerTwoSelectionState():null,
   watchScope:typeof selectedWatchScope==='function'?selectedWatchScope():'game',
   run:typeof playerTwoSnapshot==='function'?playerTwoSnapshot():null,
   hudLeft:left?.textContent||'',
   hudRight:right?.textContent||'',
   accountNotice:LEADERBOARD.accountNotice||''
  };
 },
 startWatchMode(cfg={}){
  if(typeof setSeed==='function'&&cfg.seed!==undefined)setSeed(cfg.seed);
  if(typeof setWatchPersona==='function')setWatchPersona(cfg.persona||selectedWatchPersona?.()||'advanced',{silent:1,source:'harness'});
  if(typeof setWatchScope==='function')setWatchScope(cfg.scope||cfg.watchScope||selectedWatchScope?.()||'game',{silent:1,source:'harness'});
  if(typeof armWatchMode==='function')armWatchMode(cfg.persona||selectedWatchPersona?.()||'advanced',{source:'harness',scope:cfg.scope||cfg.watchScope||selectedWatchScope?.()||'game'});
  return this.state();
 },
 startPlayerTwoTurn(){
  if(typeof startPlayerTwoTurnFromGameOver==='function')startPlayerTwoTurnFromGameOver('harness');
  return this.state();
 },
 setupRemoteScoreSubmitTest(cfg={}){
  if(cfg.forceAurora!==false&&typeof installGamePack==='function')installGamePack('aurora-galactica',{persist:false});
  window.__platinumHarnessForceRemoteWrite=1;
  window.__auroraHarnessForceRemoteWrite=1;
  localStorage.removeItem(SCOREBOARD_KEY);
  localStorage.removeItem(SYSTEM_LOG_KEY);
  const initials=sanitizeInitials(cfg.initials||'SGW').padEnd(3,'-').slice(0,3);
  const harnessState={
   mode:cfg.mode==='failure'?'failure':'success',
   calls:[],
   errorMessage:String(cfg.errorMessage||'Harness remote submit failed')
  };
  window.__platinumScoreSubmitHarness=harnessState;
  window.__auroraScoreSubmitHarness=window.__platinumScoreSubmitHarness;
  window.__platinumRefreshLeaderboardReal=window.__platinumRefreshLeaderboardReal||window.__auroraRefreshLeaderboardReal||refreshLeaderboard;
  window.__auroraRefreshLeaderboardReal=window.__platinumRefreshLeaderboardReal;
  refreshLeaderboard=async()=>[];
  LEADERBOARD.configured=1;
  LEADERBOARD.user={
   id:String(cfg.userId||'pilot-harness'),
   email:String(cfg.email||'pilot@example.com'),
   email_confirmed_at:new Date().toISOString(),
   user_metadata:{display_initials:initials}
  };
  LEADERBOARD.profile={user_id:LEADERBOARD.user.id,display_initials:initials};
  LEADERBOARD.client={
   from(table){
    if(table!=='scores')throw new Error(`Unexpected table ${table}`);
    return{
     async insert(payload){
      harnessState.calls.push(Object.assign({},payload));
      if(harnessState.mode==='failure')return{error:{message:harnessState.errorMessage}};
      return{error:null};
     }
    };
   }
  };
  syncAccountUi();
  return true;
 },
 currentPackKey(){
  return typeof currentGamePackKey==='function'?currentGamePackKey():'';
 },
 localScoreRows(gameKey=''){
  return typeof localLeaderboardRows==='function'
   ? localLeaderboardRows(gameKey||currentScoreStorageGameKey()).map(row=>({
      id:String(row?.id||''),
      score:+row?.score|0,
      stage:+row?.stage|0,
      gameKey:String(row?.gameKey||''),
      gameTitle:String(row?.gameTitle||'')
     }))
   : [];
 },
 localScoreHistory(gameKey=''){
  return typeof loadScoreHistory==='function'
   ? loadScoreHistory(gameKey||currentScoreStorageGameKey()).map(row=>({
      id:String(row?.id||''),
      score:+row?.score|0,
      stage:+row?.stage|0,
      gameKey:String(row?.gameKey||''),
      gameTitle:String(row?.gameTitle||'')
     }))
   : [];
 },
 pilotProfileRows(){
  return typeof rowsForPilotProfile==='function'
   ? rowsForPilotProfile().map(row=>({
      id:String(row?.id||''),
      score:+row?.score|0,
      stage:+row?.stage|0,
      gameKey:String(row?.gameKey||''),
      gameTitle:String(row?.gameTitle||''),
      replayId:String(row?.replayId||'')
     }))
   : [];
 },
 replayOptionLabels(){
  return Array.from(document.querySelectorAll('#movieRunSelect option')).map(node=>node.textContent?.trim()||'');
 },
 setRemoteMineRows(rows=[]){
  LEADERBOARD.remote.mine=(Array.isArray(rows)?rows:[]).map(row=>normalizeRemoteScoreRow(Object.assign({},row)));
  LEADERBOARD.cacheStamp.mine=Date.now();
  LEADERBOARD.lastRemoteOk=LEADERBOARD.remote.mine.length?1:LEADERBOARD.lastRemoteOk;
  if(typeof syncLeaderboardUi==='function')syncLeaderboardUi();
  if(typeof syncAccountUi==='function')syncAccountUi();
  return LEADERBOARD.remote.mine.length;
 },
 setupUnsignedTopScoreTest(){
  delete window.__platinumHarnessForceRemoteWrite;
  delete window.__auroraHarnessForceRemoteWrite;
  localStorage.removeItem(SCOREBOARD_KEY);
  localStorage.removeItem(SCORE_HISTORY_KEY);
  localStorage.removeItem(SYSTEM_LOG_KEY);
  LEADERBOARD.user=null;
  LEADERBOARD.profile=null;
  LEADERBOARD.accountNotice='';
  if(typeof syncAccountUi==='function')syncAccountUi();
  return true;
 },
 showGameOverScoreboard(){
  if(gameOverState){
   gameOverState.phase='scoreboard';
   gameOverHtml=buildGameOverHtmlFromState();
   const msgEl=document.getElementById('msg');
   if(msgEl)msgEl.innerHTML=gameOverHtml;
  }
  return this.gameOverView();
 },
 triggerRemoteScoreGameOver(cfg={}){
  started=1;
  paused=0;
  ATTRACT.active=0;
  ATTRACT.phase='';
  S.attract=0;
  S.score=+cfg.score||76770;
  S.stage=+cfg.stage||12;
  S.lives=Math.max(0,(+cfg.reserveLives||0));
  S.stats={shots:+cfg.shots||10,hits:+cfg.hits||8};
  S.p.dual=0;
  S.p.captured=0;
  S.p.pending=0;
  S.p.spawn=0;
  S.p.inv=0;
  S.p.capBoss=null;
  gameOver();
  return{
   remoteSubmitted:gameOverState?.remoteSubmitted||0,
   phase:gameOverState?.phase||'',
   score:S.score,
   stage:S.stage
  };
 },
 remoteScoreSubmitState(){
  return{
   calls:((window.__platinumScoreSubmitHarness||window.__auroraScoreSubmitHarness)?.calls||[]).map(call=>Object.assign({},call)),
   remoteSubmitted:gameOverState?.remoteSubmitted||0,
   systemLog:typeof recentSystemLogEntries==='function'?recentSystemLogEntries(20):[],
   summary:fbSummary?.value||'',
   description:fbDescription?.value||'',
   accountSummary:accountSummary?.textContent||'',
   leaderboardStatus:leaderboardStatusEl?.textContent||''
  };
 },
 gameOverView(){
  return{
   html:gameOverHtml||'',
   phase:gameOverState?.phase||'',
   gameKey:String(gameOverState?.gameKey||''),
   gameTitle:String(gameOverState?.gameTitle||''),
   stage:+(gameOverState?.stage||0),
   shownStage:+(gameOverState?.shownStage||0),
   challenge:!!gameOverState?.challenge,
   watchMode:!!gameOverState?.watchMode,
   playerTwoMode:!!gameOverState?.playerTwoMode,
   playerTwo:typeof playerTwoSnapshot==='function'?playerTwoSnapshot():null,
   rank:+(gameOverState?.rank||0),
   editing:!!gameOverState?.editing,
   topScoreSigninPrompt:!!gameOverState?.topScoreSigninPrompt,
   topScoreVideoPosting:Object.assign({},gameOverState?.topScoreVideoPosting||{}),
   initials:Array.isArray(gameOverState?.initials)?gameOverState.initials.join(''):''
  };
 },
 export(){exportSession({silent:1})},
 snapshot(){return snapshot()},
 state(){
  const atmosphere=typeof resolvedAudioAtmosphere==='function'
   ? resolvedAudioAtmosphere({
    stagePresentation:S.stagePresentation,
    challenge:!!S.challenge,
    attractPhase:(typeof ATTRACT!=='undefined'&&ATTRACT.phase)||'',
    frontDoor:!started&&!S.attract
   })
  : null;
  const visualAtmosphere=typeof resolvedVisualAtmosphere==='function'
   ? resolvedVisualAtmosphere({
    stagePresentation:S.stagePresentation,
    challenge:!!S.challenge,
    attractPhase:(typeof ATTRACT!=='undefined'&&ATTRACT.phase)||'',
    frontDoor:!started&&!S.attract
   })
   : atmosphere;
  const graphics=currentGraphicsOverrides?.()||null;
  return{
   started,
   paused,
   stage:S.stage,
   pendingStage:S.pendingStage||0,
   score:S.score,
   lives:Math.max(0,S.lives+1),
   challenge:!!S.challenge,
   recording:!!VIDEO_REC.active,
   seed:RNG_SEED,
   simT:+(+S.simT||0).toFixed(3),
   stageClock:+(+S.stageClock||0).toFixed(3),
   persona:(window.__platinumHarnessPersona||window.__auroraHarnessPersona||'').toLowerCase()||null,
   harnessPersona:S.harnessPersona||null,
   watchMode:!!S.watchMode,
   watchPersona:S.watchPersona||'',
   watchScope:S.watchScope||'game',
   playerTwo:typeof playerTwoSnapshot==='function'?playerTwoSnapshot():null,
   atmosphere:atmosphere?{
    id:atmosphere.id||'',
    group:atmosphere.group||'',
    phase:atmosphere.phase||'',
    backgroundMode:atmosphere.backgroundMode||'',
    audioTheme:atmosphere.audioTheme||'',
    starfield:atmosphere.starfield?{
     id:atmosphere.starfield.id||'',
     count:+(atmosphere.starfield.count||0),
     alphaMin:+(atmosphere.starfield.alphaMin||0),
     alphaMax:+(atmosphere.starfield.alphaMax||0)
    }:null
   }:null,
   visualAtmosphere:visualAtmosphere?{
    id:visualAtmosphere.id||'',
    group:visualAtmosphere.group||'',
    phase:visualAtmosphere.phase||'',
    backgroundMode:visualAtmosphere.backgroundMode||'',
    audioTheme:visualAtmosphere.audioTheme||'',
    overrideThemeId:visualAtmosphere.overrideThemeId||'',
    starfield:visualAtmosphere.starfield?{
     id:visualAtmosphere.starfield.id||'',
     count:+(visualAtmosphere.starfield.count||0),
     alphaMin:+(visualAtmosphere.starfield.alphaMin||0),
     alphaMax:+(visualAtmosphere.starfield.alphaMax||0)
    }:null
   }:null,
   stagePresentation:S.stagePresentation?{
    id:S.stagePresentation.id||'',
    atmosphereTheme:S.stagePresentation.atmosphereTheme||'',
    backgroundMode:S.stagePresentation.backgroundMode||''
   }:null,
   audioCue:(window.__platinumAudioDebug||window.__auroraAudioDebug)?.lastCue||null,
   renderDebug:{
    backgroundMode:(window.__platinumRenderDebug||window.__auroraRenderDebug)?.backgroundMode||'',
    starfieldProfile:(window.__platinumRenderDebug||window.__auroraRenderDebug)?.starfieldProfile||'',
    starfieldCount:+((window.__platinumRenderDebug||window.__auroraRenderDebug)?.starfieldCount||0),
    starfieldIntensityScale:+((window.__platinumRenderDebug||window.__auroraRenderDebug)?.starfieldIntensityScale||0),
    starfieldSpeedScale:+((window.__platinumRenderDebug||window.__auroraRenderDebug)?.starfieldSpeedScale||0),
    spriteRenderMode:(window.__platinumRenderDebug||window.__auroraRenderDebug)?.spriteRenderMode||'auto',
    referencePixelSprites:!!((window.__platinumRenderDebug||window.__auroraRenderDebug)?.referencePixelSprites),
    playerBounds:(window.__platinumRenderDebug||window.__auroraRenderDebug)?.playerBounds||null,
    reserveShipBounds:[...((window.__platinumRenderDebug||window.__auroraRenderDebug)?.reserveShipBounds||[])]
   },
  graphics:graphics?{
    graphicsTheme:graphics.graphicsTheme||'auto',
    spriteRenderMode:graphics.spriteRenderMode||'auto',
    starfieldIntensity:+(graphics.starfieldIntensity||1),
    starfieldSpeed:+(graphics.starfieldSpeed||1)
   }:null,
   audio:typeof currentAudioOverrides==='function'?{
    audioTheme:currentAudioOverrides().audioTheme||'auto'
   }:null,
   extend:{first:+(S.extendFirst||0),recurring:+(S.extendRecurring||0),next:+(S.nextExtendScore||0),awards:+(S.extendAwards||0),flashT:+(+S.extendFlashT||0).toFixed(3),flashShips:+(S.extendFlashShips||0)}
  };
 },
 attractScoreState(){
  const title=document.querySelector('.gameOverSub')?.textContent||'';
  return{
   active:!!ATTRACT.active,
   phase:ATTRACT.phase||'',
   title,
   view:(ATTRACT.scoreViews[ATTRACT.scoreViewIndex]||'all'),
   index:+(ATTRACT.scoreViewIndex||0),
   timer:+(+ATTRACT.timer||0).toFixed(3),
   viewTimer:+(+ATTRACT.scoreViewTimer||0).toFixed(3),
   views:[...(ATTRACT.scoreViews||[])],
  html:msg?.innerHTML||''
  };
 },
 leaderboardPanelState(){
  const cells=Array.from(document.querySelectorAll('#leaderboardPanelTable .scoreCell')).map(node=>node.textContent||'');
  const metadata=Array.from(document.querySelectorAll('#leaderboardPanelTable .scoreCell.meta')).map(node=>({
   text:node.textContent||'',
   build:node.dataset?.build||'',
   date:node.dataset?.date||'',
   title:node.getAttribute('title')||''
  }));
  const activeView=document.querySelector('#leaderboardViewButtons button.active')?.dataset?.view||'';
  const latestBanner=document.getElementById('leaderboardLatestLocalBanner')?.textContent||'';
  return{
   open:!!LEADERBOARD.panelOpen,
   status:leaderboardStatusEl?.textContent||'',
   filterAfter:leaderboardFilterAfterInput?.value||'',
   title:leaderboardPanelTitle?.textContent||'',
   sub:leaderboardPanelSub?.textContent||'',
   empty:document.getElementById('leaderboardPanelEmpty')?.textContent||'',
   cells,
   metadata,
   activeView,
   latestBanner,
   scrollTop:document.getElementById('leaderboardPanel')?.scrollTop||0
  };
 },
 audioHistory(limit=12){
  const history=(window.__platinumAudioDebug||window.__auroraAudioDebug)?.history||[];
  return history.slice(Math.max(0,history.length-Math.max(1,+limit||12)));
 },
 sessionEvents(limit=256){
  const events=(typeof REC!=='undefined'&&Array.isArray(REC?.events))?REC.events:[];
  return events.slice(Math.max(0,events.length-Math.max(1,+limit||256)));
 },
 audioRuntimeInfo(){
  const buildInfo=typeof BUILD_INFO!=='undefined'?BUILD_INFO:null;
  const audioOverrides=typeof currentAudioOverrides==='function'?currentAudioOverrides():null;
  return {
   hostname:String(location?.hostname||'').toLowerCase(),
   branch:String(buildInfo?.branch||''),
   commit:String(buildInfo?.commit||buildInfo?.gitSha||''),
   releaseChannel:String(buildInfo?.releaseChannel||''),
   boundaryEnabled:!!buildInfo?.publicArtifactBoundaryEnabled,
   referenceAudioAvailable:typeof referenceAudioPubliclyAvailable==='function'?referenceAudioPubliclyAvailable():!buildInfo?.publicArtifactBoundaryEnabled,
   defaultAudioTheme:String(audioOverrides?.audioTheme||'auto')
  };
 },
 audioCueSpec(name,opts={}){
  if(!name||typeof sfx==='undefined'||typeof sfx.cueDef!=='function')return null;
  const cue=sfx.cueDef(String(name),opts||{});
  let spec=null;
  try{spec=JSON.parse(JSON.stringify(cue));}catch{}
  return {
   spec,
   event:(window.__platinumAudioDebug||window.__auroraAudioDebug)?.lastCue||null
  };
 },
 triggerAudioCue(name,opts={}){
  if(!name)return null;
  if(typeof sfx!=='undefined'&&typeof sfx.playCue==='function')sfx.playCue(String(name),opts||{});
  return (window.__platinumAudioDebug||window.__auroraAudioDebug)?.lastCue||null;
 },
 estimateAudioCueDuration(name,opts={}){
  if(!name||typeof sfx==='undefined'||typeof sfx.cueDef!=='function')return .9;
  const cue=sfx.cueDef(String(name),opts||{});
  if(!cue)return .9;
  if(Array.isArray(cue.layers)&&cue.layers.length){
   const ends=cue.layers.map(layer=>{
    const delay=Math.max(0,+layer.delay||0);
    if(layer.referenceClip){
     const clipped=Math.max(0,+layer.clipDuration||0);
     return delay+(clipped>0?clipped:4);
    }
    let endT=.12;
    if(Array.isArray(layer.seq)&&layer.seq.length){
     const step=Math.max(.01,+layer.step||.05);
     endT=Math.max(endT,((layer.seq.length-1)*step*.92)+step+.06);
    }
    if(Array.isArray(layer.tones))for(const tone of layer.tones){
     endT=Math.max(endT,Math.max(0,+tone.delay||0)+Math.max(.01,+tone.duration||.08)+.06);
    }
    if(Array.isArray(layer.noise))for(const burst of layer.noise){
     endT=Math.max(endT,Math.max(0,+burst.delay||0)+Math.max(.01,+burst.duration||.08)+.04);
    }
    return delay+endT;
   });
   const scheduled=Number.isFinite(+cue.scheduledDuration)&&+cue.scheduledDuration>0?+cue.scheduledDuration:Math.max(...ends);
   return Math.max(.25,Math.min(4,scheduled+.16));
  }
  if(cue.referenceClip){
   const clipped=Math.max(0,+cue.clipDuration||0);
   if(clipped>0)return Math.max(.08,Math.min(12,clipped+.04));
   return 4;
  }
  let endT=.12;
  if(Array.isArray(cue.seq)&&cue.seq.length){
   const step=Math.max(.01,+cue.step||.05);
   endT=Math.max(endT,((cue.seq.length-1)*step*.92)+step+.06);
  }
  if(Array.isArray(cue.tones))for(const tone of cue.tones){
   endT=Math.max(endT,Math.max(0,+tone.delay||0)+Math.max(.01,+tone.duration||.08)+.06);
  }
  if(Array.isArray(cue.noise))for(const burst of cue.noise){
   endT=Math.max(endT,Math.max(0,+burst.delay||0)+Math.max(.01,+burst.duration||.08)+.04);
  }
  return Math.max(.25,Math.min(4,endT+.12));
 },
 async captureAudioCue(name,opts={}){
  if(!name)return null;
  if(typeof window.MediaRecorder!=='function'||typeof sfx==='undefined'||!sfx.tap?.stream){
   return { ok:false, error:'Audio capture is not supported in this runtime.' };
  }
  const captureOpts=Object.assign({},opts||{},{allowIdle:opts.allowIdle!==false});
  try{
   if(typeof unlockAudioFromInteraction==='function')unlockAudioFromInteraction();
   AC();
   if(sfx.a&&typeof sfx.a.resume==='function'&&sfx.a.state==='suspended')await sfx.a.resume().catch(()=>{});
  }catch{}
  const mimeCandidates=['audio/webm;codecs=opus','audio/webm'];
  const mimeType=mimeCandidates.find(type=>!window.MediaRecorder.isTypeSupported||MediaRecorder.isTypeSupported(type))||'';
  const chunks=[];
  const recorder=mimeType?new MediaRecorder(sfx.tap.stream,{mimeType}):new MediaRecorder(sfx.tap.stream);
  const captureMs=Math.max(700,Math.round(1000*(captureOpts.captureSeconds||this.estimateAudioCueDuration(name,captureOpts))));
  const capturePrerollMs=Math.max(0,Math.min(500,Number.isFinite(+captureOpts.capturePrerollMs)?Math.round(+captureOpts.capturePrerollMs):80));
  const minCaptureBytes=Math.max(512,Number.isFinite(+captureOpts.minCaptureBytes)?+captureOpts.minCaptureBytes:0);
  const audioDebug=window.__platinumAudioDebug||window.__auroraAudioDebug||null;
  const cloneAudioSpec=spec=>{
   if(!spec)return null;
   try{return JSON.parse(JSON.stringify(spec));}catch{return null;}
  };
  let captureSpec=null;
  const captureDiagnostics=()=>{
   let tracks=[];
   try{
    tracks=Array.from(sfx.tap?.stream?.getAudioTracks?.()||[]).map(track=>({
     kind:String(track.kind||''),
     enabled:!!track.enabled,
     muted:!!track.muted,
     readyState:String(track.readyState||'')
    }));
   }catch{}
   return {
    audioContextState:String(sfx.a?.state||''),
    audioMuted:!!audioMuted,
    gameSoundVolume:Number.isFinite(+gameSoundVolume)?+gameSoundVolume:null,
    busGain:Number.isFinite(+sfx.bus?.gain?.value)?+sfx.bus.gain.value:null,
    tapTrackCount:tracks.length,
    tapTracks:tracks,
    referenceDebug:audioDebug?.reference||null
   };
  };
  try{
   if(typeof sfx.cueDef==='function'&&typeof sfx.loadReferenceBuffer==='function'){
    const warmCue=sfx.cueDef(String(name),captureOpts);
    captureSpec=cloneAudioSpec(warmCue);
    const clips=[];
    if(warmCue&&warmCue.referenceClip)clips.push(warmCue.referenceClip);
    if(Array.isArray(warmCue?.layers))for(const layer of warmCue.layers)if(layer?.referenceClip)clips.push(layer.referenceClip);
    for(const clip of Array.from(new Set(clips)))await sfx.loadReferenceBuffer(clip);
   }
  }catch{}
  if(audioDebug)audioDebug.lastCue=null;
  try{ if(typeof sfx.stopReferenceClips==='function')sfx.stopReferenceClips(); }catch{}
  let playedCue=null;
  const done=new Promise(resolve=>{
   recorder.ondataavailable=e=>{ if(e?.data?.size)chunks.push(e.data); };
   recorder.onerror=e=>resolve({ ok:false, error:e?.error?.message||'MediaRecorder failed.' });
   recorder.onstop=async()=>{
    try{
     const blob=new Blob(chunks,{type:recorder.mimeType||mimeType||'audio/webm'});
     const buffer=await blob.arrayBuffer();
     const bytes=new Uint8Array(buffer);
     if(bytes.length<minCaptureBytes){
      resolve({
       ok:false,
       error:`Audio capture was too small to decode (${bytes.length} bytes).`,
       byteLength:bytes.length,
       mimeType:blob.type||recorder.mimeType||mimeType||'audio/webm',
       captureMs,
       capturePrerollMs,
       requestedCue:String(name),
       audioCue:playedCue||audioDebug?.lastCue||null,
       audioSpec:captureSpec,
       captureDiagnostics:captureDiagnostics()
      });
      return;
     }
     let binary='';
     const chunkSize=0x8000;
     for(let i=0;i<bytes.length;i+=chunkSize){
      binary+=String.fromCharCode(...bytes.subarray(i,i+chunkSize));
     }
     resolve({
      ok:true,
      mimeType:blob.type||recorder.mimeType||mimeType||'audio/webm',
      captureMs,
      capturePrerollMs,
      base64:btoa(binary),
      requestedCue:String(name),
      audioCue:playedCue||audioDebug?.lastCue||null,
      audioSpec:captureSpec,
      captureDiagnostics:captureDiagnostics()
     });
    }catch(err){
     resolve({ ok:false, error:err?.message||String(err), audioSpec:captureSpec, captureDiagnostics:captureDiagnostics() });
    }
   };
  });
  try{
   recorder.start(100);
  }catch(err){
   return {
    ok:false,
    error:err?.message||String(err),
    requestedCue:String(name),
    capturePrerollMs,
    audioCue:playedCue||audioDebug?.lastCue||null,
    audioSpec:captureSpec,
    captureDiagnostics:captureDiagnostics()
   };
  }
  if(capturePrerollMs>0)await new Promise(resolve=>setTimeout(resolve,capturePrerollMs));
  if(typeof sfx.playCue==='function')sfx.playCue(String(name),captureOpts);
  playedCue=audioDebug?.lastCue||null;
  await new Promise(resolve=>setTimeout(resolve,captureMs));
  try{ if(recorder.state==='recording'&&typeof recorder.requestData==='function')recorder.requestData(); }catch{}
  await new Promise(resolve=>setTimeout(resolve,80));
  if(recorder.state!=='inactive')recorder.stop();
  return done;
 },
 async captureAudioCueSpec(spec={},opts={}){
  if(typeof sfx==='undefined'||typeof sfx.cueDef!=='function')return {ok:false,error:'Audio engine is not available.'};
  const cueName=String(opts.name||'__candidateCue').trim()||'__candidateCue';
  const originalCueDef=sfx.cueDef;
  const referenceClips=[String(spec.referenceClip||'').trim(),...(Array.isArray(spec.layers)?spec.layers.map(layer=>String(layer?.referenceClip||'').trim()):[])].filter(Boolean);
  const clearReferenceCandidateState=()=>{
   if(!referenceClips.length)return;
   for(const referenceClip of referenceClips)if(sfx.referenceCooldowns)delete sfx.referenceCooldowns[referenceClip];
   if(sfx.referenceCooldowns)delete sfx.referenceCooldowns[`__cue__:${cueName}`];
   if(typeof sfx.stopReferenceClips==='function')sfx.stopReferenceClips(source=>referenceClips.includes(String(source?.__clip||'').trim()));
  };
  sfx.cueDef=function(name,cueOpts={}){
   if(String(name)===cueName){
    const atmosphere=typeof this.resolveAtmosphere==='function'
     ? this.resolveAtmosphere(cueOpts||{})
     : {id:'candidate',audioTheme:'candidate',phase:String(cueOpts?.phase||'stage')};
    if(typeof this.recordCue==='function')this.recordCue(cueName,atmosphere,cueOpts||{},spec);
    return spec;
   }
   return originalCueDef.call(this,name,cueOpts);
  };
  try{
   clearReferenceCandidateState();
   return await this.captureAudioCue(cueName,opts);
  }finally{
   clearReferenceCandidateState();
   sfx.cueDef=originalCueDef;
  }
 },
 formationState(){
  const active=S.e.filter(e=>e.hp>0&&!e.ch);
 return {
   stage:S.stage,
   challenge:!!S.challenge,
   layout:typeof formationLayout==='function'?formationLayout(S.stage):null,
   targets:active.map(e=>({
	    id:e.id,
	    type:e.t,
	    family:e.fam||'classic',
	    pathFamily:e.pathFamily||'classic-center-arc-entry',
	    row:e.r,
    column:e.c,
    tx:+(+e.tx||0).toFixed(2),
    ty:+(+e.ty||0).toFixed(2),
    x:+(+e.x||0).toFixed(2),
    y:+(+e.y||0).toFixed(2),
    spawn:+(+e.spawn||0).toFixed(2),
    spawnPlan:+(+e.spawnPlan||0).toFixed(2),
    tm:+(+e.tm||0).toFixed(3),
    ph:+(+e.ph||0).toFixed(3),
    cool:+(+e.cool||0).toFixed(3),
    en:+(+e.en||0).toFixed(3),
    dive:+(+e.dive||0).toFixed(2),
    form:!!e.form,
    low:!!e.low,
    carry:!!e.carry,
    beam:!!e.beam,
    lead:e.lead||null,
    off:+(+e.off||0).toFixed(2),
    esc:+(+e.esc||0).toFixed(2),
    squadId:+(+e.squadId||0).toFixed(2)
   }))
  };
 },
 applyStage4Lane2SchedulingProbe(cfg={}){
  if(S.stage!==4||S.challenge)return { applied:false, reason:'not-stage4-normal' };
  const start=Number.isFinite(+cfg.start)?+cfg.start:13.1;
  const end=Number.isFinite(+cfg.end)?+cfg.end:15.1;
  if(S.stageClock<start||S.stageClock>end)return { applied:false, reason:'outside-window', stageClock:+(+S.stageClock||0).toFixed(3) };
  const mode=String(cfg.mode||'cooldown-only');
  const target=S.e.find(e=>e.hp>0&&!e.ch&&e.form&&!e.dive&&e.t==='but'&&e.c===5&&e.r===1);
  if(!target)return { applied:false, reason:'target-unavailable', stageClock:+(+S.stageClock||0).toFixed(3) };
  const beforeCool=+target.cool||0;
  const beforeGap=+S.attackGapT||0;
  const maxCool=Number.isFinite(+cfg.maxCool)?+cfg.maxCool:0;
  target.cool=Math.min(beforeCool,maxCool);
  if(mode.includes('rate')){
   target.stage4Lane2ProbeDiveRateBoost=Math.max(1,+cfg.diveRateBoost||1);
  }
  if(mode.includes('gap')){
   const maxGap=Number.isFinite(+cfg.maxGap)?+cfg.maxGap:0;
   S.attackGapT=Math.min(beforeGap,maxGap);
  }
  if(mode.includes('recover')){
   const maxRecover=Number.isFinite(+cfg.maxRecover)?+cfg.maxRecover:0;
   S.recoverT=Math.min(+S.recoverT||0,maxRecover);
  }
  if(mode.includes('priority')&&!target.stage4Lane2PriorityStarted){
   target.stage4Lane2PriorityStarted=1;
   if(typeof startDive==='function')startDive(target,S.p,{});
  }
  if(!target.stage4Lane2ProbeLogged){
   target.stage4Lane2ProbeLogged=1;
   logEvent('harness_stage4_lane2_scheduling_probe',{
    stage:S.stage,
    mode,
    start,
    end,
    stageClock:+(+S.stageClock||0).toFixed(3),
    targetId:target.id,
    diveRateBoost:+(+target.stage4Lane2ProbeDiveRateBoost||1).toFixed(3),
    targetCoolBefore:+beforeCool.toFixed(3),
    targetCoolAfter:+(+target.cool||0).toFixed(3),
    attackGapBefore:+beforeGap.toFixed(3),
    attackGapAfter:+(+S.attackGapT||0).toFixed(3)
   });
  }
  return {
   applied:true,
   mode,
   stageClock:+(+S.stageClock||0).toFixed(3),
   targetId:target.id,
   diveRateBoost:+(+target.stage4Lane2ProbeDiveRateBoost||1).toFixed(3),
   targetCool:+(+target.cool||0).toFixed(3),
   attackGap:+(+S.attackGapT||0).toFixed(3),
   recoverT:+(+S.recoverT||0).toFixed(3)
  };
 },
 challengeContactDiagnostics(id){
  const e=S.e.find(enemy=>enemy.id===id&&enemy.hp>0&&enemy.ch);
  if(!e)return null;
  const u=e.tm+(+e.phaseOffsetS||0)+(+e.lanePhaseOffsetS||0);
  const lowerQ=u>2.4?cl((u-2.4)/8.8,0,1):0;
  const bias=(+e.lowerFieldBias||0)*lowerQ*lowerQ;
  const he=enemyCollisionHitbox(e),hp=playerHitbox(),p=S.p;
  const overlap=(x,y)=>Math.abs(x-p.x)<he.w+hp.w&&Math.abs(y-p.y)<he.h+hp.h;
  return {
   id:e.id,wave:e.wave,lane:e.c,pathFamily:e.pathFamily,spawn:e.spawn,
   u,phase:u<3.15?'entry':u<9.7?'middle':'exit',
   x:e.x,y:e.y,preBiasY:e.y-bias,lowerFieldBias:+e.lowerFieldBias||0,appliedBias:bias,
   family:familyMotion(e),enemyHitbox:he,playerHitbox:hp,
   player:{x:p.x,y:p.y,spawn:p.spawn,captured:!!p.captured,returning:!!p.returning},
   bodyOverlap:overlap(e.x,e.y),sameFrameZeroBiasOverlap:overlap(e.x,e.y-bias),
   drawnPoseUnion:this.challengeSpriteBounds(id)
  };
 },
 challengeSpriteBounds(id){
  const enemy=S.e.find(e=>e.id===id);
  if(!enemy)return null;
  const bounds={left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity};
  const original=ctx.fillRect;
  ctx.fillRect=(x,y,w,h)=>{
   bounds.left=Math.min(bounds.left,x);bounds.top=Math.min(bounds.top,y);
   bounds.right=Math.max(bounds.right,x+w);bounds.bottom=Math.max(bounds.bottom,y+h);
  };
  try{
   for(const tm of [0,Math.PI/22])drawEnemy({...enemy,tm,ph:0,hitT:0,dive:0,carry:0});
  }finally{ctx.fillRect=original;}
  return Number.isFinite(bounds.left)?bounds:null;
 },
 challengeFormationState(){
  const active=S.e.filter(e=>e.hp>0&&e.ch).sort((a,b)=>(a.wave-b.wave)||(a.c-b.c));
  return {
   stage:S.stage,
   challenge:!!S.challenge,
	   layout:S.harnessChallengeLayoutSnapshot||(typeof currentGamePackChallengeLayout==='function'?currentGamePackChallengeLayout(S.stage):null),
	  enemies:active.map(e=>({
	   id:e.id,
	   type:e.t,
   family:e.fam||'classic',
   pathFamily:e.pathFamily||'classic-lane-wave',
   motionSpecId:e.motionSpecGroup?.id||'',
   motionSpecEvaluator:e.motionSpecGroup?.evaluator||'',
   arcAmp:+(+e.arcAmp||1).toFixed(3),
   dropAmp:+(+e.dropAmp||1).toFixed(3),
   speedScale:+(+e.speedScale||1).toFixed(3),
   lowerFieldBias:+(+e.lowerFieldBias||0).toFixed(2),
   laneSpreadScale:+(+e.laneSpreadScale||1).toFixed(3),
   rowSpreadScale:+(+e.rowSpreadScale||1).toFixed(3),
   laneStaggerS:+(+e.laneStaggerS||0).toFixed(3),
   phaseOffsetS:+(+e.phaseOffsetS||0).toFixed(3),
   lanePhaseOffsetS:+(+e.lanePhaseOffsetS||0).toFixed(3),
   pathPlaybackScale:+(+e.pathPlaybackScale||1).toFixed(3),
   deconflictSpread:+(+e.deconflictSpread||0).toFixed(3),
   deconflictPhase:+(+e.deconflictPhase||0).toFixed(3),
   deconflictLaneBias:+(+e.deconflictLaneBias||0).toFixed(3),
   deconflictYOffset:+(+e.deconflictYOffset||0).toFixed(3),
   routeOffsetX:+(+e.routeOffsetX||0).toFixed(3),
	   routeOffsetY:+(+e.routeOffsetY||0).toFixed(3),
	   routeCurveX:+(+e.routeCurveX||0).toFixed(3),
	   routeCurveY:+(+e.routeCurveY||0).toFixed(3),
	   routePhaseS:+(+e.routePhaseS||0).toFixed(3),
	   spacingFieldSpreadX:+(+e.spacingFieldSpreadX||0).toFixed(3),
	   spacingFieldSpreadY:+(+e.spacingFieldSpreadY||0).toFixed(3),
	   spacingFieldGateS:+(+e.spacingFieldGateS||0).toFixed(3),
	   spacingFieldPhaseS:+(+e.spacingFieldPhaseS||0).toFixed(3),
	   leadInS:+(+e.leadInS||0).toFixed(3),
   leadInArc:+(+e.leadInArc||0).toFixed(3),
   genericLeadIn:+(+e.genericLeadIn||0).toFixed(3),
   lane:e.c,
   wave:e.wave,
   row:e.row,
   slot:e.slot,
   side:e.side,
   spawn:+(+e.spawn||0).toFixed(2),
   spawnPlan:+(+e.spawnPlan||0).toFixed(2),
   referencePath:e.referencePath?{
    sourceTrackId:e.referencePath.sourceTrackId||'',
    pointCount:Array.isArray(e.referencePath.points)?e.referencePath.points.length:0,
    durationS:+(+e.referencePath.durationS||0).toFixed(2)
   }:null,
   contractGroup:e.contractGroup?{
    groupIndex:+e.contractGroup.groupIndex||((+e.wave||0)+1),
    role:e.contractGroup.role||'',
    pathFamily:e.contractGroup.pathFamily||'',
    expectedTypes:Array.isArray(e.contractGroup.expectedTypes)?e.contractGroup.expectedTypes.slice():[],
    expectedFamilies:Array.isArray(e.contractGroup.expectedFamilies)?e.contractGroup.expectedFamilies.slice():[],
    entrySide:e.contractGroup.entrySide||'',
    exitSide:e.contractGroup.exitSide||'',
    scoreWindow:e.contractGroup.scoreWindow||'',
    targetVisibleS:Array.isArray(e.contractGroup.targetVisibleS)?e.contractGroup.targetVisibleS.slice():[]
   }:null,
   referenceLeadIn:+(+e.referenceLeadIn||0).toFixed(3),
   tm:+(+e.tm||0).toFixed(3),
   flapOpen:Math.sin((+e.tm||0)*11+(+e.ph||0))>.12,
   animationPhase:+(((+e.tm||0)*11+(+e.ph||0))%(Math.PI*2)).toFixed(3),
   x:+(+e.x||0).toFixed(2),
   y:+(+e.y||0).toFixed(2)
  }))
 };
},
 uiState(){
  return {
   started: !!started,
   paused: !!paused,
   aud,
   attract: { active: !!ATTRACT.active, phase: ATTRACT.phase || '' },
   movieOpen: typeof window.isMoviePanelOpen === 'function' ? !!window.isMoviePanelOpen() : false,
   leaderboardOpen: typeof LEADERBOARD !== 'undefined' ? !!LEADERBOARD.panelOpen : false
  };
 },
 recentEvents(cfg={}){
  const count=Math.max(1,Math.min(200,+cfg.count||20));
  return REC ? REC.events.slice(-count) : [];
 },
 bannerState(){
  return {
   bannerTxt:S.bannerTxt||'',
   bannerSub:S.bannerSub||'',
   bannerMode:S.bannerMode||'',
   banner:+(+S.banner||0).toFixed(3),
   alertTxt:S.alertTxt||'',
   alertT:+(+S.alertT||0).toFixed(3)
  };
 },
 carryState(){
  const carry=typeof window.getCarryRelationState==='function' ? window.getCarryRelationState() : null;
  const rescue=typeof window.getRescuePodDebugState==='function' ? window.getRescuePodDebugState() : null;
  return { carry, rescue };
 },
 renderState(){
  return window.__platinumRenderDebug||window.__auroraRenderDebug||{carryDraws:[]};
 },
 stageBadgeLayout(stage=S.stage){
  return typeof stageBadgeLayout==='function'
   ? stageBadgeLayout(stage)
   : [];
 },
 guardiansState(){
  return typeof summarizeGalaxyGuardiansDevPreview==='function'
   ? summarizeGalaxyGuardiansDevPreview()
   : null;
 },
 forceGuardiansPlayerLoss(cause='harness_guardians_loss'){
  const state=typeof currentGalaxyGuardiansDevPreviewState==='function'
   ? currentGalaxyGuardiansDevPreviewState()
   : null;
  if(!state||typeof loseGalaxyGuardiansPlayer!=='function')return null;
  loseGalaxyGuardiansPlayer(state,cause);
  if(typeof updateActiveGamePack==='function')updateActiveGamePack(0);
  return typeof summarizeGalaxyGuardiansDevPreview==='function'
   ? summarizeGalaxyGuardiansDevPreview()
   : null;
 },
 forceGuardiansGameOver(cfg={}){
  const state=typeof currentGalaxyGuardiansDevPreviewState==='function'
   ? currentGalaxyGuardiansDevPreviewState()
   : null;
  if(!state||typeof syncGalaxyGuardiansShellState!=='function')return null;
  state.score=+cfg.score||state.score||0;
  state.stage=Math.max(1,+cfg.stage||state.stage||1);
  state.lives=Math.max(0,+cfg.lives||0);
  state.gameOver=true;
  state.completed=!!cfg.completed;
  state.gameOverReason=String(cfg.reason||(state.completed?'mission_complete':'harness_guardians_game_over'));
  state.stats={
   shots:+cfg.shots||+(state.stats?.shots||0),
   hits:+cfg.hits||+(state.stats?.hits||0)
  };
  if(cfg.activePackDrift&&typeof installGamePack==='function')installGamePack(String(cfg.activePackDrift),{persist:false});
  syncGalaxyGuardiansShellState(state);
  return this.gameOverView();
 },
 redraw(){
  if(typeof draw==='function')draw();
  return this.renderState();
 },
 spriteRuntimeState(){
  const enemies=S.e
   .filter(e=>e.hp>0)
   .map(e=>({
    id:e.id,
    t:e.t||'',
    fam:e.fam||'classic',
    hp:+(e.hp||0),
    max:+(e.max||0),
    x:+(+e.x||0).toFixed(2),
    y:+(+e.y||0).toFixed(2),
    dive:+(e.dive||0),
    carry:!!e.carry
   }));
  return{
   stage:S.stage,
   challenge:!!S.challenge,
   simT:+(+S.simT||0).toFixed(3),
   player:{
    x:+(+S.p.x||0).toFixed(2),
    y:+(+S.p.y||0).toFixed(2),
    dual:!!S.p.dual,
    captured:!!S.p.captured
   },
   enemies
  };
 },
 setupSpriteRuntimeCapture(cfg={}){
  const kind=String(cfg.kind||'player-fighter');
  const enemyKinds={
   'bee-line':{t:'bee',fam:'classic',w:32,h:26,stage:1},
   'but-line':{t:'but',fam:'classic',w:34,h:27,stage:1},
   'boss-line':{t:'boss',fam:'classic',w:38,h:30,stage:1},
   'rogue-fighter':{t:'rogue',fam:'classic',w:35,h:28,stage:4},
   'challenge-dragonfly':{t:'bee',fam:'dragonfly',w:32,h:26,stage:3,challenge:1},
   'challenge-mosquito':{t:'bee',fam:'mosquito',w:32,h:26,stage:7,challenge:1}
  };
  S.stage=Math.max(1,+cfg.stage||enemyKinds[kind]?.stage||1);
  S.challenge=!!(cfg.challenge!==undefined?cfg.challenge:enemyKinds[kind]?.challenge);
  S.simT=0;
  S.stageClock=0;
  S.pb.length=0;
  S.eb.length=0;
  S.fx.length=0;
  S.att=0;
  S.recoverT=8;
  S.attackGapT=8;
  S.harnessSpriteRuntimeCapture=1;
  if(cfg.clearBackdrop!==false)S.st.length=0;
  Object.assign(S.p,{
   x:cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18),
   y:+cfg.playerY||PLAY_H-VIS.playerBottom,
   vx:0,
   cd:0,
   inv:0,
   dual:kind==='dual-fighter'?1:0,
   captured:0,
   returning:0,
   pending:0,
   spawn:0,
   capBoss:null,
   capT:0
  });
  for(const e of S.e)e.hp=0;
  const spec=enemyKinds[kind];
  if(spec){
   const e=S.e[0];
   if(!e)return Object.assign({ok:false,kind,error:'no-enemy-slot'},this.spriteRuntimeState());
   Object.assign(e,{
    t:spec.t,
    fam:spec.fam,
    hp:spec.t==='boss'?2:1,
    max:spec.t==='boss'?2:1,
    form:1,
    dive:Number.isFinite(+cfg.enemyDive)?+cfg.enemyDive:0,
    carry:cfg.enemyCarry?1:0,
    beam:cfg.enemyBeam?1:0,
    beamT:Number.isFinite(+cfg.enemyBeamT)?+cfg.enemyBeamT:0,
    low:0,
    esc:0,
    squadId:0,
    shot:0,
    x:cl(+cfg.enemyX||PLAY_W/2,28,PLAY_W-28),
    y:+cfg.enemyY||132,
    tx:cl(+cfg.enemyX||PLAY_W/2,28,PLAY_W-28),
    ty:+cfg.enemyY||132,
    vx:Number.isFinite(+cfg.enemyVx)?+cfg.enemyVx:0,
    vy:Number.isFinite(+cfg.enemyVy)?+cfg.enemyVy:0,
    targetX:Number.isFinite(+cfg.enemyTargetX)?+cfg.enemyTargetX:cl(+cfg.enemyX||PLAY_W/2,28,PLAY_W-28),
    targetY:Number.isFinite(+cfg.enemyTargetY)?+cfg.enemyTargetY:132,
    tm:Number.isFinite(+cfg.enemyTm)?+cfg.enemyTm:0,
    ph:Number.isFinite(+cfg.enemyPh)?+cfg.enemyPh:0,
    cool:99
   });
  }
  if(typeof draw==='function')draw();
  return Object.assign({ok:true,kind},this.spriteRuntimeState());
 },
 clearSpriteRuntimeCapture(){
  S.harnessSpriteRuntimeCapture=0;
  if(typeof draw==='function')draw();
  return this.spriteRuntimeState();
 },
 playerVisualContract(cfg={}){
  return{
   playfield:{w:PLAY_W,h:PLAY_H},
   playerBottom:+(VIS.playerBottom||0),
   playerStartY:+(PLAY_H-(VIS.playerBottom||0)),
   singleMovementHalfWidth:typeof playerMovementHalfWidth==='function'?playerMovementHalfWidth({dual:false}):playerHitbox().w,
   dualMovementHalfWidth:typeof playerMovementHalfWidth==='function'?playerMovementHalfWidth({dual:true}):playerHitbox().w
  };
 },
 playerReserveVisualLayout(cfg={}){
  S.harnessSpriteRuntimeCapture=0;
  S.lives=Math.max(0,Math.min(8,Number.isFinite(+cfg.reserveShips)?+cfg.reserveShips:2));
  const margin=typeof playerMovementHalfWidth==='function'?playerMovementHalfWidth({dual:!!cfg.dual})+2:12;
  Object.assign(S.p,{
   x:cl(Number.isFinite(+cfg.playerX)?+cfg.playerX:PLAY_W/2,margin,PLAY_W-margin),
   y:Number.isFinite(+cfg.playerY)?+cfg.playerY:PLAY_H-VIS.playerBottom,
   vx:0,
   cd:0,
   inv:0,
   dual:cfg.dual?1:0,
   captured:0,
   returning:0,
   pending:0,
   spawn:0,
   capBoss:null,
   capT:0
  });
  if(typeof draw==='function')draw();
  const render=this.state().renderDebug||{};
  const player=render.playerBounds||null;
  const reserve=render.reserveShipBounds||[];
  return{
   ok:!!player,
   playfield:{w:PLAY_W,h:PLAY_H},
   player,
   reserve,
   minReserveGap:reserve.length&&player?Math.min(...reserve.map(box=>+(box.top-player.bottom).toFixed(2))):null,
   minReservePairGap:reserve.length>1?Math.min(...reserve.slice(1).map((box,i)=>+(box.left-reserve[i].right).toFixed(2))):null,
   leftClearance:player?+player.left.toFixed(2):null,
   rightClearance:player?+(PLAY_W-player.right).toFixed(2):null,
   bottomClearance:player?+(PLAY_H-player.bottom).toFixed(2):null
  };
 },
 setupImpactRuntimeCapture(cfg={}){
  const kind=String(cfg.kind||'enemy-boom');
  S.stage=Math.max(1,+cfg.stage||1);
  S.challenge=0;
  S.simT=0;
  S.stageClock=0;
  S.pb.length=0;
  S.eb.length=0;
  S.fx.length=0;
  S.st.length=0;
  S.att=0;
  S.recoverT=8;
  S.attackGapT=8;
  S.harnessSpriteRuntimeCapture=1;
  for(const e of S.e)e.hp=0;
  Object.assign(S.p,{
   x:cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18),
   y:+cfg.playerY||PLAY_H-VIS.playerBottom,
   vx:0,
   cd:0,
   inv:0,
   dual:0,
   captured:0,
   returning:0,
   pending:0,
   spawn:0,
   capBoss:null,
   capT:0
  });
  const x=cl(+cfg.x||PLAY_W/2,28,PLAY_W-28);
  const y=cl(+cfg.y||132,38,PLAY_H-40);
  if(kind==='boss-first-hit'||kind==='boss-hit'){
   if(typeof bossDamageFx==='function')bossDamageFx(x,y);
   else if(typeof ex==='function')ex(x,y,12,'#fff4a8');
  }else if(kind==='boss-boom'){
   if(typeof ex==='function'){
    ex(x,y,28,'#fff5a6');
    ex(x,y,18,'#ff8cd7');
    ex(x,y,12,'#d8f2ff');
   }
  }else if(kind==='enemy-hit'){
   if(typeof ex==='function')ex(x,y,8,'#fff7d8');
  }else if(typeof ex==='function'){
   ex(x,y,14,'#ffe563');
  }
  if(Number.isFinite(+cfg.advanceS)&&+cfg.advanceS>0&&typeof this.advanceFor==='function'){
   this.advanceFor(+cfg.advanceS,{step:1/60,stopOnGameOver:false});
  }
  if(typeof draw==='function')draw();
  return Object.assign({ok:true,kind,impact:{x:+x.toFixed(2),y:+y.toFixed(2),effectCount:S.fx.length}},this.spriteRuntimeState());
 },
 squadronState(){
  const boss=S.e.find(e=>e.hp>0&&e.squadId&&e.t==='boss');
  if(!boss)return null;
  const escorts=S.e
   .filter(e=>e.hp>0&&e.squadId===boss.squadId&&e.id!==boss.id)
   .map(e=>({
    id:e.id,
    x:+e.x.toFixed(2),
    y:+e.y.toFixed(2),
    off:+(+e.off||0).toFixed(2),
    lead:e.lead||null,
    dive:e.dive||0
   }));
  return {
   boss:{
    id:boss.id,
    x:+boss.x.toFixed(2),
    y:+boss.y.toFixed(2),
    squadId:boss.squadId,
    dive:boss.dive||0
   },
   escorts
  };
 },
 spawnPlayerBullet(cfg={}){
  const x=cl(+cfg.x||S.p.x,2,PLAY_W-2),y=+cfg.y||Math.max(20,S.p.y-40),v=+cfg.v||560;
  S.pb.push({x,y,v});
  logEvent('harness_spawn_player_bullet',{x:+x.toFixed(2),y:+y.toFixed(2),v:+v.toFixed(2)});
 },
 triggerCarriedFighterHit(){
  const boss=S.e.find(e=>e.hp>0&&e.carry);
  if(!boss)return false;
  const points=destroyCarriedFighter(boss);
  logEvent('harness_trigger_carried_fighter_hit',{boss:boss.id,points});
  return !!points;
 },
 triggerCarriedBossRescueKill(){
  const boss=S.e.find(e=>e.hp>0&&e.t==='boss'&&e.carry&&e.dive);
  if(!boss)return false;
  boss.hp=0;
  awardKill(boss,boss.dive);
  ex(boss.x,boss.y,16,'#ff8cd7');
  logEvent('harness_trigger_carried_boss_rescue_kill',{boss:boss.id});
  return true;
 },
 triggerCarriedBossKill(){
  const boss=S.e.find(e=>e.hp>0&&e.t==='boss'&&e.carry);
  if(!boss)return false;
  boss.hp=0;
  awardKill(boss,boss.dive);
  ex(boss.x,boss.y,16,'#ff8cd7');
  logEvent('harness_trigger_carried_boss_kill',{boss:boss.id,dive:boss.dive});
  return true;
 },
 clearNonCarryingEnemies(){
  const carryingBoss=S.e.find(e=>e.hp>0&&e.t==='boss'&&e.carry);
  if(!carryingBoss)return false;
  let cleared=0;
  for(const e of S.e){
   if(e.id===carryingBoss.id)continue;
   if(e.hp>0){
    e.hp=0;
    cleared++;
   }
  }
  logEvent('harness_clear_non_carrying_enemies',{boss:carryingBoss.id,cleared});
  return true;
 },
 triggerBossFirstHit(){
  const boss=S.e.find(e=>e.hp>1&&e.t==='boss');
  if(!boss)return false;
  const hpBefore=boss.hp;
  const bossTiming=typeof currentGamePackReferenceTiming==='function'?currentGamePackReferenceTiming('bossMoments'):null;
  boss.hp--;
  boss.hitT=bossTiming?.hitFlashDuration??.46;
  logEvent('enemy_damaged',Object.assign({stage:S.stage,hpBefore,hpAfter:boss.hp,playerBullets:S.pb.length,enemyBullets:S.eb.length,harness:1},enemyRef(boss)));
  holdReferenceGameplayCadence(bossTiming?.hitCadenceHold??.2);
  S.shake=Math.max(S.shake,.22);
  if(typeof bossDamageFx==='function')bossDamageFx(boss.x,boss.y);
  else ex(boss.x,boss.y,12,'#fff4a8');
  sfx.bossHit();
  logEvent('harness_trigger_boss_first_hit',{boss:boss.id,hpBefore,hpAfter:boss.hp});
  return true;
 },
 triggerBossDeath(){
  const boss=S.e.find(e=>e.hp>0&&e.t==='boss');
  if(!boss)return false;
  boss.hp=0;
  awardKill(boss,boss.dive);
  clearReferenceBossMomentCueWindow();
  S.shake=Math.max(S.shake,.6);
  ex(boss.x,boss.y,28,'#fff5a6');
  ex(boss.x,boss.y,18,'#ff8cd7');
  ex(boss.x,boss.y,12,'#d8f2ff');
  sfx.boom('boss');
  logEvent('harness_trigger_boss_death',{boss:boss.id,dive:boss.dive,stage:S.stage});
  return true;
 },
 triggerSquadronBossKill(){
  const boss=S.e.find(e=>e.hp>0&&e.t==='boss'&&e.squadId);
  if(!boss)return false;
  boss.hp=0;
  awardKill(boss,boss.dive);
  ex(boss.x,boss.y,16,'#ff8cd7');
  logEvent('harness_trigger_squadron_boss_kill',{boss:boss.id,squadId:boss.squadId,dive:boss.dive});
  return true;
 },
 setupCloseShotTest(cfg={}){
  const p=S.p;
  const enemy=S.e.find(e=>e.hp>0&&e.t!=='boss')||S.e.find(e=>e.hp>0);
  if(!enemy)return false;
  p.x=cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18);
  p.y=+cfg.playerY||PLAY_H-VIS.playerBottom;
  p.dual=0;
  p.captured=0;
  p.pending=0;
  p.spawn=0;
  p.capBoss=null;
  p.capT=0;
  p.inv=0;
  p.cd=0;
  p.returning=0;
  p.vx=0;
  S.cap=null;
  S.pb.length=0;
  S.eb.length=0;
  S.att=0;
  S.recoverT=0;
  S.attackGapT=0;
  S.stage=Math.max(1,+cfg.stage||1);
  S.stageClock=0;S.simT=0;
  for(const e of S.e)if(e.id!==enemy.id)e.hp=0;
  enemy.hp=1;
  enemy.max=1;
  enemy.form=1;
  enemy.beam=0;
  enemy.beamT=0;
  enemy.carry=0;
  enemy.low=0;
  enemy.esc=0;
  enemy.shot=0;
  enemy.dive=1;
  enemy.x=cl(+cfg.enemyX||p.x,18,PLAY_W-18);
  enemy.y=+cfg.enemyY||(p.y-18);
  enemy.vx=+cfg.enemyVx||0;
  enemy.vy=+cfg.enemyVy||20;
  logEvent('harness_close_shot_setup',{
   stage:S.stage,
   enemyId:enemy.id,
   enemyType:enemy.t,
   playerX:+p.x.toFixed(2),
   playerY:+p.y.toFixed(2),
   enemyX:+enemy.x.toFixed(2),
   enemyY:+enemy.y.toFixed(2),
   enemyVy:+enemy.vy.toFixed(2)
  });
  return true;
 },
 forcePerfectChallengeClear(){
  if(!S.challenge)return false;
  let cleared=0;
  for(const e of S.e){
   if(e.hp<=0)continue;
   e.hp=0;
   awardKill(e,e.dive);
   ex(e.x,e.y,14,e.t==='boss'?'#ff8cd7':e.t==='but'?'#ffb55f':'#ffe563');
   cleared++;
  }
  logEvent('harness_force_perfect_challenge_clear',{stage:S.stage,cleared,hits:S.ch.hits,total:S.ch.total});
  return cleared>0;
 },
 setupChallengeCollisionTest(cfg={}){
  const p=S.p;
  const candidates=S.e.filter(e=>e.hp>0&&e.ch);
  const enemy=candidates.sort((a,b)=>Math.abs(a.x-PLAY_W/2)-Math.abs(b.x-PLAY_W/2))[0];
  if(!enemy)return false;
  for(const e of S.e)if(e.id!==enemy.id)e.hp=0;
  enemy.spawn=0;
  enemy.tm=+cfg.enemyTm||11.2;
  updateChallengeEnemy(enemy,0.016);
  p.x=cl(Number.isFinite(+cfg.playerX)?+cfg.playerX:enemy.x,18,PLAY_W-18);
  p.y=Number.isFinite(+cfg.playerY)?+cfg.playerY:enemy.y;
  p.dual=0;
  p.captured=0;
  p.pending=0;
  p.spawn=0;
  p.returning=0;
  p.capBoss=null;
  p.capT=0;
  p.inv=0;
  p.cd=0;
  p.vx=0;
  S.cap=null;
  S.pb.length=0;
  S.eb.length=0;
  S.fx.length=0;
  S.att=0;
  S.recoverT=0;
  S.attackGapT=0;
  logEvent('harness_challenge_collision_setup',{
   stage:S.stage,
   playerX:+p.x.toFixed(2),
   playerY:+p.y.toFixed(2),
   enemyId:enemy.id,
   enemyX:+enemy.x.toFixed(2),
   enemyY:+enemy.y.toFixed(2),
   enemyTm:+enemy.tm.toFixed(3),
   enemySpawn:+(enemy.spawn||0).toFixed(3)
  });
  return true;
 },
 setupChallengeMotionProfileTest(cfg={}){
  if(typeof setHarnessClockControlled==='function')setHarnessClockControlled(1);
  started=1;
  paused=0;
  ATTRACT.active=0;
  ATTRACT.phase='';
  ATTRACT.timer=0;
  S.attract=0;
  S.stage=Math.max(1,+cfg.stage||3);
  S.pendingStage=0;
  S.forceChallenge=1;
  S.nextStageT=0;
  S.postChallengeT=0;
  S.challengeTransitionStallLogged=0;
  S.lastChallengeClearT=null;
  S.banner=0;
  S.bannerTxt='';
  S.bannerSub='';
  S.bannerMode='';
  S.alertT=0;
  S.alertTxt='';
  S.shake=0;
  const p=S.p;
  p.x=PLAY_W/2;
  p.y=PLAY_H-VIS.playerBottom;
  p.vx=0;
  p.cd=0;
  p.inv=0;
  p.spawn=0;
  p.dual=0;
  p.captured=0;
  p.pending=0;
  p.returning=0;
  p.capBoss=null;
	  p.capT=0;
	  S.harnessChallengeLayoutSnapshot=null;
	  S.harnessChallengeLayoutOverride=cfg.layoutOverride&&typeof cfg.layoutOverride==='object'
	   ? {stage:S.stage,layout:cfg.layoutOverride}
	   : null;
	  spawnStage();
	  S.harnessChallengeLayoutSnapshot=typeof currentGamePackChallengeLayout==='function'
	   ? currentGamePackChallengeLayout(S.stage)
	   : null;
	  S.harnessChallengeLayoutOverride=null;
	  const challengeSpawnBase=Math.min(...S.e.filter(e=>e?.ch&&e.hp>0).map(e=>+e.spawnPlan||0));
	  for(const e of S.e){
	   if(!e?.ch||e.hp<=0)continue;
	   e.tm=0;
	   e.spawn=Math.max(0,(+e.spawnPlan||0)-challengeSpawnBase);
	  }
  logEvent('harness_challenge_motion_profile_setup',{
   stage:S.stage,
   enemies:S.e.filter(e=>e.hp>0&&e.ch).length
  });
  return this.challengeFormationState();
 },
 setupTransitionOvershootTest(cfg={}){
  started=1;
  paused=0;
  ATTRACT.active=0;
  ATTRACT.phase='';
  ATTRACT.timer=0;
  S.attract=0;
  S.stage=Math.max(1,+cfg.stage||3);
  S.pendingStage=0;
  S.forceChallenge=0;
  S.nextStageT=0;
  S.postChallengeT=0;
  S.challenge=0;
  S.challengeTransitionStallLogged=0;
  S.lastChallengeClearT=null;
  S.banner=0;
  S.bannerTxt='';
  S.bannerSub='';
  S.bannerMode='';
  S.alertT=0;
  S.alertTxt='';
  S.shake=0;
  S.pb.length=0;
  S.eb.length=0;
  S.fx.length=0;
  S.e.length=0;
  const p=S.p;
  p.x=PLAY_W/2;
  p.y=PLAY_H-VIS.playerBottom;
  p.vx=0;
  p.cd=0;
  p.inv=0;
  p.spawn=0;
  p.dual=0;
  p.captured=0;
  p.pending=0;
  p.returning=0;
  p.capBoss=null;
  p.capT=0;
  queueStageTransition('normal');
  const overshoot=Math.max(0.05,+cfg.overshoot||0.05);
  const dt=S.nextStageT+overshoot;
  const before={stage:S.stage,nextStageT:+S.nextStageT.toFixed(3),challenge:!!S.challenge};
  update(dt);
  const alive=S.e.filter(e=>e.hp>0);
  return {
   before,
   dt:+dt.toFixed(3),
   after:{
    stage:S.stage,
    challenge:!!S.challenge,
    nextStageT:+S.nextStageT.toFixed(3),
    enemies:alive.length,
    challengeEnemies:alive.filter(e=>!!e.ch).length,
    bannerMode:S.bannerMode,
    bannerTxt:S.bannerTxt
   }
  };
 },
 setupStageTransitionProbe(cfg={}){
  started=1;
  paused=0;
  ATTRACT.active=0;
  ATTRACT.phase='';
  ATTRACT.timer=0;
  S.attract=0;
 S.stage=Math.max(1,+cfg.stage||2);
  S.pendingStage=S.stage+1;
  S.forceChallenge=!!cfg.forceChallenge;
  S.nextStageT=0;
  S.postChallengeT=0;
  S.challenge=!!cfg.challenge;
  S.challengeTransitionStallLogged=0;
  S.lastChallengeClearT=null;
  S.banner=0;
  S.bannerTxt='';
  S.bannerSub='';
  S.bannerMode='';
  S.alertT=0;
  S.alertTxt='';
  S.shake=0;
  S.pb.length=0;
  S.eb.length=0;
  S.fx.length=0;
  S.e.length=0;
  const p=S.p;
  p.x=PLAY_W/2;
  p.y=PLAY_H-VIS.playerBottom;
  p.vx=0;
  p.cd=0;
  p.inv=0;
  p.spawn=0;
  p.dual=0;
  p.captured=0;
  p.pending=0;
  p.returning=0;
  p.capBoss=null;
  p.capT=0;
  queueStageTransition(String(cfg.mode||'normal'));
  logEvent('harness_stage_transition_probe_setup',{
   stage:S.stage,
   nextStage:S.pendingStage,
   nextStageIsChallenge:isChallengeStage(S.pendingStage),
   nextStageT:+S.nextStageT.toFixed(3),
   transitionCueT:+S.transitionCueT.toFixed(3),
   mode:String(cfg.mode||'normal')
  });
  return {
   stage:S.stage,
   pendingStage:S.pendingStage,
   challenge:!!S.challenge,
   nextStageT:+S.nextStageT.toFixed(3),
   transitionCueT:+S.transitionCueT.toFixed(3)
  };
 },
 setAutoVideo(v){
  VIDEO_REC.enabled=!!v;
  localStorage.setItem(RECORD_PREF_KEY,VIDEO_REC.enabled?'1':'0');
  syncRecordUi();
 },
 setTest(cfg={}){
 const currentCfg=loadTestCfg();
  const nextStartKind=cfg.startKind!==undefined?sanitizeStartKind(cfg.startKind):(cfg.challenge?'challenge':'level');
  if(typeof testStartKind!=='undefined'&&testStartKind)testStartKind.value=nextStartKind;
  if(typeof testExpertPlays!=='undefined'&&testExpertPlays)testExpertPlays.value=cfg.expertPlays!==undefined?(typeof sanitizeExpertPlayPersona==='function'?sanitizeExpertPlayPersona(cfg.expertPlays):String(cfg.expertPlays||'human')):(currentCfg.expertPlays||'human');
  testStage.value=cl(+cfg.stage||1,1,99)|0;
 if(typeof testChallengeStage!=='undefined'&&testChallengeStage)testChallengeStage.value=cfg.challengeStage!==undefined?cl(+cfg.challengeStage||1,1,99)|0:(currentCfg.challengeStage||1);
 testShips.value=cl(+cfg.ships||3,1,9)|0;
 testExtendFirst.value=cfg.extendFirst!==undefined?cl(Math.max(0,+cfg.extendFirst||0),0,999999)|0:currentCfg.extendFirst;
 testExtendRecurring.value=cfg.extendRecurring!==undefined?cl(Math.max(0,+cfg.extendRecurring||0),0,999999)|0:currentCfg.extendRecurring;
 testChallenge.checked=nextStartKind==='challenge'||!!cfg.challenge;
  if(cfg.audioTheme!==undefined){
   window.__platinumForceAudioThemePinned=1;
   window.__auroraForceAudioThemePinned=1;
  }
  if(typeof audioTheme!=='undefined'&&audioTheme)audioTheme.value=cfg.audioTheme!==undefined?String(cfg.audioTheme||'auto'):currentAudioOverrides().audioTheme;
  if(typeof graphicsTheme!=='undefined'&&graphicsTheme)graphicsTheme.value=cfg.graphicsTheme!==undefined?String(cfg.graphicsTheme||'auto'):currentCfg.graphicsTheme;
  if(typeof spriteRenderMode!=='undefined'&&spriteRenderMode)spriteRenderMode.value=cfg.spriteRenderMode!==undefined?String(cfg.spriteRenderMode||'auto'):(currentCfg.spriteRenderMode||'auto');
  if(typeof graphicsStarfieldIntensity!=='undefined'&&graphicsStarfieldIntensity)graphicsStarfieldIntensity.value=cfg.starfieldIntensity!==undefined?String(cfg.starfieldIntensity):String(currentCfg.starfieldIntensity);
  if(typeof graphicsStarfieldSpeed!=='undefined'&&graphicsStarfieldSpeed)graphicsStarfieldSpeed.value=cfg.starfieldSpeed!==undefined?String(cfg.starfieldSpeed):String(currentCfg.starfieldSpeed);
  saveTestCfg();
 },
 spawnRescuePod(cfg={}){
  const p=S.p;
  S.cap={x:cl(+cfg.x||p.x,18,PLAY_W-18),y:+cfg.y||Math.max(28,p.y-56),vy:+cfg.vy||78,t:+cfg.t||8};
  logEvent('harness_spawn_rescue',{x:+S.cap.x.toFixed(2),y:+S.cap.y.toFixed(2),vy:+S.cap.vy.toFixed(2)});
 },
 setupWaitModeDockingRescuePodTest(cfg={}){
  started=0;
  paused=0;
  ATTRACT.active=1;
  ATTRACT.phase='demo';
  ATTRACT.timer=Math.max(2,+cfg.timer||9);
  S.attract=1;
  const p=S.p;
  S.cap={
   mode:'dock',
   x:cl(+cfg.x||PLAY_W/2,18,PLAY_W-18),
   y:+cfg.y||112,
   vx:+cfg.vx||0,
   vy:+cfg.vy||0,
   t:+cfg.t||8,
   spin:+cfg.spin||0,
   side:+cfg.side||1
  };
  logEvent('harness_wait_mode_rescue_pod_setup',{
   x:+S.cap.x.toFixed(2),
   y:+S.cap.y.toFixed(2),
   side:S.cap.side,
   mode:S.cap.mode
  });
  if(window.__platinumCarryDebug??window.__auroraCarryDebug)logCarryDebugState('wait-mode-rescue-setup');
  return true;
 },
 setupCaptureRescueDualTest(cfg={}){
  const p=S.p;
  const boss=S.e.find(e=>e.hp>0&&e.t==='boss');
  const spare=S.e.find(e=>e.hp>0&&e.t==='bee'&&e.id!==boss?.id);
  if(!boss||!spare)return false;
  p.x=cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18);p.y=PLAY_H-VIS.playerBottom;p.dual=0;p.captured=0;p.pending=0;p.spawn=0;p.capBoss=null;p.capT=0;p.inv=0;
  S.cap=null;S.pb.length=0;S.eb.length=0;S.att=0;S.recoverT=0;S.attackGapT=0;S.stage=Math.max(1,+cfg.stage||2);S.stageClock=0;S.simT=0;
  S.captureCountStage=1;S.lastCaptureStartT=0;S.lastFighterCapturedT=.5;
  for(const e of S.e)if(e.id!==boss.id&&e.id!==spare.id)e.hp=0;
  spare.hp=1;spare.max=1;spare.form=1;spare.dive=0;spare.carry=0;spare.beam=0;spare.beamT=0;spare.low=0;spare.x=spare.tx;spare.y=spare.ty;
  boss.hp=1;boss.max=2;boss.form=1;boss.carry=1;boss.beam=0;boss.beamT=0;boss.low=0;boss.esc=0;boss.squadId=0;boss.dive=1;boss.shot=0;
  boss.x=p.x;boss.y=132;boss.vx=0;boss.vy=22;
  logEvent('harness_capture_rescue_dual_setup',{boss:boss.id,spare:spare.id,playerX:+p.x.toFixed(2),stage:S.stage});
  logEnemyAttackStart(boss,'dive',{targetX:+p.x.toFixed(2),scripted:0,harness:1,carry:1,rescueFlow:1});
  return true;
 },
 setupNaturalCaptureCycleTest(cfg={}){
  const p=S.p;
  const boss=S.e.find(e=>e.hp>0&&e.t==='boss');
  const spare=S.e.find(e=>e.hp>0&&e.t==='bee'&&e.id!==boss?.id);
  if(!boss||!spare)return false;
  const keepAlive=Math.max(0,+cfg.keepAlive||0);
  p.x=cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18);p.y=PLAY_H-VIS.playerBottom;p.dual=0;p.captured=0;p.pending=0;p.spawn=0;p.capBoss=null;p.capT=0;p.inv=0;
  S.cap=null;S.pb.length=0;S.eb.length=0;S.att=0;S.recoverT=0;S.attackGapT=0;S.stage=Math.max(1,+cfg.stage||2);S.stageClock=0;S.simT=0;
  S.captureCountStage=0;S.lastCaptureStartT=null;S.lastFighterCapturedT=null;
  const extra=S.e.filter(e=>e.hp>0&&e.id!==boss.id&&e.id!==spare.id).slice(0,keepAlive);
  const keep=new Set([boss.id,spare.id,...extra.map(e=>e.id)]);
  for(const e of S.e)if(!keep.has(e.id))e.hp=0;
  for(const e of extra){e.form=1;e.dive=0;e.carry=0;e.beam=0;e.beamT=0;e.low=0;e.x=e.tx;e.y=e.ty;}
  spare.hp=1;spare.max=1;spare.form=1;spare.dive=0;spare.carry=0;spare.beam=0;spare.beamT=0;spare.low=0;spare.x=spare.tx;spare.y=spare.ty;
  boss.hp=1;boss.max=2;boss.form=1;boss.carry=0;boss.beam=0;boss.beamT=0;boss.low=0;boss.esc=0;boss.squadId=0;boss.dive=4;boss.shot=0;
  boss.targetX=p.x;boss.targetY=138;boss.vx=0;boss.vy=S.stage<=2?116:124;boss.x=cl(+cfg.bossX||p.x,26,PLAY_W-26);boss.y=+cfg.bossY||70;
 logEvent('harness_natural_capture_cycle_setup',{boss:boss.id,spare:spare.id,playerX:+p.x.toFixed(2),bossX:+boss.x.toFixed(2),bossY:+boss.y.toFixed(2),stage:S.stage,keepAlive:extra.length});
 logEnemyAttackStart(boss,'capture',{targetX:+boss.targetX.toFixed(2),targetY:boss.targetY,scripted:0,harness:1,naturalCapture:1});
 return true;
},
 setupCaptureEscapeTest(cfg={}){
  const p=S.p;
  const boss=S.e.find(e=>e.hp>0&&e.t==='boss');
  if(!boss)return false;
  const keepAlive=Math.max(0,+cfg.keepAlive||0);
  p.x=cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18);p.y=+cfg.playerY||186;p.dual=0;p.captured=1;p.pending=0;p.spawn=0;p.capBoss=boss;p.capT=+cfg.capT||0.95;p.inv=0;p.cd=0;
  S.cap=null;S.pb.length=0;S.eb.length=0;S.att=0;S.recoverT=0;S.attackGapT=0;S.stage=Math.max(1,+cfg.stage||4);S.stageClock=0;S.simT=0;S.challenge=0;
  S.lastCaptureStartT=0;S.lastFighterCapturedT=null;
  const extra=S.e.filter(e=>e.hp>0&&e.id!==boss.id).slice(0,keepAlive);
  const keep=new Set([boss.id,...extra.map(e=>e.id)]);
  for(const e of S.e)if(!keep.has(e.id))e.hp=0;
  for(const e of extra){
   e.form=1;
   e.dive=0;
   e.carry=0;
   e.beam=0;
   e.beamT=0;
   e.low=0;
   e.x=e.tx;
   e.y=e.ty;
   e.vx=0;
   e.vy=0;
   e.cool=99;
  }
  boss.hp=1;boss.max=2;boss.form=1;boss.dive=2;boss.carry=0;boss.beam=1;boss.beamT=+cfg.beamT||1.4;boss.low=0;boss.esc=0;boss.squadId=0;boss.shot=0;
  boss.x=cl(+cfg.bossX||p.x,28,PLAY_W-28);boss.y=+cfg.bossY||110;boss.vx=0;boss.vy=0;
  logEvent('harness_capture_escape_setup',{boss:boss.id,playerX:+p.x.toFixed(2),playerY:+p.y.toFixed(2),bossX:+boss.x.toFixed(2),bossY:+boss.y.toFixed(2),capT:+p.capT.toFixed(2),stage:S.stage,keepAlive:extra.length});
  logEnemyAttackStart(boss,'capture',{targetX:+boss.x.toFixed(2),targetY:+(boss.y+26).toFixed(2),scripted:0,harness:1,captureEscape:1});
  return true;
 },
 setupCarriedBossFormationTest(cfg={}){
  const p=S.p;
  const boss=S.e.find(e=>e.hp>0&&e.t==='boss');
  if(!boss)return false;
  p.x=cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18);p.y=PLAY_H-VIS.playerBottom;p.dual=0;p.captured=0;p.pending=0;p.spawn=0;p.capBoss=null;p.capT=0;p.inv=0;
  S.cap=null;S.pb.length=0;S.eb.length=0;S.att=0;S.recoverT=0;S.attackGapT=0;S.stage=Math.max(1,+cfg.stage||2);S.stageClock=0;S.simT=0;
  for(const e of S.e)if(e.id!==boss.id)e.hp=0;
  boss.hp=1;boss.max=2;boss.form=1;boss.dive=0;boss.carry=1;boss.beam=0;boss.beamT=0;boss.low=0;boss.esc=0;boss.squadId=0;boss.shot=0;
  boss.x=cl(+cfg.bossX||boss.tx||PLAY_W/2,28,PLAY_W-28);boss.y=+cfg.bossY||112;boss.vx=0;boss.vy=0;
  logEvent('harness_carried_boss_formation_setup',{boss:boss.id,playerX:+p.x.toFixed(2),bossX:+boss.x.toFixed(2),bossY:+boss.y.toFixed(2),stage:S.stage});
  return true;
 },
 launchCarryingBossAttack(cfg={}){
  const p=S.p;
  const boss=S.e.find(e=>e.hp>0&&e.t==='boss'&&e.carry);
  if(!boss)return false;
  if(cfg.playerX!==undefined)p.x=cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18);
  boss.form=1;boss.dive=1;boss.beam=0;boss.beamT=0;boss.low=0;boss.shot=0;boss.esc=0;
  boss.x=cl(+cfg.bossX||p.x,26,PLAY_W-26);boss.y=+cfg.bossY||126;boss.vx=+cfg.vx||0;boss.vy=+cfg.vy||24;
  logEvent('harness_launch_carrying_boss_attack',{boss:boss.id,playerX:+p.x.toFixed(2),bossX:+boss.x.toFixed(2),bossY:+boss.y.toFixed(2)});
  logEnemyAttackStart(boss,'dive',{targetX:+p.x.toFixed(2),scripted:0,harness:1,carry:1,naturalCapture:1});
  return true;
 },
 setupSecondCaptureTest(cfg={}){
  const p=S.p;
  const bosses=S.e.filter(e=>e.hp>0&&e.t==='boss').slice(0,2);
  if(bosses.length<2)return false;
  const carryBoss=bosses[0],capBoss=bosses[1];
  p.x=cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18);p.y=PLAY_H-VIS.playerBottom;p.dual=0;p.captured=0;p.pending=0;p.spawn=0;p.capBoss=null;p.capT=0;p.inv=0;
  S.cap=null;S.pb.length=0;S.eb.length=0;
  carryBoss.hp=Math.max(1,carryBoss.hp);carryBoss.carry=1;carryBoss.form=1;carryBoss.dive=0;carryBoss.beam=0;carryBoss.beamT=0;carryBoss.low=0;carryBoss.x=carryBoss.tx;carryBoss.y=carryBoss.ty;
  capBoss.hp=Math.max(1,capBoss.hp);capBoss.carry=0;capBoss.form=1;capBoss.dive=4;capBoss.targetX=p.x;capBoss.targetY=138;capBoss.vx=0;capBoss.vy=124;capBoss.shot=0;capBoss.beam=0;capBoss.beamT=0;capBoss.low=0;capBoss.x=capBoss.tx;capBoss.y=capBoss.ty;
  logEvent('harness_second_capture_setup',{carryBoss:carryBoss.id,captureBoss:capBoss.id,playerX:+p.x.toFixed(2)});
  logEnemyAttackStart(capBoss,'capture',{targetX:+capBoss.targetX.toFixed(2),targetY:capBoss.targetY,scripted:0,harness:1});
  return true;
 },
 setupRepeatCaptureAttemptTest(cfg={}){
  const p=S.p;
  const bosses=S.e.filter(e=>e.hp>0&&e.t==='boss').slice(0,2);
  if(bosses.length<2)return false;
  const priorBoss=bosses[0],capBoss=bosses[1];
  p.x=cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18);p.y=PLAY_H-VIS.playerBottom;p.dual=0;p.captured=0;p.pending=0;p.spawn=0;p.capBoss=null;p.capT=0;p.inv=0;
  S.cap=null;S.pb.length=0;S.eb.length=0;
  S.captureCountStage=1;S.lastCaptureStartT=0;S.lastFighterCapturedT=.5;
  priorBoss.hp=Math.max(1,priorBoss.hp);priorBoss.carry=0;priorBoss.form=1;priorBoss.dive=0;priorBoss.beam=0;priorBoss.beamT=0;priorBoss.low=0;priorBoss.x=priorBoss.tx;priorBoss.y=priorBoss.ty;
  capBoss.hp=Math.max(1,capBoss.hp);capBoss.carry=0;capBoss.form=1;capBoss.dive=4;capBoss.targetX=p.x;capBoss.targetY=138;capBoss.vx=0;capBoss.vy=124;capBoss.shot=0;capBoss.beam=0;capBoss.beamT=0;capBoss.low=0;capBoss.x=capBoss.tx;capBoss.y=capBoss.ty;
  logEvent('harness_repeat_capture_setup',{priorBoss:priorBoss.id,captureBoss:capBoss.id,playerX:+p.x.toFixed(2),captureCountStage:S.captureCountStage});
  logEnemyAttackStart(capBoss,'capture',{targetX:+capBoss.targetX.toFixed(2),targetY:capBoss.targetY,scripted:0,harness:1,repeatCapture:1});
  return true;
 },
 setupSquadronBonusTest(cfg={}){
  const p=S.p;
  const boss=S.e.find(e=>e.hp>0&&e.t==='boss');
  if(!boss)return false;
  const escorts=S.e.filter(e=>e.hp>0&&e.t==='but'&&Math.abs(e.c-boss.c)<=2).sort((a,b)=>Math.abs(a.c-boss.c)-Math.abs(b.c-boss.c)).slice(0,2);
  if(escorts.length<2)return false;
  const stage=Math.max(4,+cfg.stage||4);
  p.x=cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18);p.y=PLAY_H-VIS.playerBottom;p.dual=0;p.captured=0;p.pending=0;p.spawn=0;p.capBoss=null;p.capT=0;p.inv=0;
  S.cap=null;S.pb.length=0;S.eb.length=0;S.att=0;S.recoverT=0;S.attackGapT=0;S.stage=stage;S.stageClock=0;S.simT=0;
 const keep=new Set([boss.id,...escorts.map(e=>e.id)]);
 for(const e of S.e)if(!keep.has(e.id))e.hp=0;
  const squadId=++S.squadSeq;
  const tuning=typeof specialSquadronTuning==='function' ? specialSquadronTuning(stage) : { escortOffset:18, escortLift:8 };
  boss.hp=2;boss.max=2;boss.form=1;boss.dive=1;boss.carry=0;boss.beam=0;boss.beamT=0;boss.low=0;boss.esc=2;boss.squadId=squadId;boss.x=p.x;boss.y=112;boss.vx=0;boss.vy=42;boss.shot=0;
  escorts.forEach((e,i)=>{e.hp=1;e.max=1;e.form=1;e.dive=5;e.lead=boss.id;e.off=i===0?-tuning.escortOffset:tuning.escortOffset;e.shot=0;e.carry=0;e.beam=0;e.beamT=0;e.low=0;e.squadId=squadId;e.x=boss.x+e.off;e.y=boss.y-tuning.escortLift;});
  logEvent('harness_squadron_bonus_setup',{boss:boss.id,escorts:escorts.map(e=>e.id),playerX:+p.x.toFixed(2),stage});
  logEnemyAttackStart(boss,'dive',{targetX:+p.x.toFixed(2),scripted:0,harness:1,squadron:1});
  for(const e of escorts)logEnemyAttackStart(e,'escort',{lead:boss.id,offset:e.off,harness:1,squadron:1});
  return true;
 },
 setupCarriedFighterScoringTest(cfg={}){
  // Harness-only deterministic setup for issue #20. This isolates the carried
  // fighter scoring branches without depending on a full capture/rescue play
  // sequence during the test run.
  const p=S.p;
  const boss=S.e.find(e=>e.hp>0&&e.t==='boss');
  if(!boss)return false;
  const attacking=!!cfg.attacking;
  p.x=cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18);p.y=PLAY_H-VIS.playerBottom;p.dual=0;p.captured=0;p.pending=0;p.spawn=0;p.capBoss=null;p.capT=0;p.inv=0;
  S.cap=null;S.pb.length=0;S.eb.length=0;S.att=0;S.recoverT=0;S.attackGapT=0;S.stage=4;S.stageClock=0;S.simT=0;
  for(const e of S.e)if(e.id!==boss.id)e.hp=0;
  boss.hp=2;boss.max=2;boss.form=1;boss.carry=1;boss.beam=0;boss.beamT=0;boss.low=0;boss.esc=0;boss.squadId=0;boss.x=p.x;boss.shot=0;
  if(attacking){
   boss.dive=1;boss.y=132;boss.vx=0;boss.vy=24;
   logEnemyAttackStart(boss,'dive',{targetX:+p.x.toFixed(2),scripted:0,harness:1,carriedFighter:1});
  }else{
   boss.dive=0;boss.x=p.x;boss.y=186;
  }
  logEvent('harness_carried_fighter_setup',{boss:boss.id,attacking,playerX:+p.x.toFixed(2)});
  return true;
 },
 setupBossFirstHitTest(cfg={}){
  const p=S.p;
  const boss=S.e.find(e=>e.hp>0&&e.t==='boss');
  if(!boss)return false;
  p.x=cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18);p.y=PLAY_H-VIS.playerBottom;p.dual=0;p.captured=0;p.pending=0;p.spawn=0;p.capBoss=null;p.capT=0;p.inv=0;
  S.cap=null;S.pb.length=0;S.eb.length=0;S.att=0;S.recoverT=0;S.attackGapT=0;S.stage=Math.max(1,+cfg.stage||1);S.stageClock=0;S.simT=0;
  for(const e of S.e)if(e.id!==boss.id)e.hp=0;
  boss.hp=2;boss.max=2;boss.form=1;boss.dive=0;boss.carry=0;boss.beam=0;boss.beamT=0;boss.low=0;boss.esc=0;boss.squadId=0;boss.x=cl(+cfg.bossX||p.x,28,PLAY_W-28);boss.y=+cfg.bossY||112;boss.vx=0;boss.vy=0;boss.hitT=0;
  logEvent('harness_boss_first_hit_setup',{boss:boss.id,playerX:+p.x.toFixed(2),bossX:+boss.x.toFixed(2),bossY:+boss.y.toFixed(2),stage:S.stage});
  return true;
 },
 setupBossDeathTest(cfg={}){
  const p=S.p;
  const boss=S.e.find(e=>e.hp>0&&e.t==='boss');
  if(!boss)return false;
  p.x=cl(+cfg.playerX||PLAY_W/2,18,PLAY_W-18);p.y=PLAY_H-VIS.playerBottom;p.dual=0;p.captured=0;p.pending=0;p.spawn=0;p.capBoss=null;p.capT=0;p.inv=0;
  S.cap=null;S.pb.length=0;S.eb.length=0;S.att=0;S.recoverT=0;S.attackGapT=0;S.stage=Math.max(1,+cfg.stage||1);S.stageClock=0;S.simT=0;S.seq=0;S.seqT=0;S.audioPulseHoldT=0;
  for(const e of S.e)if(e.id!==boss.id)e.hp=0;
  boss.hp=1;boss.max=2;boss.form=1;boss.dive=0;boss.carry=0;boss.beam=0;boss.beamT=0;boss.low=0;boss.esc=0;boss.squadId=1;boss.x=cl(+cfg.bossX||p.x,28,PLAY_W-28);boss.y=+cfg.bossY||112;boss.vx=0;boss.vy=0;boss.hitT=0;
  logEvent('harness_boss_death_setup',{boss:boss.id,playerX:+p.x.toFixed(2),bossX:+boss.x.toFixed(2),bossY:+boss.y.toFixed(2),stage:S.stage});
  return true;
 }
};
window.__platinumHarness__=window.__galagaHarness__;

setSeed(localStorage.getItem(SEED_PREF_KEY)||0);
let runtimeLoopFault=null;
let runtimeLoopCrashInject='';
function clearRuntimeLoopFault(){
 runtimeLoopFault=null;
}
window.clearRuntimeLoopFault=clearRuntimeLoopFault;
function armRuntimeLoopCrash(phase='draw'){
 runtimeLoopCrashInject=String(phase||'draw');
 return runtimeLoopCrashInject;
}
window.armRuntimeLoopCrash=armRuntimeLoopCrash;
function describeLoopError(error){
 const name=String(error?.name||'Error');
 const message=String(error?.message||error||'Unknown runtime loop failure');
 return `${name}: ${message}`;
}
function captureLoopError(phase,error){
 const detail={
  phase:String(phase||'frame'),
  errorName:String(error?.name||'Error'),
  errorMessage:String(error?.message||error||'Unknown runtime loop failure'),
  stage:S.stage,
  score:S.score,
  lives:Math.max(0,S.lives+1),
  started:!!started,
  paused:!!paused,
  simT:+(+S.simT||0).toFixed(3),
  stageClock:+(+S.stageClock||0).toFixed(3)
 };
 if(error?.stack)detail.stack=String(error.stack).split('\n').slice(0,8).join('\n');
 const signature=`${detail.phase}|${detail.errorName}|${detail.errorMessage}`;
 if(runtimeLoopFault?.signature===signature)return runtimeLoopFault;
 runtimeLoopFault={signature,detail};
 if(typeof reportMetricError==='function')reportMetricError();
 paused=1;
 if(typeof syncPauseUi==='function')syncPauseUi();
 S.alertT=Math.max(S.alertT||0,3);
 S.alertTxt='RUNTIME ISSUE DETECTED';
 msg.textContent='Runtime issue detected. Press X to export diagnostics.';
 if(typeof recordSystemIssue==='function'){
  recordSystemIssue('runtime_loop_crash',describeLoopError(error),detail,{
   level:'error',
   suggestBugReport:1,
   summary:'Runtime loop crashed',
   description:'The active run hit an unexpected runtime error and was paused. Export diagnostics with X and attach the session/video if it happens again.',
   prompt:'Runtime issue detected. Press X to export diagnostics or open feedback.'
  });
 }
 try{
  if(typeof showToast==='function')showToast('Runtime issue detected. Press X to export diagnostics.');
 }catch{}
 return runtimeLoopFault;
}
function loop(ts){
 const dt=Math.min(.033,(ts-t0)/1000||0);
 t0=ts;
 if(runtimeLoopFault){
  requestAnimationFrame(loop);
  return;
 }
 let phase='frame';
 try{
 if(harnessClockControlled){
  harnessFrameAccum=0;
  requestAnimationFrame(loop);
  return;
 }else if(useDeterministicHarnessClock()){
  const step=1/60;
  harnessFrameAccum=Math.min(.1,harnessFrameAccum+dt);
  while(harnessFrameAccum>=step){
   phase='update';
   if(runtimeLoopCrashInject==='update'){
    runtimeLoopCrashInject='';
    throw new Error('Harness forced update crash');
   }
   update(step);
   harnessFrameAccum-=step;
  }
 }else{
  harnessFrameAccum=0;
  phase='update';
  if(runtimeLoopCrashInject==='update'){
   runtimeLoopCrashInject='';
   throw new Error('Harness forced update crash');
  }
  update(dt);
 }
 phase='draw';
 if(runtimeLoopCrashInject==='draw'){
  runtimeLoopCrashInject='';
  throw new Error('Harness forced draw crash');
 }
 draw();
 }catch(error){
 captureLoopError(phase,error);
 }
 requestAnimationFrame(loop);
}
resetSession();
logEvent('boot');
logSnapshot('boot');
syncRecordUi();
syncTestUi();
rs();
startAttractDemo();
requestAnimationFrame(loop);
