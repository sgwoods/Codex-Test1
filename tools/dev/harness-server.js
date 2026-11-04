'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {register, request, lock, inject} = require('./local-server');

const LOCAL_BIND_HOST = '127.0.0.1';
const PORTS = [8785, 8780, 8781, 8782, 8783, 8784, 8786, 8787, 8788, 8789];
const REPO = path.resolve(__dirname, '../..');
function localOrigin(port){ return `http://${LOCAL_BIND_HOST}:${port}`; }
function localUrl(port, pathname = '/') { return localOrigin(port) + (pathname.startsWith('/') ? pathname : '/' + pathname); }
function read(file){ try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch(e){ if(e.code === 'ENOENT') return null; throw e; } }
function inside(root, file){
  const relative = path.relative(root, file);
  return relative === '' || (relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative));
}
function holders(){
  try { return execFileSync('lsof', ['-nP','-iTCP:8780-8789','-sTCP:LISTEN'], {encoding:'utf8',timeout:2000}).trim(); }
  catch(e){ return e.stdout?.toString().trim() || 'Listener process details unavailable (lsof absent or denied).'; }
}
function alive(pid){
  try { process.kill(pid, 0); return true; } catch(e){ if(e.code === 'ESRCH') return false; throw e; }
}
function bind(server, port){
  return new Promise((resolve, reject) => {
    const failed = error => { server.off('listening', ready); reject(error); };
    const ready = () => { server.off('error', failed); resolve(); };
    server.once('error', failed); server.once('listening', ready); server.listen(port, LOCAL_BIND_HOST);
  });
}
// Atomically acquire shared ownership under the preview's startup lock. A live
// harness is waited for; human previews and unverifiable owners are never stopped.
function listenHarness(server, {root, config = path.join(os.homedir(), '.config'), repo = REPO,
  signal, waitMs = 5000, index = 'index.html'} = {}) {
  let readyResolve, readyReject;
  const ready = new Promise((resolve, reject) => { readyResolve = resolve; readyReject = reject; });
  let released;
  let releaseError;
  const release = new Promise(resolve => { released = resolve; });
  let closeResolve;
  const closed = new Promise(resolve => { closeResolve = resolve; });
  const originalClose = server.close;
  server.close = function(callback){
    return originalClose.call(this, error => { release.then(() => callback?.(error || releaseError)); });
  };
  const onClose = () => closeResolve();
  server.once('close', onClose);
  const cancel = () => { if(server.listening){ server.close(); server.closeAllConnections?.(); } };
  let onExit;
  (async () => {
    let stateFile, token;
    const cleanup = () => {
      if(token && read(stateFile)?.token === token) fs.rmSync(stateFile, {force:true});
    };
    try {
      if(signal?.aborted) throw Error('Harness listener cancelled before acquisition');
      root = fs.realpathSync(root);
      config = path.resolve(config);
      fs.mkdirSync(path.join(config, 'aurora'), {recursive:true, mode:0o700});
      stateFile = path.join(config, 'aurora/server.json');
      const deadline = Date.now() + waitMs;
      let acquired = false;
      while(!acquired){
        await lock(path.join(config, 'aurora/server.lock'), async () => {
          if(signal?.aborted) throw Error('Harness listener cancelled before acquisition');
          const old = read(stateFile);
          if(old){
            if(old.project !== 'aurora' || !Number.isInteger(old.pid) || old.pid <= 1 ||
              !PORTS.includes(old.port) || typeof old.started !== 'string' || !/^[a-f0-9]{64}$/.test(old.token || '')) throw Error('Invalid recorded owner; refusing harness startup');
            if(alive(old.pid)){
              const who = await request(old.port);
              if(old.mode === 'harness' && who?.project === 'aurora' && who.mode === 'harness' &&
                who.pid === old.pid && who.port === old.port && who.started === old.started) return;
              throw Error(`Existing preview/process owns the lease (pid ${old.pid}, port ${old.port}, ${who?.project || 'not answering'}). Stop it explicitly; harness will not replace it. If \`lsof -nP -p ${old.pid}\` shows it is not an Aurora server, delete ${stateFile} and retry.`);
            }
          }
          await register(config, repo);
          if(signal?.aborted) throw Error('Harness listener cancelled before bind');
          const build = read(path.join(root, 'build-info.json')) || {};
          let version = build.shortCommit;
          if(!version) { try { version = execFileSync('git', ['rev-parse', '--short=8', 'HEAD'], {cwd:repo, encoding:'utf8'}).trim(); } catch { version = 'unknown'; } }
          const identity = {project:'aurora', mode:'harness', pid:process.pid, port:8785,
            version, buildVersion:build.versionLine || build.version || 'unknown', root, started:new Date().toISOString()};
          const handlers = server.listeners('request');
          server.removeAllListeners('request');
          server.on('request', (req, res) => {
            if(req.headers.host !== `${LOCAL_BIND_HOST}:${identity.port}`){ res.writeHead(403).end(); return; }
            if(req.url === '/__aurora_stop'){ res.writeHead(403).end(); return; }
            if(!['GET','HEAD'].includes(req.method)){ res.writeHead(405).end(); return; }
            if(req.url === '/__aurora_favicon.svg'){
              res.writeHead(200, {'Content-Type':'image/svg+xml'});
              res.end(req.method === 'HEAD' ? undefined : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#123"/><path d="M16 3L29 29H3Z" fill="#4ef"/></svg>'); return;
            }
            if(req.url === '/whoami'){
              res.writeHead(['GET','HEAD'].includes(req.method) ? 200 : 405, {'Content-Type':'application/json','Cache-Control':'no-store'});
              res.end(req.method === 'HEAD' ? undefined : JSON.stringify(identity)); return;
            }
            // Check the raw decoded path before URL parsers can normalize away
            // traversal. The root alias must match the wrapped static handler.
            let pathname;
            try { pathname = decodeURIComponent((req.url || '/').split('?')[0]); }
            catch { res.writeHead(400).end(); return; }
            if(!pathname.startsWith('/') || pathname.startsWith('//') || /[\\\x00-\x1f#]/.test(pathname) || pathname.split('/').includes('..')){
              res.writeHead(403).end(); return;
            }
            const target = path.resolve(root, pathname === '/' ? index : '.' + pathname);
            if(!inside(root,target)){ res.writeHead(403).end(); return; }
            try {
              if(!inside(root,fs.realpathSync(target))){ res.writeHead(403).end(); return; }
              if(!fs.statSync(target).isFile()){ res.writeHead(404).end(); return; }
            } catch { res.writeHead(404).end(); return; }
            // Existing static handlers end with a complete uncompressed buffer.
            // Decorate only HTML responses, never input files or binary media.
            const writeHead = res.writeHead, end = res.end;
            let html = false;
            res.writeHead = function(code, headers){
              const type = headers?.['content-type'] || headers?.['Content-Type'] || res.getHeader('content-type');
              html = String(type || '').startsWith('text/html');
              if(html){
                headers = {...headers}; delete headers['content-length']; delete headers['Content-Length'];
                res.removeHeader('content-length');
              }
              return writeHead.call(this, code, headers);
            };
            res.end = function(data, ...args){
              if((html || String(res.getHeader('content-type') || '').startsWith('text/html')) && data && req.method !== 'HEAD'){
                if(!res.headersSent) res.removeHeader('content-length');
                data = inject(Buffer.isBuffer(data) ? data.toString('utf8') : String(data), identity);
              }
              return end.call(this, data, ...args);
            };
            for(const handler of handlers) handler.call(server, req, res);
          });
          let bound = false;
          for(const port of PORTS){
            if(signal?.aborted) throw Error('Harness listener cancelled before bind');
            identity.port = port;
            try { await bind(server, port); bound = true; break; }
            catch(e){ if(e.code !== 'EADDRINUSE') throw e; }
          }
          if(!bound) throw Error('All Aurora ports 8780-8789 are busy; no foreign listener was stopped\n' + holders());
          token = crypto.randomBytes(32).toString('hex');
          const temp = `${stateFile}.${process.pid}.${token}.tmp`;
          try {
            fs.writeFileSync(temp, JSON.stringify({...identity, token}, null, 2)+'\n', {flag:'wx', mode:0o600});
            fs.renameSync(temp, stateFile);
          } finally { fs.rmSync(temp, {force:true}); }
          onExit = () => {
            const file = path.join(config,'aurora/server.lock');
            try { fs.mkdirSync(file, {mode:0o700}); } catch { return; }
            try { cleanup(); } catch { /* Preserve unverifiable state for inspection. */ }
            finally { fs.rmdirSync(file); }
          };
          process.once('exit', onExit);
          signal?.addEventListener('abort', cancel, {once:true});
          if(signal?.aborted){ cancel(); throw Error('Harness listener cancelled during bind'); }
          acquired = true;
        }, Math.max(0, deadline - Date.now()));
        if(!acquired){
          if(signal?.aborted) throw Error('Harness listener cancelled while waiting');
          if(Date.now() >= deadline) throw Error('Harness ownership busy; bounded wait expired without stopping its owner');
          await new Promise(resolve => setTimeout(resolve, Math.min(40, deadline - Date.now())));
        }
      }
      console.log(`aurora running at ${localUrl(server.address().port)}`);
      readyResolve({server, port:server.address().port});
      await closed;
    } catch(e){ releaseError = e; readyReject(e); }
    finally {
      if(server.listening){ originalClose.call(server); server.closeAllConnections?.(); await closed; }
      if(token){
        try { await lock(path.join(config,'aurora/server.lock'), cleanup, waitMs); }
        catch(e){ releaseError ||= e; }
      }
      signal?.removeEventListener('abort', cancel);
      if(onExit) process.off('exit', onExit);
      server.off('close', onClose);
      released();
    }
  })();
  return ready;
}
async function closeHarness(browser, server, primaryError, context){
  const errors = [];
  for(const resource of [context, browser]){
    try { await resource?.close(); } catch(error){ errors.push(error); }
  }
  try {
    server.closeAllConnections?.();
    await new Promise((resolve,reject)=>server.close(error=>error ? reject(error) : resolve()));
  } catch(error){ errors.push(error); }
  if(errors.length){
    if(primaryError){
      console.error('Harness cleanup also failed:', ...errors);
    } else throw new AggregateError(errors, 'Harness cleanup failed');
  }
}
module.exports = {listenHarness, closeHarness, LOCAL_BIND_HOST, localOrigin, localUrl};
