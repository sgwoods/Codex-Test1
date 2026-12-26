// Shared cabinet shell layout, board messages, and overlay positioning.
const playfieldFrame=document.getElementById('playfieldFrame');
const renderHelpModal=document.getElementById('helpModal');
const renderHelpPanel=document.getElementById('helpPanel');
const renderFeedbackModal=document.getElementById('feedbackModal');
const renderFeedbackPanel=document.getElementById('feedbackPanel');
const renderPlatformSplashModal=document.getElementById('platformSplashModal');
const renderPlatformSplashPanel=document.getElementById('platformSplashPanel');
const renderGamePreviewModal=document.getElementById('gamePreviewModal');
const renderGamePreviewPanel=document.getElementById('gamePreviewPanel');
const renderGamePickerModal=document.getElementById('gamePickerModal');
const renderGamePickerPanel=document.getElementById('gamePickerPanel');
const renderSettingsPanel=document.getElementById('settingsPanel');

const DISPLAY_SHELL=Object.freeze({
 hudInsetX:18,
 hudInsetTop:8,
 hudInsetBottom:38,
 hudMinWidth:220,
 frameOuterInset:2,
 frameInnerInset:11,
 stageBadgeRight:12,
 stageBadgeBottom:12,
 stageBadgeGap:9,
 reserveLeft:12,
 reserveBottom:8,
 stageLabelGap:5
});

function applyStageChromeTheme(){
 const frameTheme=!started&&typeof currentGamePack==='function'
  ? currentGamePack().frameAccents[currentGamePackFrontDoorFrameAccent()]||currentGamePack().frameAccents['classic-blue']
  : currentGamePackFrameAccentTheme(S.stagePresentation);
 const shellTheme=typeof currentGamePackFrontDoorShellFrameTheme==='function'
  ? platinumShellFrameTheme(currentGamePackFrontDoorShellFrameTheme())
  : platinumShellFrameTheme('platinum-release');
 const root=document.documentElement;
 if(root&&frameTheme&&shellTheme){
  root.style.setProperty('--shell-line',shellTheme.shellLine);
  root.style.setProperty('--shell-glow',shellTheme.shellGlow);
  root.style.setProperty('--frame-line',frameTheme.frameLine);
  root.style.setProperty('--frame-glow',frameTheme.frameGlow);
  root.style.setProperty('--marquee-border',shellTheme.marqueeBorder);
  root.style.setProperty('--marquee-glow',shellTheme.marqueeGlow);
  root.style.setProperty('--marquee-bg',shellTheme.marqueeBackground);
  root.style.setProperty('--shell-top-bg',shellTheme.shellTopBackground);
  root.style.setProperty('--shell-side-bg',shellTheme.shellSideBackground);
  root.style.setProperty('--shell-bottom-bg',shellTheme.shellBottomBackground);
  root.style.setProperty('--shell-panel-border',shellTheme.shellPanelBorder);
  root.style.setProperty('--shell-panel-shadow',shellTheme.shellPanelShadow);
  root.style.setProperty('--left-rail-border',shellTheme.leftRailBorder);
  root.style.setProperty('--left-rail-bg',shellTheme.leftRailBackground);
  root.style.setProperty('--right-rail-border',shellTheme.rightRailBorder);
  root.style.setProperty('--right-rail-bg',shellTheme.rightRailBackground);
  root.style.setProperty('--rail-inner-border',shellTheme.railInnerBorder);
  root.style.setProperty('--rail-inner-glow',shellTheme.railInnerGlow);
 }
}

function escapeMessageHtml(value=''){
 return String(value)
  .replaceAll('&','&amp;')
  .replaceAll('<','&lt;')
  .replaceAll('>','&gt;')
  .replaceAll('"','&quot;');
}

function collectMessageLines(...parts){
 const lines=[];
 for(const part of parts){
  if(part==null)continue;
  for(const line of String(part).split('\n')){
   const trimmed=line.trim();
   if(trimmed)lines.push(trimmed);
  }
 }
 return lines;
}

