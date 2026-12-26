#!/usr/bin/env node
// Regenerate documentation from archived measurements; never run or tune gameplay.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'reference-artifacts/analyses/persona-score-history');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const sources = [];
function read(file) {
  const bytes = fs.readFileSync(path.join(root, file));
  sources.push({file, sha256: sha(bytes)});
  return JSON.parse(bytes);
}
const old = read('reference-artifacts/analyses/persona-calibration-oct18/runs.json');
const provenance = read('reference-artifacts/analyses/persona-calibration-oct18/provenance.json');
const later = read('reference-artifacts/analyses/persona-calibration-oct20/aurora-fresh-distribution.json');
const hazards = read('reference-artifacts/analyses/persona-calibration-oct20/hazard-arbitration.json');
const outcomes = read('reference-artifacts/analyses/persona-score-history/hazard-outcomes.json');
for(const [key,p] of Object.entries(hazards)){
  if(outcomes[key].sha256!==p.rawHash)throw Error('Outcome provenance mismatch');
  for(const r of p.rows){
    const match=outcomes[key].rows.find(o=>o.seed===r.seed&&o.persona===r.persona);
    if(!match||match.score!==r.score||typeof match.gameOver!=='boolean')throw Error('Outcome mismatch');
    r.outcome=match.gameOver?'game-over':'time-limit';
  }
}
const guardians = read('reference-artifacts/analyses/persona-calibration-oct18/stage3-ladder-receipt.json');
const joint = read('reference-artifacts/analyses/persona-calibration-oct20/stage2-joint-fresh.json');
const matched = read('reference-artifacts/analyses/persona-calibration-oct20/stage2-matched-baseline.json');
const lookahead = read('reference-artifacts/analyses/persona-calibration-oct20/lookahead-trial/results.json');
const rescueRoot='reference-artifacts/analyses/persona-calibration-oct20/capture-rescue/';
const rescueMatched=read(rescueRoot+'rescue-matched/results.json');
const rescueFresh=read(rescueRoot+'rescue-fresh/results.json');
const rescueLadder=read(rescueRoot+'integrated-ladder/results.json');
const rescueBaseline=read(rescueRoot+'ladder-baseline/results.json');
const safety=read('reference-artifacts/analyses/persona-calibration-oct22/safety-qualification/results.json');
const expertVeto=read('reference-artifacts/analyses/persona-calibration-oct29/expert-body-veto.json');
const currentBuild=read('reference-artifacts/analyses/persona-calibration-oct30/current-build.json');
const novemberBuild=read('reference-artifacts/analyses/persona-calibration-nov01/current-build.json');
const inertiaPanels=['inertia-a2','inertia-a3','inertia-a6','inertia-a7','inertia-a8'].map(name=>read(`reference-artifacts/analyses/persona-calibration-nov01/${name}.json`));
for(const p of inertiaPanels)if(p.verifiedRows!==100||p.rows.length!==100||p.naturalRepeatObservations!==0)
  throw Error('Inertia history requires100 verified careers, without smoke/natural repeats');
if(novemberBuild.verifiedRows!==100 || novemberBuild.rows.length!==100 || novemberBuild.naturalRepeatObservations!==0)
  throw Error('Nov 1 requires the verified 100-row qualification export, without natural repeats');
const normalize = r => ({persona:r.persona, seed:r.seed, score:r.score, stage:r.stage,
  outcome:r.outcome || (typeof r.latest?.gameOver === 'boolean' ? (r.latest.gameOver ? 'game-over':'time-limit') : 'unknown')});
