#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {withHarnessPage}=require('./browser-check-util');
const {createFrozenOutput}=require('./frozen-output');
const {inventory,digest,sourceIdentity}=require('../testing/run-evidence');

const [bundle,output,baselineFile]=process.argv.slice(2);
assert(bundle&&output,'Usage: node check-small-board-hud.js FROZEN_BUNDLE NEW_OUTPUT [BASELINE_SUMMARY]');
const {root,out}=createFrozenOutput(bundle,output),before=inventory(root);
const baseline=baselineFile?JSON.parse(fs.readFileSync(baselineFile)):null;
const derived=path.join(out,'derived-input');
fs.cpSync(root,derived,{recursive:true});
const originalBuild=JSON.parse(fs.readFileSync(path.join(root,'build-info.json')));
const htmlFile=path.join(derived,'index.html'),html=fs.readFileSync(htmlFile,'utf8');
const anchor='window.__galagaHarness__={';
assert.equal(html.split(anchor).length,2,'Expected unique harness attachment');
const hook=`const hudProbeAlienDraw=drawGalaxyGuardiansAlien;
drawGalaxyGuardiansAlien=function(...args){
 window.__hudProbeAlien=args[0].id;
 try{return hudProbeAlienDraw(...args);}finally{window.__hudProbeAlien=null;}
};
window.__hudFixture={state:()=>S,game:()=>currentGamePackKey(),layout:full=>{
 arcadeFullscreenAuto=0;
 if(full)enterArcadeFullscreenMode('hud-fixture',{requestBrowserFullscreen:false});
 else exitArcadeFullscreenMode('hud-fixture',{exitBrowser:false});
}};`;
fs.writeFileSync(htmlFile,html.replace(anchor,hook+anchor));
fs.writeFileSync(path.join(derived,'build-info.json'),JSON.stringify({...originalBuild,
 artifactLabel:originalBuild.label+'-derived-hud-fixture',derived:true,originalBuild,
 derivation:'Display-only state/layout accessor; actual HUD functions and CSS unmodified.'},null,2)+'\n');
const report={source:sourceIdentity(),originalBuild,inputHash:before.sha256,
 derivedInput:inventory(derived),methodHash:digest(fs.readFileSync(__filename)),
 helperHashes:Object.fromEntries(['./browser-check-util','./frozen-output','../testing/run-evidence'].map(p=>
  [p,digest(fs.readFileSync(require.resolve(p)))])),
 limitations:['Injected score/lane/auth display fixtures, not earned scores, natural turns, real authentication or full careers.',
 'Offline disposable contexts block network writes before boot. No score persistence commands are invoked.',
  'Guardians supports Watch but not Rival; its matrix covers human and Watch only.',
  'Desktop Chrome, cabinet and simulated fullscreen layout; no physical device or browser-native fullscreen qualification.',
  'Opening bounds union actual sprite fill rectangles; soft glow halos are excluded. Only the first second is qualified, not later dives or careers.'],cases:[],switchBack:[]};