function messageClassSuffix(value=''){
 return String(value||'')
  .trim()
  .replace(/[^a-zA-Z0-9_-]+/g,' ')
  .split(/\s+/)
  .filter(Boolean)
  .join(' ');
}

function buildBoardMessageHtml({title='',accent='',score='',lines=[]}={}){
 const body=[];
 if(title)body.push(`<span class="boardTitle">${escapeMessageHtml(title)}</span>`);
 if(accent)body.push(`<span class="boardAccent">${escapeMessageHtml(accent)}</span>`);
 if(score)body.push(`<span class="boardScore">${escapeMessageHtml(score)}</span>`);
 for(const line of collectMessageLines(...lines)){
  body.push(`<span class="boardLine">${escapeMessageHtml(line)}</span>`);
 }
 return body.join('');
}

function buildStartMissionHtml(mission=null){
 if(!mission)return '';
 const lines=Array.isArray(mission.lines)?mission.lines:[];
 const title=mission.title||'MISSION';
 const className=messageClassSuffix(mission.layoutClass||mission.className||'');
 return `<span class="startMissionWrap${className?` ${className}`:''}"><span class="startMissionTitle">${escapeMessageHtml(title)}</span>${lines.map(line=>`<span class="startMissionLine">${escapeMessageHtml(line)}</span>`).join('')}</span>`;
}

function buildStartScoreAdvanceHtml(rows=[],presentation=null){
 const scoreRows=Array.isArray(rows)?rows.filter(row=>row&&row.role!=='player'):[];
 if(!scoreRows.length)return '';
 const headers=presentation&&typeof presentation==='object'?presentation:{};
 const className=messageClassSuffix(headers.layoutClass||headers.className||'');
 const value=valueIn=>{
  const number=+valueIn;
  return Number.isFinite(number)?String(number):'-';
 };
 const title=headers.title||'SCORE ADVANCE TABLE';
 const labelHeader=headers.labelHeader||'Alien';
 const formationHeader=headers.formationHeader||'Rack';
 const diveHeader=headers.diveHeader||'Dive';
 const oneEscortHeader=headers.oneEscortHeader||'+1';
 const twoEscortHeader=headers.twoEscortHeader||'+2';
 return `<span class="startScoreAdvance${className?` ${className}`:''}"><span class="scoreTitle">${escapeMessageHtml(title)}</span><span class="scoreHead scoreLabel">${escapeMessageHtml(labelHeader)}</span><span class="scoreHead scoreValueFormation">${escapeMessageHtml(formationHeader)}</span><span class="scoreHead scoreValueDive">${escapeMessageHtml(diveHeader)}</span><span class="scoreHead scoreValueEscort scoreValueEscortOne">${escapeMessageHtml(oneEscortHeader)}</span><span class="scoreHead scoreValueEscort scoreValueEscortTwo">${escapeMessageHtml(twoEscortHeader)}</span>${scoreRows.map(row=>[
  `<span class="scoreLabel"><span class="scoreLabelText">${escapeMessageHtml(row.scoreLabel||row.label||row.role||'Signal')}</span></span>`,
  `<span class="scoreValue scoreValueFormation">${escapeMessageHtml(value(row.formationPoints))}</span>`,
  `<span class="scoreValue scoreValueDive">${escapeMessageHtml(value(row.divePoints))}</span>`,
  `<span class="scoreValue scoreValueEscort scoreValueEscortOne ${row.oneEscortDivePoints?'':'scoreMuted'}">${escapeMessageHtml(value(row.oneEscortDivePoints))}</span>`,
  `<span class="scoreValue scoreValueEscort scoreValueEscortTwo ${row.twoEscortDivePoints?'':'scoreMuted'}">${escapeMessageHtml(value(row.twoEscortDivePoints))}</span>`
 ].join('')).join('')}</span>`;
}

