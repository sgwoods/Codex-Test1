// Exercise the actual release artifact without network, credentials or mail handlers.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {launchHarnessBrowser}=require('./browser-launch');
const inbox='platinumarcade1981@gmail.com';
async function check(html){
  assert.ok(html.includes("const FEEDBACK_EMAIL='"+inbox+"';"),'Missing approved feedback mailbox');
  const approved='997d4106-ddff-4e34-abad-6051be4d0965';
  assert.ok(html.includes("const WEB3FORMS_ACCESS_KEY='"+approved+"';"),'Missing or unapproved Platinum form');
  const browser=await launchHarnessBrowser();
  try{
    const page=await browser.newPage({serviceWorkers:'block'});
    page.setDefaultTimeout(5000);
    const url='http://127.0.0.1:8785/index.html';
    const posts=[];
    await page.route('**/*',r=>{
      if(r.request().method()==='POST'){
        const q=r.request();
        posts.push(q);
        if(q.url()==='https://api.web3forms.com/submit'){
          return r.fulfill({status:200,headers:{'access-control-allow-origin':'*'},
            json:{success:posts.length===2}});
        }
      }
      return r.request().url()===url?r.fulfill({contentType:'text/html',body:html}):r.abort();
    });
    await page.addInitScript(()=>{
      window.__platinumOpenMailFallbackOverride=(_subject,_lines,uri)=>{window.draft=uri};
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}});
    });
    await page.goto(url,{waitUntil:'domcontentloaded'});
    const open=()=>page.locator('#feedbackDockBtn').click();
    await open();
    await page.fill('#fbSummary','Release probe');
    await page.fill('#fbDescription','Reproduce on stage one');
    await page.reload({waitUntil:'domcontentloaded'});
    await open();
    assert.equal(await page.inputValue('#fbDescription'),'Reproduce on stage one');
    assert.ok((await page.innerText('#fbDestination')).includes(inbox));
    await page.evaluate(()=>history.replaceState(null,'','?code=private-test#token=private-test'));
    await page.click('#fbDelivery');
    await page.waitForFunction(()=>!!window.draft);
    assert.equal(posts.length,1);
    assert.equal(posts[0].url(),'https://api.web3forms.com/submit');
    const body=posts[0].postData();
    assert.ok(body.includes(approved)&&body.includes('Release probe')&&!body.includes('private-test'));
    assert.match(await page.innerText('#feedbackStatus'),/not sent/i);
    const draft=new URL(await page.evaluate(()=>window.draft));
    assert.equal(draft.protocol,'mailto:');
    assert.equal(draft.pathname,inbox);
    assert.equal(draft.searchParams.get('subject'),'[Bug Report] Release probe');
    assert.equal(draft.searchParams.get('body'),'Reproduce on stage one');
    assert.doesNotMatch(draft.href,/private-test/);
    await page.click('#fbCopy');
    const copied=await page.evaluate(()=>window.copied);
    assert.match(copied,/Reproduce on stage one/);
    assert.doesNotMatch(copied,/private-test/);
    assert.equal(posts.length,1,'Copy must not send a report');
    await page.click('#fbDelivery');
    await page.waitForFunction(()=>document.querySelector('#feedbackStatus').textContent==='Feedback sent.');
    assert.equal(posts.length,2);
    assert.equal(await page.inputValue('#fbDescription'),'');
    console.log('Packaged feedback: approved route, reload, rejection, draft, copy and retry passed');
  }finally{await browser.close();}
}
if(require.main===module)check(fs.readFileSync(process.argv[2],'utf8')).catch(e=>{
  console.error('Feedback release blocked:',e.message);
  process.exitCode=1;
});
module.exports={check};
