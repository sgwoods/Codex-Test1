#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');

const PROJECT = 'aurora', HOST = '127.0.0.1', DEFAULT = 8785;
const PORTS = Array.from({length:10}, (_, i) => 8780 + i);
const HEADER = 'name\tfirst-last\tdefault\trepo';
const REPO = path.resolve(__dirname, '../..');
const MODES = {
  game: {root:'dist/dev', entry:'index.html'},
  lab: {root:'tools/dev/arcade-music-lab', entry:'index.html'},
  demo: {root:'tools/dev/youtube-player-demo', entry:'share-embed-responsive.html'},
  dashboard: {root:'local-dev', entry:'conformance-dashboard.html'},
  viewer: {root:'tools/log-viewer', entry:'index.html'}
};
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const json = file => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { if(e.code === 'ENOENT') return null; throw e; }
};
function atomic(file, data){
  const temp = `${file}.${process.pid}.${crypto.randomUUID()}.tmp`;
  try { fs.writeFileSync(temp, data, {flag:'wx', mode:0o600}); fs.renameSync(temp, file); }
  finally { fs.rmSync(temp, {force:true}); }
}
async function lock(file, fn, timeout = 5000){
  const deadline = Date.now() + timeout;
  for(;;){
    try { fs.mkdirSync(file, {mode:0o700}); break; }
    catch(e){
      if(e.code !== 'EEXIST') throw e;
      if(Date.now() >= deadline) throw Error(`Lock busy: ${file}. No lock was stolen; inspect a crashed owner before manual removal.`);
      await delay(40);
    }
  }
  try { fs.writeFileSync(path.join(file,'owner.json'), JSON.stringify({pid:process.pid, started:new Date().toISOString()})); return await fn(); }
  finally { fs.rmSync(file, {recursive:true, force:true}); }
}
function registryRows(text){
  return text.split(/\r?\n/).filter(line => line && !line.startsWith('#')).map(line => {
    const [name, range, preferred, repo] = line.split('\t');
    const match = /^(\d+)-(\d+)$/.exec(range || '');
    if(!name || !match) return null;
    const lo = +match[1], hi = +match[2];
    if(lo < 1 || hi > 65535 || hi < lo || hi-lo > 100) return null;
    return {name, lo, hi, preferred:+preferred, repo};
  }).filter(Boolean);
}
async function register(config, repo, warn = console.warn){
  if(/[\t\r\n]/.test(repo)) throw Error('Repository path cannot contain TSV delimiters');
  const file = path.join(config, 'local-ports.tsv');
  return lock(`${file}.lock`, () => {
    let text = '';
    try { text = fs.readFileSync(file, 'utf8'); } catch(e){ if(e.code !== 'ENOENT') throw e; }
    for(const row of registryRows(text)) if(row.name !== PROJECT && row.lo <= 8789 && row.hi >= 8780)
      warn(`Port overlap: ${row.name} ${row.lo}-${row.hi} intersects aurora 8780-8789`);
    const lines = text.split('\n');
    if(lines.at(-1) === '') lines.pop();
    const kept = lines.filter(line => line.split('\t')[0] !== PROJECT);
    if(kept[0]?.split('\t')[0] !== 'name') kept.unshift(HEADER);
    atomic(file, [...kept, `${PROJECT}\t8780-8789\t${DEFAULT}\t${repo}`].join('\n')+'\n');
  });
}
function request(port, method = 'GET', endpoint = '/whoami', headers = {}){
  return new Promise(resolve => {
    let done = false, bytes = 0, body = '';
    const finish = value => { if(!done){ done = true; clearTimeout(timer); resolve(value); } };
    const req = http.request({host:HOST, port, path:endpoint, method, headers, agent:false}, res => {
      res.on('data', data => { bytes += data.length; if(bytes > 16384) req.destroy(); else body += data; });
      res.on('end', () => { try { finish(res.statusCode === 200 ? JSON.parse(body) : null); } catch { finish(null); } });
      res.on('error', () => finish(null));
    });
    const timer = setTimeout(() => { req.destroy(); finish(null); }, 500);
    req.on('error', () => finish(null)); req.end();
  });
}
function alive(pid){
  if(!Number.isInteger(pid) || pid <= 1) return false;
  try { process.kill(pid, 0); return true; } catch(e){ return e.code === 'EPERM'; }
}
function validState(state){
  return state?.project === PROJECT && Number.isInteger(state.pid) && state.pid > 1 &&
    PORTS.includes(state.port) && typeof state.started === 'string' &&
    typeof state.token === 'string' && /^[a-f0-9]{64}$/.test(state.token);
}
function recorded(config = path.join(os.homedir(),'.config')){
  const state = json(path.join(path.resolve(config),PROJECT,'server.json'));
  return validState(state) ? state : null;
}
async function matches(state){
  if(!validState(state) || !alive(state.pid)) return false;
  const who = await request(state.port);
  return who?.project === PROJECT && who.pid === state.pid && who.port === state.port && who.started === state.started;
}
async function stopRecorded(state, {waitMs = 1500, stateFile = 'aurora/server.json'} = {}){
  if(!state) return;
  if(!validState(state)) throw Error('Invalid recorded identity; refusing to stop anything');
  if(!alive(state.pid)) return;
  if(!await matches(state)) throw Error(`Recorded PID ${state.pid} on port ${state.port} is foreign or not answering /whoami; refusing to stop it. Nothing was signalled. If \`lsof -nP -p ${state.pid}\` shows it is not an Aurora server, delete ${stateFile} and retry.`);
  const reply = await request(state.port, 'POST', '/__aurora_stop', {'x-aurora-stop-token':state.token});
  if(!reply?.stopping) throw Error('Authenticated graceful stop refused; no signal sent');
  for(const force of [false,true]){
    const deadline = Date.now() + waitMs;
    while(alive(state.pid) && Date.now() < deadline) await delay(40);
    if(!alive(state.pid)) return;
    if(force || !await matches(state)) throw Error('Recorded process did not exit; identity no longer verified. No parent signal sent.');
    const forced = await request(state.port, 'POST', '/__aurora_force_stop', {'x-aurora-stop-token':state.token});
    if(!forced?.stopping || !forced.forced) throw Error('Authenticated self-stop refused; no parent signal sent');
  }
}
function holders(){
  try { return execFileSync('lsof', ['-nP','-iTCP:8780-8789','-sTCP:LISTEN'], {encoding:'utf8', timeout:2000}).trim(); }
  catch(e){ return e.stdout?.toString().trim() || 'Listener process details unavailable (lsof absent or denied).'; }
}
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function updateLocalLabel(document){
  const label = document.querySelector('[data-aurora-local]');
  if(!label) return;
  const box = label.getBoundingClientRect();
  const visible = node => {
    const style = document.defaultView.getComputedStyle(node), rect = node.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' && +style.opacity !== 0 && rect.width > 0 && rect.height > 0;
  };
  const nodes = [...document.querySelectorAll('#hud,#playfieldFrame,button,input,select,textarea,[role="button"],[role="dialog"]')].filter(visible);
  const intersects = nodes.some(node => {
    const r = node.getBoundingClientRect();
    return box.left < r.right && box.right > r.left && box.top < r.bottom && box.bottom > r.top;
  });
  // A full-window canvas has no safe inferred gameplay rectangle until its frame exists.
  const canvas = document.querySelector('canvas'), frame = document.querySelector('#playfieldFrame');
  const unknownCanvas = canvas && visible(canvas) && (!frame || !visible(frame));
  const visibility = document.fullscreenElement || document.body.classList.contains('arcadeFullscreenActive') || intersects || unknownCanvas ? 'hidden' : 'visible';
  if(label.style.visibility !== visibility) label.style.visibility = visibility;
}
function inject(html, identity){
  const label = escapeHtml(`${PROJECT} :${identity.port}`);
  const appTitle = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(html)?.[1].trim();
  const title = appTitle ? `${appTitle} - ${label}` : label;
  html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title\s*>/gi, '');
  html = html.replace(/<link\b(?=[^>]*\brel\s*=\s*["'][^"']*\bicon\b)[^>]*>/gi, '');
  const local = JSON.stringify({project:PROJECT, mode:identity.mode || null, port:identity.port}).replace(/</g, '\\u003c');
  const head = `<title>${title}</title><link rel="icon" href="/__aurora_favicon.svg"><script>(()=>{const local=Object.freeze(${local}),label=local.project+' :'+local.port,suffix=' - '+label,d=Object.getOwnPropertyDescriptor(Document.prototype,'title');Object.defineProperty(window,'AURORA_LOCAL_IDENTITY',{value:local});Object.defineProperty(document,'title',{configurable:true,get(){return d.get.call(this)},set(v){v=String(v).trim();d.set.call(this,!v||v===label?label:v.endsWith(suffix)?v:v+suffix)}})})();</script>`;
  const banner = `<header data-aurora-local style="position:fixed;top:0;left:0;max-width:100%;box-sizing:border-box;overflow:hidden;white-space:nowrap;visibility:hidden;z-index:2147483647;font:11px monospace;background:#fff;color:#111;padding:2px 5px;pointer-events:none">${label} ${escapeHtml(identity.buildVersion || 'unknown')} ${escapeHtml(identity.version)}${identity.buildDirty ? ' dirty' : ''}</header><script>(()=>{const update=${updateLocalLabel.toString()};let queued=false;const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;update(document)})}};new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class','hidden']});addEventListener('resize',schedule);document.addEventListener('fullscreenchange',schedule);schedule()})();</script>`;
  html = /<head\b[^>]*>/i.test(html) ? html.replace(/<head\b[^>]*>/i, '$&'+head) : head+html;
  return /<body\b[^>]*>/i.test(html) ? html.replace(/<body\b[^>]*>/i, '$&'+banner) : html+banner;
}
const MIME = {'.html':'text/html; charset=utf-8','.htm':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.md':'text/markdown; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2','.mp3':'audio/mpeg','.m4a':'audio/mp4','.wav':'audio/wav','.webm':'video/webm','.mp4':'video/mp4','.pdf':'application/pdf'};
function inside(root, file){ const relative = path.relative(root,file); return relative === '' || (!relative.startsWith('..'+path.sep) && relative !== '..' && !path.isAbsolute(relative)); }
function createServer(root, identity, token, shutdown, {entry = 'index.html', app = null, publicFiles = null, selfKill = () => process.kill(process.pid,'SIGKILL'), closing = () => false} = {}){
  return http.createServer(async (req, res) => {
    const send = (code, body, type = 'application/json') => {
      res.writeHead(code, {'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    // Exact Host blocks DNS rebinding. Stop is not callable by cross-origin pages.
    if(req.headers.host !== `${HOST}:${identity.port}`) return send(403, '{}');
    if(req.url === '/__aurora_stop' || req.url === '/__aurora_force_stop'){
      if(req.method !== 'POST' || req.headers.origin || req.headers['sec-fetch-site'] || req.headers['x-aurora-stop-token'] !== token) return send(403, '{}');
      if(req.url === '/__aurora_force_stop'){
        res.once('finish',()=>setImmediate(selfKill));send(200,'{"stopping":true,"forced":true}');return;
      }
      send(200, '{"stopping":true}'); setImmediate(shutdown); return;
    }
    if(req.url === '/whoami') return send(['GET','HEAD'].includes(req.method) ? 200 : 405, JSON.stringify(identity));
    if(closing()){ res.setHeader('Connection','close'); return send(503, '{}'); }
    if(req.url === '/__aurora_favicon.svg' && ['GET','HEAD'].includes(req.method)) return send(200, '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" rx="4" fill="#087f8c"/><text x="16" y="24" text-anchor="middle" font-size="24" fill="white">A</text></svg>', 'image/svg+xml');
    try {
      const serveFile = async file => {
        const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
        if(type.startsWith('text/html')){
          const data = await fs.promises.readFile(file,'utf8');
          send(200,inject(data,identity),type);return;
        }
        const stat = await fs.promises.stat(file);
        if(!stat.isFile()) return send(403,'{}');
        res.writeHead(200,{'Content-Type':type,'Content-Length':stat.size,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
        if(req.method === 'HEAD'){res.end();return;}
        const stream = fs.createReadStream(file);
        stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
      };
      if(app && await app(req,res,{serveFile})) return;
      if(!['GET','HEAD'].includes(req.method)) return send(405, '{}');
      const pathname = decodeURIComponent(req.url.split('?')[0]);
      if(!pathname.startsWith('/') || pathname.includes('\\') || pathname.includes('\0') || pathname.split('/').some(p => p.startsWith('.'))) return send(403, '{}');
      let file = path.resolve(root, '.'+pathname);
      if(!inside(root,file)) return send(403, '{}');
      if((await fs.promises.stat(file)).isDirectory()) file = path.join(file, file === root ? entry : 'index.html');
      file = await fs.promises.realpath(file);
      if(!inside(root,file)) return send(403, '{}');
      if(publicFiles && !publicFiles.includes(path.relative(root,file))) return send(403, '{}');
      await serveFile(file);
    } catch(e){ send(e instanceof URIError ? 400 : e.code === 'ENOENT' ? 404 : 403, '{}'); }
  });
}
function dashboardApp(repo){
  return async (req, res, {serveFile}) => {
    if(req.url.split('?')[0] !== '/RELEASE_CONFORMANCE_DASHBOARD.md' || !['GET','HEAD'].includes(req.method)) return false;
    await serveFile(path.join(repo,'RELEASE_CONFORMANCE_DASHBOARD.md'));
    return true;
  };
}
async function status(config){
  let text = '';
  try { text = fs.readFileSync(path.join(config,'local-ports.tsv'),'utf8'); } catch(e){ if(e.code !== 'ENOENT') throw e; }
  const rows = [];
  for(const entry of registryRows(text)){
    const found = [];
    for(let port = entry.lo; port <= entry.hi; port++){
      const who = await request(port);
      if(who?.project === entry.name && who.port === port && Number.isInteger(who.pid)) found.push(who);
    }
    rows.push({project:entry.name, registeredPorts:`${entry.lo}-${entry.hi}`, servers:found, status:found.length ? 'verified' : 'not answering with matching identity'});
  }
  return rows;
}
async function start({config = path.join(os.homedir(),'.config'), root, repo = REPO, mode = 'game', stop = false, warn = console.warn} = {}){
  if(!Object.hasOwn(MODES,mode)) throw Error(`Unknown preview mode: ${mode}`);
  root = root || path.join(repo,MODES[mode].root);
  config = path.resolve(config);
  fs.mkdirSync(path.join(config,PROJECT), {recursive:true, mode:0o700});
  const stateFile = path.join(config,PROJECT,'server.json');
  return lock(path.join(config,PROJECT,'server.lock'), async () => {
    // Validate the new build before replacing the previous working preview.
    let identity;
    if(!stop){
      root = fs.realpathSync(root);
      if(inside(root,repo) || inside(root,os.homedir()) || fs.existsSync(path.join(root,'.git')) ||
        root.split(path.sep).some(part=>['private-artifacts','harness-artifacts','.config','.git'].includes(part)))
        throw Error('Refusing broad repository/home/private serving root; select a narrow public mode asset directory');
      if(!fs.existsSync(path.join(root,MODES[mode].entry))) throw Error(`${mode} entry ${MODES[mode].entry} missing; existing preview was not replaced. Supply the mode assets${mode === 'game' ? ' with npm run build' : ' via --root'}.`);
      const entryFile = fs.realpathSync(path.join(root,MODES[mode].entry));
      if(!inside(root,entryFile) || !fs.statSync(entryFile).isFile()) throw Error('Mode entry must be a regular contained file; existing preview was not replaced');
      const build = json(path.join(root,'build-info.json')) || {};
      let shortSHA = 'unknown';
      try { shortSHA = execFileSync('git',['rev-parse','--short=8','HEAD'],{cwd:repo,encoding:'utf8'}).trim(); } catch {}
      identity = {project:PROJECT, mode, port:DEFAULT, pid:process.pid, version:build.shortCommit || shortSHA, buildVersion:build.versionLine || build.version || 'unknown', buildDirty:build.dirty ?? null, buildLabel:build.label || null, checkoutSHA:shortSHA, started:new Date().toISOString(), root};
    }
    const old = json(stateFile);
    const verifiedReplacement = old ? await matches(old) : false;
    if(verifiedReplacement && (old.mode === 'harness' || (await request(old.port))?.mode === 'harness'))
      throw Error('Active harness owns the shared singleton; preview startup/stop refused until that harness exits');
    await stopRecorded(old,{stateFile});
    if(stop){ if(old && json(stateFile)?.token === old.token) fs.rmSync(stateFile,{force:true}); return null; }
    await register(config,repo,warn);
    const token = crypto.randomBytes(32).toString('hex');
    const cleanup = () => { try { if(json(stateFile)?.token === token) fs.rmSync(stateFile,{force:true}); } catch {} };
    let closing = false, active = 0;
    const finish = () => { server.close(); server.closeAllConnections(); process.exit(0); };
    const shutdown = () => { if(closing) return; closing = true; server.closeIdleConnections(); if(!active) finish(); else setTimeout(finish, 5000); };
    const app = mode === 'viewer' ? require('../log-viewer/server').createApp({repo}) : mode === 'dashboard' ? dashboardApp(repo) : null;
    const publicFiles = mode === 'dashboard' ? [MODES.dashboard.entry,'conformance-dashboard-data.json'] :  mode === 'viewer' ? ['index.html','app.js','styles.css'] : null;
    const server = createServer(root,identity,token,shutdown,{entry:MODES[mode].entry,app,publicFiles,closing:()=>closing});
    server.on('request',(_req,res) => { active++; res.once('close',() => { if(!--active && closing) finish(); }); });
    const order = [...new Set([...(verifiedReplacement ? [old.port] : []),DEFAULT,...PORTS])];
    for(const port of order){
      identity.port = port;
      try {
        await new Promise((resolve,reject) => { const fail = e => { server.off('listening',ready); reject(e); }; const ready = () => { server.off('error',fail); resolve(); }; server.once('error',fail); server.once('listening',ready); server.listen(port,HOST); });
        try { atomic(stateFile,JSON.stringify({...identity,token},null,2)+'\n'); } catch(e){ server.close(); throw e; }
        for(const signal of ['SIGTERM','SIGINT','SIGHUP']) process.on(signal,shutdown);
        process.on('exit',cleanup);
        return {server, identity, shutdown};
      } catch(e){ if(e.code !== 'EADDRINUSE') throw e; }
    }
    throw Error(`All aurora ports (8780-8789) busy. Nothing stopped outside recorded identity.\n${holders()}`);
  });
}
async function main(args = process.argv.slice(2)){
  const options = {};
  for(let i=0;i<args.length;i++){
    if(args[i] === '--mode'){
      if(!Object.hasOwn(MODES,args[i+1])) throw Error('Expected --mode game|lab|demo|viewer|dashboard');
      options.mode = args[++i];
    }else if(args[i] === '--config-dir' || args[i] === '--root'){
      const key = args[i] === '--root' ? 'root' : 'config';
      if(!args[i+1] || args[i+1].startsWith('--')) throw Error(`Missing value for ${args[i]}`);
      options[key] = path.resolve(args[++i]);
    }else if(args[i] === '--stop') options.stop = true;
    else if(args[i] === '--status') options.status = true;
    else throw Error(`Unknown argument: ${args[i]}`);
  }
  if(options.status){ console.log(JSON.stringify(await status(options.config || path.join(os.homedir(),'.config')),null,2)); return; }
  const running = await start(options);
  console.log(running ? `aurora running at http://${HOST}:${running.identity.port}/` : 'aurora recorded server stopped (or already exited)');
}
module.exports = {PORTS, DEFAULT, HEADER, register, registryRows, request, recorded, matches, stopRecorded, createServer, inject, updateLocalLabel, status, start, main, lock};
if(require.main === module) main().catch(e => { console.error(e.message); process.exitCode = 1; });