function gameplayMessageState(){
 if(paused){
  return {mode:'board',html:buildBoardMessageHtml({title:'PAUSED',lines:['Press P to resume']}),topRatio:.48};
 }
 if(S.alertT>0){
  const lines=collectMessageLines(S.alertTxt);
  return {
   mode:'board',
   html:buildBoardMessageHtml({title:lines.shift()||'',lines}),
   topRatio:.48
  };
 }
 if(S.banner<=0)return typeof commentatorMessageState==='function'?commentatorMessageState():null;
 switch(S.bannerMode){
  case 'challengeIntro':
   return {mode:'board',html:buildBoardMessageHtml({accent:S.bannerTxt,lines:[S.bannerSub]}),topRatio:.46};
  case 'stageTransition':
   return {mode:'board',html:buildBoardMessageHtml({title:'GET READY',score:S.bannerTxt,lines:[S.bannerSub]}),topRatio:.46};
  case 'captureBeat':
   return {mode:'board',html:buildBoardMessageHtml({title:'FIGHTER CAPTURED',lines:['BOSS RETREAT']}),topRatio:.48};
  case 'captureEscape':
   return {mode:'board',html:buildBoardMessageHtml({title:'CAPTURE BROKEN',lines:['FIGHTER ESCAPED']}),topRatio:.48};
  case 'captureLoss':
   return {mode:'board',html:buildBoardMessageHtml({title:'CAPTURED FIGHTER',lines:['DESTROYED']}),topRatio:.48};
  case 'rescueReturn':
   return {mode:'board',html:buildBoardMessageHtml({title:'FIGHTER RELEASED',lines:['RETURNING TO SHIP']}),topRatio:.48};
  case 'rescueBeat':
   return {mode:'board',html:buildBoardMessageHtml({title:'DUAL FIGHTER',lines:['JOINED']}),topRatio:.48};
  case 'extendAward':{
   const parts=collectMessageLines(S.bannerSub);
   return {mode:'board',html:buildBoardMessageHtml({title:S.bannerTxt,score:parts[0]||'',lines:parts.slice(1)}),topRatio:.46};
  }
  case 'challenge':
   return {mode:'board',html:buildBoardMessageHtml({accent:S.bannerTxt,lines:[S.bannerSub]}),topRatio:.46};
  case 'challengeResult':{
   const parts=collectMessageLines(S.bannerSub);
   return {mode:'board',html:buildBoardMessageHtml({title:S.bannerTxt,score:parts[0]||'',lines:parts.slice(1)}),topRatio:.46};
  }
  case 'stage':
   return {mode:'board',html:buildBoardMessageHtml({accent:S.bannerTxt}),topRatio:.46};
  default:{
   const lines=collectMessageLines(S.bannerTxt,S.bannerSub);
   return {mode:'board',html:buildBoardMessageHtml({title:lines.shift()||'',lines}),topRatio:.48};
  }
 }
}

