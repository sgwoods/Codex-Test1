const fs = require('fs');
const http = require('http');
const path = require('path');
const { execFileSync } = require('child_process');
const { DIST_DEV } = require('../build/paths');
const { SYSTEM_CHROME, launchHarnessBrowser } = require('./browser-launch');
const { LOCAL_BIND_HOST, localUrl } = require('../dev/local-host-config');

const ROOT = path.resolve(__dirname, '..', '..');
const APP_ROOT = DIST_DEV;
const CHROME = SYSTEM_CHROME;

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
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, LOCAL_BIND_HOST, () => resolve({ server, port: server.address().port }));
  });
}

function sleep(ms){
  return new Promise(resolve => setTimeout(resolve, ms));
}

function gitHeadCommit(){
  try{
    return execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  }catch{
    return '';
  }
}

function readBuildInfo(root){
  const file = path.join(root, 'build-info.json');
  if(!fs.existsSync(file)) return null;
  try{
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  }catch{
    return null;
  }
}

function laneBuildDriftReason(root, expectedChannel){
  if(!fs.existsSync(path.join(root, 'index.html'))) return 'missing index.html';
  const buildInfo = readBuildInfo(root);
  if(!buildInfo) return 'missing build-info.json';
  const channel = String(buildInfo.releaseChannel || '').toLowerCase();
  if(expectedChannel && channel !== String(expectedChannel).toLowerCase()){
    return `release channel drift (${channel || 'unknown'} !== ${expectedChannel})`;
  }
  const headCommit = gitHeadCommit();
  const buildCommit = String(buildInfo.commit || '').trim();
  if(headCommit && buildCommit && buildCommit !== headCommit){
    return `commit drift (${buildCommit.slice(0, 8)} !== ${headCommit.slice(0, 8)})`;
  }
  return '';
}

function ensureLaneBuildFresh(root, { lane = 'dev', releaseChannel = '' } = {}){
  const drift = laneBuildDriftReason(root, releaseChannel);
  if(!drift){
    return { rebuilt: false, reason: '', buildInfo: readBuildInfo(root) };
  }
  const buildScript = path.join(ROOT, 'tools', 'build', 'build-index.js');
  const args = lane === 'production'
    ? [buildScript, '--lane', 'production']
    : lane === 'beta'
      ? [buildScript, '--lane', 'beta']
      : [buildScript];
  execFileSync(process.execPath, args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: 'pipe'
  });
  const after = laneBuildDriftReason(root, releaseChannel);
  if(after){
    throw new Error(`Failed to refresh ${lane} build at ${root}: ${after}`);
  }
  return { rebuilt: true, reason: drift, buildInfo: readBuildInfo(root) };
}

