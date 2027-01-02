'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {launchHarnessBrowser}=require('../harness/browser-launch');

async function main(){
  const html=fs.readFileSync(process.argv[2]||'dist/dev/index.html','utf8');
  const browser=await launchHarnessBrowser();
  try{
    const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1100,height:900}});
    const url='http://127.0.0.1:8785/index.html';
    await page.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:html}):r.abort());
    await page.goto(url);
    const state=()=>page.evaluate(()=>window.__galagaHarness__.snapshot());
    const pause=page.locator('#pauseToggleBtn');
    await page.locator('#c').focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>window.__galagaHarness__.state().started && window.__galagaHarness__.state().simT>3,null,{timeout:9000});
    assert.equal((await state()).gameKey,'aurora-galactica');
    if(await page.evaluate(()=>window.__platinumFullscreen.state().active)){
      await page.keyboard.press('p');
      assert((await state()).paused);
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>!window.__platinumFullscreen.state().active);
      await page.keyboard.press('p');
      assert(!(await state()).paused);
      console.log('fullscreen P and Escape passed');
    }
    for(const key of ['click','Enter','p']){
      if(key==='Enter')await pause.focus();
      if(key==='click') await pause.click({timeout:2500});
      else await page.keyboard.press(key);
      const before=await state();
      assert(before.paused);
      assert.equal(await pause.getAttribute('aria-pressed'),'true');
      assert.equal(await page.evaluate(()=>document.activeElement.id),key==='click'?'c':'pauseToggleBtn');
      await page.waitForTimeout(350);
      const after=await state();
      assert.equal(after.simT,before.simT);
      assert.equal(after.player.x,before.player.x);
      if(key==='click')await pause.click();
      else await page.keyboard.press(key);
      await page.waitForFunction(t=>window.__galagaHarness__.state().simT>t,before.simT,{timeout:2000});
      assert.equal(await pause.getAttribute('aria-pressed'),'false');
      console.log(key,'pause/focus/resume passed');
    }
    const x=(await state()).player.x;
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(x=>window.__galagaHarness__.snapshot().player.x<x-8,x,{timeout:2000});
    await page.keyboard.up('ArrowLeft');
    console.log('movement recovered',browser.version(),createHash('sha256').update(html).digest('hex'));
  }finally{await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