function syncCabinetShellLayout({
 ox,
 oy,
 viewW,
 viewH,
 scale,
 shellX,
 shellY,
 shellW,
 shellH,
 shellPadL,
 shellPadT,
 shellPadR,
 shellPadB,
 railLeft,
 railTop,
 railW,
 railH,
 waitScoreOverlay,
 framedOverlayOpen,
 arcadeFullscreenActive=0
}){
 applyStageChromeTheme();
 if(document.body)document.body.classList.toggle('arcadeFullscreenActive',!!arcadeFullscreenActive);
 if(hud){
  const hudLeft=ox+DISPLAY_SHELL.hudInsetX;
  const hudWidth=Math.max(DISPLAY_SHELL.hudMinWidth,viewW-DISPLAY_SHELL.hudInsetX*2);
  const compactHud=hudWidth<500;
  const hudTop=oy+(compactHud?0:DISPLAY_SHELL.hudInsetTop);
  hud.style.left=`${hudLeft}px`;
  hud.style.top=`${hudTop}px`;
  hud.style.width=`${hudWidth}px`;
  hud.dataset.compact=String(compactHud);
  hud.dataset.guardians=String(currentGameBoardRenderer()?.gameKey==='galaxy-guardians-preview');
  const stageHud=document.getElementById('hudStage');
  if(stageHud)stageHud.hidden=!(compactHud&&hud.dataset.guardians==='true');
  hud.style.setProperty('--hud-band-height',`${Math.max(28,Math.floor(scale*24))}px`);
  hud.style.setProperty('--hud-band-fade',`${Math.max(18,Math.floor(scale*30))}px`);
 }
 if(msg){
  msg.style.left=`${Math.floor(ox+viewW/2)}px`;
  msg.style.width=`${Math.max(220,viewW-36)}px`;
 }
 if(playfieldFrame){
  playfieldFrame.style.display='block';
  playfieldFrame.style.left=`${ox-DISPLAY_SHELL.frameOuterInset}px`;
  playfieldFrame.style.top=`${oy-DISPLAY_SHELL.frameOuterInset}px`;
  playfieldFrame.style.width=`${viewW+DISPLAY_SHELL.frameOuterInset*2}px`;
  playfieldFrame.style.height=`${viewH+DISPLAY_SHELL.frameOuterInset*2}px`;
  playfieldFrame.style.setProperty('--frame-inner-inset',`${Math.max(9,Math.floor(scale*DISPLAY_SHELL.frameInnerInset))}px`);
 }
 const movieOverlayPanel=document.getElementById('moviePanel');
 if(movieOverlayPanel){
  movieOverlayPanel.style.left=`${ox}px`;
  movieOverlayPanel.style.top=`${oy}px`;
  movieOverlayPanel.style.width=`${viewW}px`;
  movieOverlayPanel.style.height=`${viewH}px`;
 }
 if(cabinetShell){
  cabinetShell.style.display=arcadeFullscreenActive?'none':'block';
  cabinetShell.style.left=`${shellX}px`;
  cabinetShell.style.top=`${shellY}px`;
  cabinetShell.style.width=`${shellW}px`;
  cabinetShell.style.height=`${shellH}px`;
  cabinetShell.style.setProperty('--shell-left',`${shellPadL}px`);
  cabinetShell.style.setProperty('--shell-top',`${shellPadT}px`);
  cabinetShell.style.setProperty('--shell-right',`${shellPadR}px`);
  cabinetShell.style.setProperty('--shell-bottom',`${shellPadB}px`);
 }
 if(cabinetRightFrame){
  if(!arcadeFullscreenActive&&railW>0){
   cabinetRightFrame.style.display='block';
   cabinetRightFrame.style.left=`${railLeft}px`;
   cabinetRightFrame.style.top=`${railTop}px`;
   cabinetRightFrame.style.width=`${railW}px`;
   cabinetRightFrame.style.height=`${railH}px`;
  }else cabinetRightFrame.style.display='none';
 }
 if(cabinetLeftFrame){
  if(!arcadeFullscreenActive&&railW>0){
   const leftRail=Math.floor(shellX+Math.max(0,(shellPadL-railW)/2));
   cabinetLeftFrame.style.display='block';
   cabinetLeftFrame.style.left=`${leftRail}px`;
   cabinetLeftFrame.style.top=`${railTop}px`;
   cabinetLeftFrame.style.width=`${railW}px`;
   cabinetLeftFrame.style.height=`${railH}px`;
  }else cabinetLeftFrame.style.display='none';
 }
 if(statusPanels){
  statusPanels.classList.toggle('waitOverlay',waitScoreOverlay);
  statusPanels.classList.toggle('framedOverlay',framedOverlayOpen);
  statusPanels.style.setProperty('--overlay-max-height','none');
  statusPanels.style.height='';
  if(waitScoreOverlay){
   const panelW=Math.min(Math.max(280,Math.floor(viewW*.48)),420);
   statusPanels.style.width=`${panelW}px`;
   statusPanels.style.left=`${Math.floor(ox+viewW/2-panelW/2)}px`;
   statusPanels.style.right='auto';
   statusPanels.style.top=`${Math.floor(oy+Math.max(56,viewH*.18))}px`;
   statusPanels.style.bottom='auto';
  }else if(framedOverlayOpen){
   const framedMaxW=Math.max(180,Math.min(960,Math.floor(viewW)));
   const framedMinW=Math.min(600,framedMaxW);
   const panelW=Math.max(framedMinW,Math.min(framedMaxW,Math.floor(viewW*.78)));
   const top=Math.floor(oy);
   const visibleBottom=Math.max(top+180,innerHeight-14);
   const maxHeight=Math.max(180,Math.min(Math.floor(viewH),Math.floor(visibleBottom-top)));
   statusPanels.style.width=`${panelW}px`;
   statusPanels.style.height=`${maxHeight}px`;
   statusPanels.style.left=`${Math.floor(ox+(viewW-panelW)/2)}px`;
   statusPanels.style.right='auto';
   statusPanels.style.top=`${top}px`;
   statusPanels.style.bottom='auto';
   statusPanels.style.setProperty('--overlay-max-height',`${maxHeight}px`);
  }else{
   statusPanels.style.width='';
   statusPanels.style.left='auto';
   statusPanels.style.right=`${Math.max(14,innerWidth-(shellX+shellW)+Math.max(12,Math.floor(shellPadR*.12)))}px`;
   statusPanels.style.top=`${Math.max(14,oy+14)}px`;
   statusPanels.style.bottom='auto';
  }
 }
 if(renderSettingsPanel){
  const settingsW=Math.max(220,Math.floor(viewW));
  const top=Math.floor(oy);
  const maxHeight=Math.max(240,Math.floor(viewH));
  renderSettingsPanel.style.width=`${settingsW}px`;
  renderSettingsPanel.style.left=`${Math.floor(ox)}px`;
  renderSettingsPanel.style.right='auto';
  renderSettingsPanel.style.top=`${top}px`;
  renderSettingsPanel.style.maxHeight=`${maxHeight}px`;
 }
 if(renderHelpModal){
  renderHelpModal.style.left=`${ox}px`;
  renderHelpModal.style.top=`${oy}px`;
  renderHelpModal.style.width=`${viewW}px`;
  renderHelpModal.style.height=`${viewH}px`;
 }
 if(renderHelpPanel){
  renderHelpPanel.style.width=`${Math.min(Math.max(340,Math.floor(viewW-24)),820)}px`;
  renderHelpPanel.style.height=`${Math.max(220,Math.min(Math.floor(viewH-24),720))}px`;
 }
 if(renderFeedbackModal){
  renderFeedbackModal.style.left=`${ox}px`;
  renderFeedbackModal.style.top=`${oy}px`;
  renderFeedbackModal.style.width=`${viewW}px`;
  renderFeedbackModal.style.height=`${viewH}px`;
 }
 if(renderFeedbackPanel){
  renderFeedbackPanel.style.width=`${Math.min(Math.max(420,Math.floor(viewW*.82)),720)}px`;
  renderFeedbackPanel.style.maxHeight=`${Math.max(220,Math.min(Math.floor(viewH-24),720))}px`;
 }
 if(renderPlatformSplashModal){
  renderPlatformSplashModal.style.left=`${ox}px`;
  renderPlatformSplashModal.style.top=`${oy}px`;
  renderPlatformSplashModal.style.width=`${viewW}px`;
  renderPlatformSplashModal.style.height=`${viewH}px`;
 }
 if(renderPlatformSplashPanel){
  renderPlatformSplashPanel.style.width=`${Math.min(Math.max(420,Math.floor(viewW*.82)),760)}px`;
  renderPlatformSplashPanel.style.maxHeight=`${Math.max(240,Math.min(Math.floor(viewH-24),720))}px`;
 }
 if(renderGamePreviewModal){
  renderGamePreviewModal.style.left=`${ox}px`;
  renderGamePreviewModal.style.top=`${oy}px`;
  renderGamePreviewModal.style.width=`${viewW}px`;
  renderGamePreviewModal.style.height=`${viewH}px`;
 }
 if(renderGamePreviewPanel){
  renderGamePreviewPanel.style.width=`${Math.min(Math.max(420,Math.floor(viewW*.82)),780)}px`;
  renderGamePreviewPanel.style.maxHeight=`${Math.max(240,Math.min(Math.floor(viewH-24),720))}px`;
 }
 if(renderGamePickerModal){
  renderGamePickerModal.style.left=`${ox}px`;
  renderGamePickerModal.style.top=`${oy}px`;
  renderGamePickerModal.style.width=`${viewW}px`;
  renderGamePickerModal.style.height=`${viewH}px`;
 }
 if(renderGamePickerPanel){
  renderGamePickerPanel.style.width=`${Math.min(Math.max(560,Math.floor(viewW*.9)),940)}px`;
  renderGamePickerPanel.style.maxHeight=`${Math.max(260,Math.min(Math.floor(viewH-24),760))}px`;
 }
 if(buildStamp){
  const stampW=Math.floor(viewW);
  const compactStampH=42;
  const stampH=buildStamp.offsetHeight||compactStampH;
  const targetTop=Math.floor(oy+viewH+Math.max(6,Math.floor(scale*8)));
  const maxTop=Math.floor(shellY+shellH-stampH-8);
  buildStamp.style.width=`${stampW}px`;
  buildStamp.style.left=`${Math.floor(ox)}px`;
  buildStamp.style.right='auto';
  buildStamp.style.top=`${Math.max(8,Math.min(targetTop,maxTop))}px`;
  buildStamp.style.visibility=waitScoreOverlay?'hidden':'visible';
 }
}