async function withHarnessPage(cfg, fn, { launch = launchHarnessBrowser, startServer = serve } = {}){
  const appRoot = cfg.root ? path.resolve(cfg.root) : APP_ROOT;
  if(!fs.existsSync(path.join(appRoot, 'index.html'))){
    throw new Error(`Built app not found at ${appRoot}. Run "npm run build" first.`);
  }
  const { server, port } = await startServer(appRoot);
  let browser, context;
  try{
    browser = await launch(cfg);
    context = await browser.newContext({
      acceptDownloads: true,
      ...(cfg.offline ? { serviceWorkers: 'block' } : {}),
      viewport: cfg.viewport || { width: 1440, height: 1800 }
    });
    if(cfg.offline){
      const origin = new URL(localUrl(port, '/index.html', { browser: true })).origin;
      await context.route('**/*', route => {
        const request = route.request();
        return new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method())
          ? route.continue() : route.abort();
      });
      await context.routeWebSocket('**/*', socket => socket.close());
    }
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    page.on('pageerror', err => {
      pageErrors.push(String(err?.stack || err?.message || err || 'Unknown page error'));
    });
    page.on('console', msg => {
      if(msg.type() !== 'error') return;
      consoleErrors.push(String(msg.text() || 'Unknown console error'));
    });
    const seed = (+cfg.seed >>> 0) || 1;
    const testCfg = {
      stage: Math.max(1, cfg.stage || 1),
      ships: Math.max(1, Math.min(9, cfg.ships || 3)),
      challenge: !!cfg.challenge,
      seed
    };
    if(cfg.extendFirst !== undefined) testCfg.extendFirst = Math.max(0, cfg.extendFirst || 0);
    if(cfg.extendRecurring !== undefined) testCfg.extendRecurring = Math.max(0, cfg.extendRecurring || 0);
    await page.addInitScript(local => {
      if(window !== window.top)return;
      localStorage.setItem('auroraGalacticaAutoVideo', '0');
      localStorage.setItem('auroraGalacticaTestCfg', JSON.stringify(local.testCfg));
      localStorage.setItem('auroraGalacticaHarnessSeed', String(local.seed >>> 0));
      localStorage.setItem('platinumAutoVideo', '0');
      localStorage.setItem('platinumTestCfg', JSON.stringify(local.testCfg));
      localStorage.setItem('platinumHarnessSeed', String(local.seed >>> 0));
    }, { testCfg, seed });
    await page.goto(localUrl(port, '/index.html', { browser: true }), { waitUntil: 'domcontentloaded' });
    try{
      await page.waitForFunction(() => !!window.__galagaHarness__);
    }catch(err){
      const details = [];
      if(pageErrors.length)details.push(`Page errors:\n${pageErrors.join('\n\n')}`);
      if(consoleErrors.length)details.push(`Console errors:\n${consoleErrors.join('\n\n')}`);
      const suffix = details.length ? `\n\n${details.join('\n\n')}` : '';
      throw new Error(`${String(err?.message || err || 'Harness boot wait failed')}${suffix}`);
    }
    if(!cfg.skipStart){
      await page.evaluate(startCfg => window.__galagaHarness__.start(Object.assign({ autoVideo: false }, startCfg)), Object.assign({
        stage: testCfg.stage,
        ships: testCfg.ships,
        challenge: testCfg.challenge,
        seed,
        persona: cfg.persona || null
      }, testCfg.extendFirst !== undefined ? { extendFirst: testCfg.extendFirst } : {}, testCfg.extendRecurring !== undefined ? { extendRecurring: testCfg.extendRecurring } : {}));
    }
    return await fn({ page, context, browser, port, root: appRoot });
  } finally {
    try {
      await context?.close();
    } finally {
      try {
        await browser?.close();
      } finally {
        server.closeAllConnections();
        await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
      }
    }
  }
}

async function waitForHarness(page, predicate, timeoutMs = 4000, intervalMs = 50){
  const start = Date.now();
  while(Date.now() - start < timeoutMs){
    const value = await page.evaluate(predicate);
    if(value) return value;
    await sleep(intervalMs);
  }
  throw new Error(`Timed out after ${timeoutMs}ms waiting for harness condition`);
}

async function capturePlayfieldRegion(page, clip){
  return page.evaluate(({ x, y, w, h }) => {
    const canvas = document.getElementById('c');
    const frame = document.getElementById('playfieldFrame');
    const ctx = canvas.getContext('2d');
    const canvasRect = canvas.getBoundingClientRect();
    const frameRect = frame.getBoundingClientRect();
    const scaleX = (frameRect.width - 4) / 280;
    const scaleY = (frameRect.height - 4) / 360;
    const screenX = frameRect.left + 2 + x * scaleX;
    const screenY = frameRect.top + 2 + y * scaleY;
    const screenW = w * scaleX;
    const screenH = h * scaleY;
    const sx = Math.max(0, Math.floor((screenX - canvasRect.left) * (canvas.width / canvasRect.width)));
    const sy = Math.max(0, Math.floor((screenY - canvasRect.top) * (canvas.height / canvasRect.height)));
    const sw = Math.max(1, Math.floor(screenW * (canvas.width / canvasRect.width)));
    const sh = Math.max(1, Math.floor(screenH * (canvas.height / canvasRect.height)));
    const data = ctx.getImageData(sx, sy, sw, sh).data;
    let count = 0;
    let minX = sw, minY = sh, maxX = -1, maxY = -1;
    for(let py = 0; py < sh; py++){
      for(let px = 0; px < sw; px++){
        const i = (py * sw + px) * 4;
        const a = data[i + 3];
        const sum = data[i] + data[i + 1] + data[i + 2];
        if(a > 0 && sum > 70){
          count++;
          if(px < minX) minX = px;
          if(py < minY) minY = py;
          if(px > maxX) maxX = px;
          if(py > maxY) maxY = py;
        }
      }
    }
    return {
      count,
      bbox: maxX >= 0 ? {
        x: minX,
        y: minY,
        w: maxX - minX + 1,
        h: maxY - minY + 1
      } : null
    };
  }, clip);
}

module.exports = {
  ROOT,
  APP_ROOT,
  CHROME,
  sleep,
  ensureLaneBuildFresh,
  withHarnessPage,
  waitForHarness,
  capturePlayfieldRegion
};