const fixtures=[
 {name:'human-local-six',score:123456,signedIn:false},
 {name:'human-pilot-seven',score:1234567,signedIn:true},
 {name:'watch-six',score:123456,watch:true},
 {name:'watch-seven',score:1234567,watch:true},
 {name:'rival-p1-seven',score:1234567,turn:'p1'},
 {name:'rival-p2-six',score:123456,turn:'p2'},
 {name:'rival-p2-seven',score:1234567,turn:'p2'},
 {name:'rival-ready-seven',score:1234567,turn:'ready'},
 {name:'rival-done-seven',score:1234567,turn:'done'}
];
const viewports=[{width:320,height:568},{width:390,height:500},{width:844,height:390},{width:1100,height:1000}];
fs.copyFileSync(__filename,path.join(out,'method.js'));
const contains=(a,b)=>b.x>=a.x-.5&&b.y>=a.y-.5&&b.right<=a.right+.5&&b.bottom<=a.bottom+.5;
const overlap=(a,b)=>Math.min(a.right,b.right)>Math.max(a.x,b.x)+.5&&Math.min(a.bottom,b.bottom)>Math.max(a.y,b.y)+.5;
async function main(){
 try{
  for(const viewport of viewports)await withHarnessPage({root:derived,offline:true,skipStart:true,viewport},async({page,browser})=>{
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.evaluate(()=>window.__galagaHarness__.setControlledClock(true));
   for(const gameKey of ['aurora-galactica','galaxy-guardians-preview'])for(const full of [false,true])for(const fixture of fixtures){
    if(gameKey==='galaxy-guardians-preview'&&fixture.turn)continue;
    const name=`${viewport.width}x${viewport.height}-${gameKey}-${full?'fullscreen':'cabinet'}-${fixture.name}`;
    const row={name,viewport,gameKey,full,fixture,browser:browser.version(),passed:false};report.cases.push(row);
    try{
     row.geometry=await page.evaluate(({gameKey,full,fixture})=>{
      const h=window.__galagaHarness__;
      h.showFrontDoor();h.setControlledClock(true);
      h.setupPlayerTwoModeTest({signedIn:fixture.signedIn!==false,initials:'TST',email:'hud@example.invalid'});
      h.start({gameKey,seed:91001,stage:1,ships:3,autoVideo:false,controlledClock:true,
       playerTwo:!!fixture.turn,playerTwoPersona:'expert',persona:'',watchMode:!!fixture.watch,watchPersona:'expert'});
      const s=window.__hudFixture.state();
      s.score=fixture.score;s.best=fixture.score===123456?987654:9876543;
      s.commentaryT=0;s.commentaryTitle='';s.commentaryLines=[];
      s.watchMode=!!fixture.watch;s.watchPersona='expert';
      if(fixture.turn){
       if(!s.playerTwo?.enabled)throw Error('Requested Rival fixture was not initialized');
       s.playerTwo.activeTurn=fixture.turn;
       s.playerTwo.p1.score=fixture.score;s.playerTwo.humanScore=fixture.score;
       s.playerTwo.p2.score=fixture.score===123456?654321:7654321;
      }else s.playerTwo=null;
      window.__hudFixture.layout(full);
      const canvas=document.querySelector('#c'),context=canvas.getContext('2d');
      const fillText=context.fillText,fillRect=context.fillRect;
      let stageLabels=[],alienBounds={};
      context.fillRect=function(x,y,w,h){
       if(window.__hudProbeAlien){
        const transform=this.getTransform(),bounds=canvas.getBoundingClientRect();
        const points=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([x,y])=>transform.transformPoint({x,y}));
        const r={x:bounds.x+Math.min(...points.map(p=>p.x))*bounds.width/canvas.width,
         y:bounds.y+Math.min(...points.map(p=>p.y))*bounds.height/canvas.height,
         right:bounds.x+Math.max(...points.map(p=>p.x))*bounds.width/canvas.width,
         bottom:bounds.y+Math.max(...points.map(p=>p.y))*bounds.height/canvas.height};
        const old=alienBounds[window.__hudProbeAlien];
        alienBounds[window.__hudProbeAlien]=old?{x:Math.min(old.x,r.x),y:Math.min(old.y,r.y),right:Math.max(old.right,r.right),bottom:Math.max(old.bottom,r.bottom)}:r;
       }
       return fillRect.call(this,x,y,w,h);
      };
      context.fillText=function(text,x,y,...rest){
       if(/^STAGE \d+$/.test(text)){
        const metrics=this.measureText(text),transform=this.getTransform();
        const a=transform.transformPoint({x:x-metrics.actualBoundingBoxLeft,y:y-metrics.actualBoundingBoxAscent});
        const b=transform.transformPoint({x:x+metrics.actualBoundingBoxRight,y:y+metrics.actualBoundingBoxDescent});
        const bounds=canvas.getBoundingClientRect(),sx=bounds.width/canvas.width,sy=bounds.height/canvas.height;
        stageLabels.push({text,x:bounds.x+a.x*sx,y:bounds.y+a.y*sy,right:bounds.x+b.x*sx,bottom:bounds.y+b.y*sy});
       }
       return fillText.call(this,text,x,y,...rest);
      };
      const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
      try{
      h.redraw();
      const compact=document.querySelector('#hud').dataset.compact==='true';
      const stageCell=document.getElementById('hudStage');
      const ids=['left','center','right',...(stageCell&&!stageCell.hidden?['hudStage']:[])];
      const measured={board:rect(document.querySelector('#playfieldFrame')),hud:rect(document.querySelector('#hud')),compact,stageLabels,alienBounds,
       canvas:{width:document.querySelector('#c').width,height:document.querySelector('#c').height},
       cells:ids.map(id=>{
        const e=document.getElementById(id),style=getComputedStyle(e);
        return{id,rect:rect(e),text:e.textContent,display:style.display,visibility:style.visibility,
         clientWidth:e.clientWidth,scrollWidth:e.scrollWidth,
         spans:Array.from(e.querySelectorAll('.hudLabel,.hudValue'),span=>{
          const range=document.createRange();range.selectNodeContents(span);
          return {className:span.className,text:span.textContent,rect:rect(span),
           textRects:Array.from(range.getClientRects(),r=>({x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}))};
         })};
       }),game:window.__hudFixture.game(),
       score:s.score,humanScore:s.playerTwo?.p1?.score,rivalScore:s.playerTwo?.p2?.score};
      if(gameKey==='galaxy-guardians-preview'&&fixture.name==='human-local-six'){
       measured.openingFrames=[{tick:0,hud:measured.hud,stageLabels,alienBounds}];
       for(let tick=1;tick<=60;tick++){
        stageLabels=[];alienBounds={};h.advanceFor(1/60);
        measured.openingFrames.push({tick,hud:rect(document.querySelector('#hud')),stageLabels,alienBounds});
       }
       measured.screenshotAtSimSeconds=1;
      }
      return measured;
      }finally{context.fillText=fillText;context.fillRect=fillRect;}
     },{gameKey,full,fixture});
     // Save each fixture, including failing ones, before assertions.
     await page.screenshot({path:path.join(out,name+'.png')});
     const g=row.geometry;
     assert.equal(g.game,gameKey);
     const old=baseline?.cases.find(c=>c.name===name)?.geometry;
     if(baseline)assert(old,'Missing baseline case');
     if(old){assert.deepEqual(g.board,old.board,'Board geometry changed');assert.deepEqual(g.canvas,old.canvas,'Canvas geometry changed');}
     assert(contains(g.board,g.hud),'HUD outside board');
     assert.equal(g.cells[0].spans[1].text,String(fixture.score));
     assert.equal(g.cells[1].spans[1].text,fixture.score===123456?'987654':'9876543');
     const right=g.cells[2];
     assert.equal(right.spans[0].text,fixture.turn?'2UP'+(fixture.turn==='p2'?' PLAY':fixture.turn==='ready'?' READY':''):fixture.watch?'WATCH':'PILOT');
     assert.equal(right.spans[1].text,fixture.turn?(fixture.score===123456?'654321':'7654321'):fixture.watch?'EXP':fixture.signedIn===false?'---':'TST');
     for(const cell of g.cells){
      assert(cell.display!=='none'&&cell.visibility!=='hidden'&&cell.rect.width>0,`${cell.id} hidden`);
      assert(cell.scrollWidth<=cell.clientWidth,`${cell.id} clipped`);
      assert(contains(g.hud,cell.rect),`${cell.id} outside HUD`);
      for(const span of cell.spans){
       assert(span.textRects.length,`${cell.id} text absent`);
       for(const r of span.textRects)assert(contains(cell.rect,r),`${cell.id}/${span.text} outside cell`);
      }
     }
     for(let i=0;i<g.cells.length;i++)for(let j=i+1;j<g.cells.length;j++)assert(!overlap(g.cells[i].rect,g.cells[j].rect),'HUD cells overlap');
     if(gameKey==='galaxy-guardians-preview'){
      assert.equal(g.stageLabels.length,g.compact?0:1,'Incorrect canvas stage caption count');
      if(g.compact){assert.equal(g.cells[3]?.spans[0].text,'STAGE');assert.equal(g.cells[3]?.spans[1].text,'01');}
      for(const label of g.stageLabels){
       assert(contains(g.board,label),'Stage caption outside board');
       for(const cell of g.cells)for(const span of cell.spans)for(const r of span.textRects)
        assert(!overlap(label,r),'Guardians stage caption overlaps shared HUD text');
      }
      for(const [id,alien] of Object.entries(g.alienBounds)){
       for(const label of g.stageLabels)assert(!overlap(label,alien),`Stage caption overlaps opening alien ${id}`);
       for(const cell of g.cells)for(const span of cell.spans)for(const r of span.textRects)
        assert(!overlap(r,alien),`HUD text overlaps opening alien ${id}`);
      }
      for(const frame of g.openingFrames||[]){
       assert.equal(Object.keys(frame.alienBounds).length,38,'Opening fixture must retain all38 enemies');
       for(const [id,alien] of Object.entries(frame.alienBounds)){
        if(g.compact)assert(!overlap(frame.hud,alien),`Reserved HUD band overlaps ${id} at opening tick ${frame.tick}`);
        for(const label of frame.stageLabels)assert(!overlap(label,alien),`Canvas stage overlaps ${id} at opening tick ${frame.tick}`);
       }
      }
     }
     assert.deepEqual(errors,[]);row.passed=true;
    }catch(error){row.error=String(error.stack||error);}
   }
   const returned={viewport,passed:false};report.switchBack.push(returned);
   returned.geometry=await page.evaluate(()=>{
    const h=window.__galagaHarness__;h.showFrontDoor();
    h.start({gameKey:'aurora-galactica',seed:91001,autoVideo:false,controlledClock:true,playerTwo:false});
    window.__hudFixture.layout(false);h.redraw();
    const stage=document.getElementById('hudStage'),r=document.querySelector('#playfieldFrame').getBoundingClientRect();
    return{stageHidden:!stage||stage.hidden,game:window.__hudFixture.game(),
     board:{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
   });
   assert(returned.geometry.stageHidden,'Guardians STAGE remained visible after returning to Aurora');
   assert.equal(returned.geometry.game,'aurora-galactica');
   const prior=report.cases.find(c=>c.viewport.width===viewport.width&&c.gameKey==='aurora-galactica'&&!c.full);
   assert.deepEqual(returned.geometry.board,prior.geometry.board,'Board changed after returning to Aurora');
   await page.screenshot({path:path.join(out,`${viewport.width}x${viewport.height}-return-aurora.png`)});
   assert.deepEqual(errors,[]);returned.passed=true;
  });
 }catch(error){report.error=String(error.stack||error);throw error;
 }finally{
  report.inputUnchanged=inventory(root).sha256===before.sha256;
  report.derivedInputUnchanged=inventory(derived).sha256===report.derivedInput.sha256;
  report.passed=!report.error&&report.cases.length===104&&report.cases.every(c=>c.passed)
   &&report.switchBack.length===4&&report.switchBack.every(c=>c.passed)&&report.inputUnchanged&&report.derivedInputUnchanged;
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
 console.log(JSON.stringify({out,passed:report.passed,cases:report.cases.length,failed:report.cases.filter(c=>!c.passed).map(c=>({name:c.name,error:c.error?.split('\n')[0]}))}));
 if(!report.passed)process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1;});
