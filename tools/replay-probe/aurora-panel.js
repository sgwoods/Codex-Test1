'use strict';
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {launchHarnessBrowser}=require('../harness/browser-launch');
async function main(){
  const html=fs.readFileSync(process.argv[2]||'dist/dev/index.html','utf8');
  const browser=await launchHarnessBrowser();
  try{
    const rows=[];
    const url='http://127.0.0.1:8785/index.html';
    for(const persona of ['novice','advanced','expert','professional']){
      for(let seed=91001;seed<=91010;seed++){
        const page=await browser.newPage({serviceWorkers:'block'});
        await page.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:html}):r.abort());
        await page.goto(url);
        const result=await page.evaluate(({persona,seed})=>{
          const api=window.__galagaHarness__;
          api.start({persona,seed,stage:1,ships:3,challenge:false,autoVideo:false,controlledClock:true});
          api.advanceFor(900,{step:1/60,stopOnGameOver:true});
          const {score,stage,simT,started,lives}=api.snapshot();
          return {persona,seed,score,stage,simT,started,lives};
        },{persona,seed});
        rows.push(result);
        await page.close();
      }
    }
    console.log(JSON.stringify({browser:browser.version(),sha256:createHash('sha256').update(html).digest('hex'),rows},null,2));
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