function syncHudAndShellMessages({ox,oy,viewW,viewH}){
 const playerTwoRun=S.playerTwo;
 const oneUpScore=playerTwoRun?.enabled&&['p2','done','final','ready'].includes(playerTwoRun.activeTurn)
  ? (playerTwoRun.p1?.score??playerTwoRun.humanScore??0)
  : S.score;
 left.innerHTML=`<span class="hudLabel">1UP</span> <span class="hudValue">${formatScore(oneUpScore)}</span>`;
 if(center)center.innerHTML=`<span class="hudLabel">HIGH SCORE</span> <span class="hudValue">${String(S.best).padStart(6,'0')}</span>`;
 const pilotCard=typeof currentPilotCardState==='function'?currentPilotCardState():null;
 const playerTwoHud=typeof playerTwoHudHtml==='function'?playerTwoHudHtml():'';
 const pilotHudHtml=playerTwoHud || pilotCard?.hudHtml || ((typeof pilotDisplayId==='function'&&typeof LEADERBOARD!=='undefined'&&LEADERBOARD?.user)
  ? `<span class="hudLabel">PILOT</span> <span class="hudValue">${pilotDisplayId()}</span>`
  : (window.__platinumPilotHudHtml||window.__auroraPilotHudHtml||`<span class="hudLabel">PILOT</span> <span class="hudValue">---</span>`));
 right.innerHTML=pilotHudHtml;
 if(typeof syncAccountUi==='function'&&pilotCard?.mode&&(window.__platinumPilotCardMode||'')!==pilotCard.mode){
  window.__platinumPilotCardMode=pilotCard.mode;
  syncAccountUi();
 }
 const toolsVisible=!started||paused||feedbackOpen;
 settingsBtn.style.display='block';
 if(typeof syncLeaderboardPanelVisibility==='function')syncLeaderboardPanelVisibility();
 if((!started||paused)&&typeof primeLeaderboard==='function')primeLeaderboard();
 if(!toolsVisible&&settingsOpen)closeSettings();
 else syncSettingsUi();
 const activeMessage=started?gameplayMessageState():null;
 msg.className=!started?(((gameOverState||gameOverHtml)||ATTRACT.phase==='scores')?'gameOverScreen':'startScreen'):(activeMessage?.mode==='board'?'boardMessage':'');
 if(!started&&msg.className==='startScreen')msg.style.top=`${Math.floor(oy+viewH*.68)}px`;
 else if(!started&&msg.className==='gameOverScreen')msg.style.top=`${Math.floor(oy+viewH*.54)}px`;
 else if(activeMessage?.mode==='board')msg.style.top=`${Math.floor(oy+viewH*(activeMessage.topRatio||.48))}px`;
 else msg.style.top='';
 if(!started){
  if(gameOverState)msg.innerHTML=buildGameOverHtmlFromState();
  else if(gameOverHtml)msg.innerHTML=gameOverHtml;
  else if(ATTRACT.active&&ATTRACT.phase==='scores')msg.innerHTML=buildAttractScoreboardHtml();
  else{
   const frontDoor=typeof currentWaitModeFrontDoor==='function'
    ? currentWaitModeFrontDoor()
    : typeof currentGamePackFrontDoor==='function'
    ? currentGamePackFrontDoor()
   : {
      title:'PLATINUM',
      subtitle:'SELECT A GAME',
      startPrompt:'PRESS <span class="k">ENTER</span> TO LAUNCH',
      featureLine:'',
      attractLine:'PLATFORM SHELL ONLINE   CHOOSE GAME ON THE LEFT',
      utilityLine:'<span class="k">F</span> FULLSCREEN   <span class="k">U</span> ULTRA SCALE   <span class="k">⚙</span> DEV TOOLS',
      noticeHint:'',
      pickerHint:'',
      quotePlaceholder:{kicker:'',text:'',attribution:''}
     };
   const showcaseMode=frontDoor.quoteSurface==='wait-mode-showcase';
   const featureLine=showcaseMode&&frontDoor.featureLine?`<span class="startFeature">${frontDoor.featureLine}</span>`:'';
   const noticeHint=showcaseMode&&frontDoor.noticeHint?`<span class="startNotice">${frontDoor.noticeHint}</span>`:'';
   const pickerHint=frontDoor.pickerHint?`<span class="startMeta startPickerHint">${frontDoor.pickerHint}</span>`:'';
   const quoteBlock=showcaseMode&&frontDoor.quotePlaceholder?.text
    ? `<span class="startQuoteWrap"><span class="startQuoteKicker">${frontDoor.quotePlaceholder.kicker||'SIGNAL'}</span><span class="startQuoteText">${frontDoor.quotePlaceholder.text}</span>${frontDoor.quotePlaceholder.attribution?`<span class="startQuoteAttribution">${frontDoor.quotePlaceholder.attribution}</span>`:''}</span>`
    : '';
   const missionBlock=showcaseMode?buildStartMissionHtml(frontDoor.attractMission):'';
	  const scoreAdvanceBlock=buildStartScoreAdvanceHtml(frontDoor.scoreAdvanceTable,frontDoor.scoreAdvancePresentation);
   const playerModeLine=typeof buildPlayerTwoStartHtml==='function'?buildPlayerTwoStartHtml():'';
   const accountLine=showcaseMode?`<span class="startMeta">${typeof buildStartAccountPrompt==='function'?buildStartAccountPrompt():'SIGN IN FOR VALIDATED SCORES'}</span>`:'';
   const utilityLine=showcaseMode?`<span class="startMeta">${frontDoor.utilityLine}</span>`:'';
   msg.innerHTML=`<span class="startTitle">${frontDoor.title}</span><span class="startSub">${frontDoor.subtitle}</span>${featureLine}<span class="startHelp">${frontDoor.startPrompt}</span>${playerModeLine}${quoteBlock}${missionBlock}${scoreAdvanceBlock}${accountLine}<span class="startMeta">${frontDoor.attractLine}</span>${utilityLine}${pickerHint}${noticeHint}`;
  }
 }
 else if(activeMessage)msg.innerHTML=activeMessage.html;
 else msg.textContent='';
}
