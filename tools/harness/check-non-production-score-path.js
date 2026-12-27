#!/usr/bin/env node
const fs = require('fs');
const http = require('http');
const path = require('path');
const { launchHarnessBrowser } = require('./browser-launch');
const { DIST_DEV } = require('../build/paths');
const { listenHarness, closeHarness, localUrl } = require('../dev/harness-server');

const APP_ROOT = DIST_DEV;

function fail(message, payload){
  console.error(message);
  if(payload) console.error(JSON.stringify(payload, null, 2));
  throw new Error(message);
}

function mime(file){
  if(file.endsWith('.html')) return 'text/html; charset=utf-8';
  if(file.endsWith('.js')) return 'application/javascript; charset=utf-8';
  if(file.endsWith('.json')) return 'application/json; charset=utf-8';
  if(file.endsWith('.png')) return 'image/png';
  if(file.endsWith('.webm')) return 'video/webm';
  if(file.endsWith('.css')) return 'text/css; charset=utf-8';
  return 'application/octet-stream';
}

function serve(root = APP_ROOT){
  const server = http.createServer((req, res) => {
    const clean = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = clean === '/' ? '/index.html' : clean;
    const file = path.resolve(root, '.' + rel);
    if(!file.startsWith(root)) return res.writeHead(403).end('forbidden');
    fs.readFile(file, (err, data) => {
      if(err) return res.writeHead(404).end('not found');
      res.writeHead(200, { 'content-type': mime(file), 'cache-control': 'no-store' });
      res.end(data);
    });
  });
  return listenHarness(server, {root});
}

async function main(){
  if(!fs.existsSync(path.join(APP_ROOT, 'index.html'))){
    throw new Error(`Built app not found at ${APP_ROOT}. Run "npm run build" first.`);
  }

  const { server, port } = await serve(APP_ROOT);
  let browser, primaryError;
  try{
    browser = await launchHarnessBrowser();
    const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 1800 } });
    const page = await context.newPage();
    await page.goto(localUrl(port, '/index.html', { browser: true }), { waitUntil: 'networkidle' });
    await page.waitForFunction(() => {
      const status = document.getElementById('leaderboardStatus')?.textContent || '';
      const summary = document.getElementById('accountSummary')?.textContent || '';
      return /read-only|fallback|local/i.test(status) && !!summary;
    }, { timeout: 4000 });

    const result = await page.evaluate(() => {
      const mineBtn = document.querySelector('#leaderboardViewButtons button[data-view="mine"]');
      return {
        releaseChannel: document.getElementById('buildStampChannel')?.textContent || '',
        status: document.getElementById('leaderboardStatus')?.textContent || '',
        accountSummary: document.getElementById('accountSummary')?.textContent || '',
        signupDisabled: !!document.getElementById('accountSignupBtn')?.disabled,
        loginDisabled: !!document.getElementById('accountLoginBtn')?.disabled,
        mineDisabled: !!mineBtn?.disabled,
        buildContainsSubmitBlockText: document.documentElement.innerHTML.includes('production submit disabled in this lane'),
        buildContainsReadOnlyText: document.documentElement.innerHTML.includes('Production scores mirrored read-only')
      };
    });

    if(/production$/i.test(String(result.releaseChannel || '').trim())){
      fail('non-production score-path check ran against a production lane', result);
    }
    if(!/read-only/i.test(result.status)){
      fail('non-production leaderboard did not advertise a read-only data path', result);
    }
    const explainedTestPilot = /test pilot lane active|local aurora galactica score path is available now/i.test(result.accountSummary);
    if(!explainedTestPilot){
      fail('non-production account panel did not expose the configured test-pilot login path', result);
    }
    if(result.signupDisabled || result.loginDisabled || !result.mineDisabled){
      fail('test-pilot non-production lane should allow account auth while keeping personal-score view disabled until sign-in', result);
    }
    if(!result.buildContainsSubmitBlockText || !result.buildContainsReadOnlyText){
      fail('built non-production lane no longer contains the expected submit-block or read-only messaging', result);
    }

    console.log(JSON.stringify({ ok: true, ...result }, null, 2));
    await context.close();
  } catch(error){ primaryError = error; throw error; }
  finally { await closeHarness(browser, server, primaryError); }
}

main().catch(err => fail(err && err.stack || String(err)));
