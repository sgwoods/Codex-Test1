const fs = require('node:fs');
const path = require('node:path');
const { DIST_DEV } = require('../build/paths');

// No listener, live inbox or Supabase connection, even with a configured build.
async function open(page, configured=true){
  const html = fs.readFileSync(path.join(DIST_DEV,'index.html'),'utf8')
    .replace(/const WEB3FORMS_ACCESS_KEY='[^']*'/, "const WEB3FORMS_ACCESS_KEY='"+(configured?'fixture':'')+"'")
    .replace(/const FEEDBACK_EMAIL='[^']*'/, "const FEEDBACK_EMAIL='"+(configured?'test@example.invalid':'')+"'");
  const url = 'http://127.0.0.1:8785/index.html';
  await page.route('**/*',route=>route.request().url()===url
    ? route.fulfill({contentType:'text/html',body:html}) : route.abort());
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__galagaHarness__ && document.getElementById('feedbackDockBtn'),null,{timeout:5000});
}
module.exports = {open};