const versions = [
  ...inertiaPanels.flatMap((p,i)=>[['a','matched','control'],['b','matched','candidate'],['c','reserved','control'],['d','reserved','candidate']].map(([suffix,panel,arm])=>({
    id:`A${11+i}${suffix}`,game:'aurora',label:`Nov 1-2 | ${['A2 inertia','A3 Expert prediction','A6 shared prediction','A7 capture budget','A8 capture approach'][i]} | ${panel} ${arm} (${arm==='control'?'CONTROL':p.passed?'PRIVATE':'REJECTED'})`,
    identity:p[arm+'IndexSha256'],method:'Hash-bound offline browser Watch',seeds:panel==='matched'?'91001-91010':'93001-93010',
    rows:p.rows.filter(r=>r.panel===panel&&r.arm===arm).map(normalize)
  }))),
  ...[['A10a','matched','control'],['A10b','matched','candidate'],['A10c','reserved','control'],['A10d','reserved','candidate']].map(([id,panel,arm])=>({
    id,game:'aurora',label:`Nov 1 | build1257 / ${novemberBuild.sourceCommit.slice(0,8)} ${panel} ${arm}${arm==='candidate'?' (LOCAL / UNSHIPPED)':''}`,
    identity:novemberBuild[arm+'IndexSha256'],method:'Hash-bound snapshot browser Watch',seeds:panel==='matched'?'91001-91010':'93001-93010',
    rows:novemberBuild.rows.filter(r=>r.panel===panel&&r.arm===arm).map(normalize)
  })),
  ...[['A9a','matched','control'],['A9b','matched','candidate'],['A9c','reserved','control'],['A9d','reserved','candidate']].map(([id,panel,arm])=>({
    id,game:'aurora',label:`Oct 30 | build1256 / ${currentBuild.sourceCommit.slice(0,8)} ${panel} ${arm}${arm==='candidate'?' (UNSHIPPED)':''}`,
    identity:currentBuild[arm+'IndexSha256'],method:'Hash-bound snapshot browser Watch',seeds:panel==='matched'?'91001-91010':'93001-93010',
    rows:currentBuild.rows.filter(r=>r.panel===panel&&r.arm===arm).map(normalize)
  })),
  ...[['A6e','matched','control'],['A8a','matched','candidate'],['A6f','reserved','control'],['A8b','reserved','candidate']].map(([id,panel,policy])=>({
    id,game:'aurora',label:`Oct 29 | Expert ${panel} ${policy} (${policy==='control'?'historical replay':expertVeto.passed?'qualified experiment; UNSHIPPED':'REJECTED'})`,
    identity:expertVeto[policy+'IndexSha256'],method:'Historical browser Watch',seeds:panel==='matched'?'91001-91010':'93001-93010',
    rows:expertVeto.rows.filter(r=>r.panel===panel&&r.policy===policy).map(normalize)
  })),
  ...[['A6d','baseline','retained control recheck'],['A7','candidate','conflict repair (REJECTED)']].map(([id,policy,label])=>({id,game:'aurora',label:'Oct 22 | '+label,identity:safety[policy==='baseline'?'baselineHash':'candidateHash'],method:'Browser Watch',seeds:'89001-89010',rows:safety.rows.filter(r=>r.policy===policy).map(normalize)})),
  {id:'A1',game:'aurora',label:'Oct 18 | opening repair',identity:provenance.hashes['src/js/05-player-flow.js'],method:'Browser Watch',seeds:'72001-72010',rows:old.filter(r=>r.game==='aurora').map(normalize)},
  {id:'A2',game:'aurora',label:'Oct 20 | later-stage policy',identity:later.sourceHash,method:'Browser Watch',seeds:'87001-87010',rows:later.rows.map(normalize)},
  ...Object.entries(hazards).map(([key,p],i)=>({id:i?'A3b':'A3a',game:'aurora',label:i?'Oct 20 | hazard policy, new seeds':'Oct 20 | hazard policy, paired seeds',identity:p.sourceHash,method:'Browser Watch',seeds:i?'88001-88010':'87001-87010',rows:p.rows.map(normalize)})),
  {id:'A3c',game:'aurora',label:'Oct 20 | retained hazard policy, matched baseline',identity:matched.sourceHash,method:'Browser Watch',seeds:'89001-89010',rows:matched.rows.map(normalize)},
  {id:'A4',game:'aurora',label:'Oct 20 | Stage 2 joint policy (REJECTED)',identity:joint.sourceHash,method:'Browser Watch',seeds:'89001-89010',rows:joint.rows.map(normalize)},
  {id:'A5',game:'aurora',label:'Oct 20 | two-step motion lookahead (REJECTED)',identity:lookahead.sourceHash,method:'Browser Watch',seeds:'89001-89010',rows:lookahead.rows.map(normalize)},
  ...[['A6a','rescue-aware keeper, matched','89001-89010',rescueMatched],['A6b','rescue-aware keeper, fresh','90001-90010',rescueFresh],['A6c','integrated skill ladder, fresh','91001-91010',rescueLadder],['A3d','old policy control for A6c','91001-91010',rescueBaseline]].map(([id,label,seeds,p])=>({id,game:'aurora',label:'Oct 20 | '+label,identity:p.sourceHash,method:'Browser Watch',seeds,rows:p.rows.map(normalize)})),
  {id:'G1',game:'guardians',label:'Oct 18 | opening repair',identity:provenance.hashes['src/js/13-galaxy-guardians-gameplay-adapter.js'],method:'Browser Watch',seeds:'72001-72010',rows:old.filter(r=>r.game==='guardians').map(normalize)},
  {id:'G2',game:'guardians',label:'Oct 19 | Expert pursuit extension',identity:'See stage3-ladder-receipt.json and STAGE3-AND-LADDER.md',method:'Runtime VM; one browser cross-check',seeds:'84001-84010',rows:guardians.heldout.runs.map(r=>({...normalize(r),persona:'expert',outcome:r.gameOver?'game-over':'time-limit'}))}
];
const names = {novice:'Beginner',advanced:'Intermediate',expert:'Expert',professional:'Professional'};
const colors = {novice:'#657585',advanced:'#087f8c',expert:'#7652aa',professional:'#c24743'};
const median = a => {const b=[...a].sort((x,y)=>x-y);return (b[(b.length-1)>>1]+b[b.length>>1])/2;};
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
function chart(game,ids=null) {
  const panels=versions.filter(v=>v.game===game&&(!ids||ids.includes(v.id)));
  const floor=game==='aurora'?400000:20000,unit=game==='aurora'?100000:5000;
  const max=Math.max(floor,Math.ceil(Math.max(0,...panels.flatMap(v=>v.rows.map(r=>r.score)))/unit)*unit);
  const width=1400,height=170+panels.length*260;
  let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"><title>${game} persona score distributions</title><rect width="100%" height="100%" fill="#ffffff"/><style>text{font-family:Arial,sans-serif;fill:#20252b;font-size:17px}.small{font-size:14px;fill:#52616b}.title{font-size:29px;font-weight:bold}.heading{font-size:20px;font-weight:bold}</style>`;
  const text=(x,y,s,cls='')=>`<text x="${x}" y="${y}" class="${cls}">${esc(s)}</text>`;
  svg+=text(36,42,`${game==='aurora'?'Aurora':'Guardians'} | Persona score history`,'title');
  svg+=text(36,72,'One point per run; black bar = median. Filled circle = game over; triangle = time limit; hollow circle = outcome unavailable.','small');
  svg+=text(36,96,'Stage 1 / three ships / 900-second budget. Local policy snapshots, not released versions. Different seed panels are not paired.','small');
  panels.forEach((v,i)=>{
    const top=126+i*260,left=225,right=1125,scale=s=>left+s/max*(right-left);
    svg+=text(36,top,`${v.id}  ${v.label}`,'heading');
    svg+=text(36,top+23,`${v.method} | seeds ${v.seeds} | ${v.id==='G2'?'source hash not recorded in receipt':`source ${v.identity.slice(0,12)}`}`,'small');
    for(let t=0;t<=max;t+=max/4){const x=scale(t);svg+=`<path d="M${x} ${top+36}V${top+203}" stroke="#e0e4e8"/>`;svg+=text(x-12,top+224,`${t/1000}k`,'small');}
    Object.keys(names).forEach((p,j)=>{
      const y=top+57+j*43,rows=v.rows.filter(r=>r.persona===p).sort((a,b)=>a.seed-b.seed);
      svg+=text(36,y+5,names[p]);
      if(!rows.length){svg+=text(left+12,y+5,'Not tested in this snapshot','small');return;}
      if(game==='aurora'&&(p==='expert'||p==='professional')){
        const x=scale(p==='expert'?75000:150000);svg+=`<path d="M${x} ${y-17}V${y+17}" stroke="#a2aab1" stroke-dasharray="3 3"/>`;
      }
      rows.forEach((r,k)=>{const x=scale(r.score),yy=y+((k%5)-2)*4;
        const tip=`${names[p]} seed ${r.seed}: ${r.score} points, stage ${r.stage}, ${r.outcome}`;
        svg+=r.outcome==='time-limit'?`<path d="M${x} ${yy-6}l-6 11h12z" fill="${colors[p]}"><title>${tip}</title></path>`:`<circle cx="${x}" cy="${yy}" r="5" fill="${r.outcome==='unknown'?'white':colors[p]}" stroke="${colors[p]}" stroke-width="2"><title>${tip}</title></circle>`;
      });
      const m=median(rows.map(r=>r.score)),x=scale(m);
      svg+=`<path d="M${x} ${y-16}V${y+16}" stroke="#111111" stroke-width="3"/>`;
      svg+=text(1150,y+5,`${m.toLocaleString('en-US')} | n=${rows.length}`,'small');
    });
  });
  svg+=text(36,height-15,game==='aurora'?'Dashed marks: Expert 75k and Professional 150k targets. Censored scores are lower bounds, not final career scores.':'Guardians uses its own score scale. Later Expert data do not establish the current ranking of the other personas.','small');
  return svg+'</svg>';
}
function expertComparison(){
  const width=1400,height=630,left=220,right=1080,scale=score=>left+score/400000*(right-left);
  const text=(x,y,s,cls='')=>`<text x="${x}" y="${y}" class="${cls}">${esc(s)}</text>`;
  let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"><title>Expert body-veto experiment, matched and reserved score distributions</title><rect width="100%" height="100%" fill="white"/><style>text{font-family:Arial,sans-serif;fill:#20252b;font-size:18px}.title{font-size:28px;font-weight:bold}.heading{font-size:21px;font-weight:bold}.small{font-size:16px;fill:#52616b}</style>`;
  svg+=text(36,44,'Expert safety candidate | Full-game score distributions','title');
  svg+=text(36,76,'Historical build 1210; one frozen policy change. Experimental, not integrated or released.','small');
  svg+=text(36,103,'Each point is a run. Circle = game over; triangle = budget-censored. Black bar = median. Lines connect matched seeds.','small');
  for(const [i,panel]of['matched','reserved'].entries()){
    const top=150+i*220;
    svg+=text(36,top,`${panel==='matched'?'Matched 91001-91010':'Reserved 93001-93010'} | ${expertVeto.panels[panel].pass?'frozen gate passed':'frozen gate failed'}`,'heading');
    for(let n=0;n<=400000;n+=100000){const x=scale(n);svg+=`<path d="M${x} ${top+24}V${top+145}" stroke="#e0e4e8"/>`;svg+=text(x-14,top+170,`${n/1000}k`,'small');}
    svg+=`<path d="M${scale(75000)} ${top+24}V${top+145}" stroke="#a2aab1" stroke-dasharray="4 4"/>`;
    const rows=expertVeto.rows.filter(r=>r.panel===panel);
    for(const r of rows.filter(r=>r.policy==='control')){
      const b=rows.find(b=>b.policy==='candidate'&&b.seed===r.seed),j=(r.seed%10-4.5)*2;
      svg+=`<path d="M${scale(r.score)} ${top+55+j}L${scale(b.score)} ${top+120+j}" stroke="#d2dae0"/>`;
    }
    for(const [j,policy]of['control','candidate'].entries()){
      const y=top+55+j*65,color=j?'#087f8c':'#657585',summary=expertVeto.panels[panel][policy];
      svg+=text(36,y+6,j?'Candidate':'Control');
      for(const r of rows.filter(r=>r.policy===policy)){
        const x=scale(r.score),yy=y+(r.seed%10-4.5)*2,tip=`Seed ${r.seed}: ${r.score}, Stage ${r.stage}, ${r.outcome}`;
        svg+=r.outcome==='time-limit'?`<path d="M${x} ${yy-7}l-7 13h14z" fill="${color}"><title>${tip}</title></path>`:`<circle cx="${x}" cy="${yy}" r="6" fill="${color}"><title>${tip}</title></circle>`;
      }
      svg+=`<path d="M${scale(summary.median)} ${y-19}V${y+19}" stroke="#111" stroke-width="3"/>`;
      svg+=text(1110,y,`Median ${summary.median.toLocaleString('en-US')}`,'small');
      svg+=text(1110,y+24,`${summary.reached75k}/10 at 75k; ${summary.destroyedShips} destructions`,'small');
    }
  }
  svg+=text(36,595,'900-second update budget; censored scores are lower bounds. Other personas not retested in these panels.','small');
  svg+=text(36,619,'Reserved median is unchanged; one reserved seed regresses. No human-actuator or live-browser mode-equivalence claim.','small');
  return svg+'</svg>';
}
for(const v of versions){
  const keys=new Set();
  for(const r of v.rows){if(!Number.isFinite(r.score)||r.score<0||keys.has(`${r.persona}/${r.seed}`))throw Error(`Invalid run ${v.id}`);keys.add(`${r.persona}/${r.seed}`);}
  for(const p of new Set(v.rows.map(r=>r.persona)))if(v.rows.filter(r=>r.persona===p).length!==10)throw Error(`Expected 10 runs: ${v.id}/${p}`);
}
// Preserve all510 prior observations and27 panel identities byte-for-byte in JSON form.
if(versions.length!==47 || versions.reduce((n,v)=>n+v.rows.length,0)!==1010 ||
  sha(JSON.stringify(versions.filter(v=>!/^A1[12345][a-d]$/.test(v.id))))!==
    '00be70a162cfc7f8e83e7152d96bb2b00980abca30f83ddb5c7ba5e0f6049683')
  throw Error('Expected append-only history:47 panels/1010 observations, prior27 unchanged');
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'history.json'),JSON.stringify({schemaVersion:1,sources,versions},null,2)+'\n');
for(const game of ['aurora','guardians'])fs.writeFileSync(path.join(out,`${game}-score-history.svg`),chart(game));
fs.writeFileSync(path.join(out,'aurora-current-ladder.svg'),chart('aurora',['A6c','A3d']));
fs.writeFileSync(path.join(out,'aurora-safety-comparison.svg'),chart('aurora',['A6d','A7']));
fs.writeFileSync(path.join(out,'aurora-expert-veto-comparison.svg'),expertComparison());
fs.writeFileSync(path.join(out,'aurora-current-build-comparison.svg'),chart('aurora',['A10a','A10b']));
fs.writeFileSync(path.join(out,'aurora-inertia-comparison.svg'),chart('aurora',['A11a','A11b','A12a','A12b']));
fs.writeFileSync(path.join(out,'aurora-shared-prediction-comparison.svg'),chart('aurora',['A13a','A13b']));
fs.writeFileSync(path.join(out,'aurora-capture-budget-comparison.svg'),chart('aurora',['A14a','A14b','A14c','A14d']));
fs.writeFileSync(path.join(out,'aurora-capture-approach-comparison.svg'),chart('aurora',['A15a','A15b','A15c','A15d']));
console.log(`Validated ${versions.length} panels, ${versions.reduce((n,v)=>n+v.rows.length,0)} observed runs; generated history.json and SVG charts.`);
