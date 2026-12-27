'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const {EventEmitter} = require('node:events');
const vm = require('node:vm');
const core = require('../dev/local-server');
const live = new Map();
const adapterPath = require.resolve('../dev/harness-server');
const mod = {exports:{}};
vm.runInThisContext(require('node:module').wrap(fs.readFileSync(adapterPath,'utf8')))(mod.exports,
  id => id === './local-server' ? {...core, request:async port => live.get(port) || null} : require(id), mod, adapterPath, path.dirname(adapterPath));
const {listenHarness, localOrigin, localUrl} = mod.exports;
function fixture(t){
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurora-harness-lease-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  const root = path.join(dir,'site'), config = path.join(dir,'config');
  fs.mkdirSync(root); fs.mkdirSync(path.join(config,'aurora'), {recursive:true});
  fs.writeFileSync(path.join(root,'index.html'),'<html><head></head><body>fixture</body></html>');
  fs.writeFileSync(path.join(root,'build-info.json'), JSON.stringify({shortCommit:'1234abcd', version:'fixture'}));
  return {root, config, state:path.join(config,'aurora/server.json'), lock:path.join(config,'aurora/server.lock')};
}
class FakeServer extends EventEmitter {
  constructor(busy = []) { super(); this.busy = busy; this.attempts = []; this.listening = false; }
  listen(port, host){
    this.attempts.push({port,host});
    queueMicrotask(() => {
      if(this.busy.includes(port)) this.emit('error', Object.assign(Error('busy'),{code:'EADDRINUSE'}));
      else { this.listening = true; this.port = port; this.emit('listening'); }
    }); return this;
  }
  close(callback){ this.listening = false; queueMicrotask(() => { this.emit('close'); callback?.(); }); return this; }
  closeAllConnections(){}
  address(){ return {port:this.port}; }
}
function close(server){ return new Promise((resolve,reject) => server.close(e => e ? reject(e) : resolve())); }
test('canonical URLs ignore legacy browser host preferences', () => {
  assert.equal(localOrigin(8785,{browser:true}),'http://127.0.0.1:8785');
  assert.equal(localUrl(8780,'test',{browser:true}),'http://127.0.0.1:8780/test');
});
test('startup lock is released while identity lease persists; close removes state', async t => {
  const f=fixture(t), s=new FakeServer();
  const result=await listenHarness(s,f);
  assert.equal(result.server,s); assert.equal(result.port,8785);
  assert(!fs.existsSync(f.lock)); assert.equal(JSON.parse(fs.readFileSync(f.state)).mode,'harness');
  await close(s); assert(!fs.existsSync(f.lock)); assert(!fs.existsSync(f.state));
});
test('concurrent harness cannot bind while first owns lease; bounded wait', async t => {
  const f=fixture(t), a=new FakeServer(), b=new FakeServer();
  await listenHarness(a,f);
  live.set(8785,JSON.parse(fs.readFileSync(f.state)));
  try { await assert.rejects(listenHarness(b,{...f,waitMs:50}),/ownership busy/); assert.equal(b.attempts.length,0); }
  finally { live.clear(); await close(a); }
});
test('waiting harness serializes after prior close', async t => {
  const f=fixture(t), a=new FakeServer(), b=new FakeServer();
  await listenHarness(a,f); live.set(8785,JSON.parse(fs.readFileSync(f.state))); const pending=listenHarness(b,f);
  await close(a); live.clear(); await pending; assert(b.listening); await close(b);
});
test('recorded living non-answering PID is never stopped or overwritten', async t => {
  const f=fixture(t), s=new FakeServer(), state={project:'aurora',pid:process.pid,port:8785,started:'fixture',token:'a'.repeat(64)};
  fs.writeFileSync(f.state,JSON.stringify(state));
  await assert.rejects(listenHarness(s,f),error=>error.message.includes('Stop it explicitly')&&error.message.includes(`delete ${f.state}`));
  assert.equal(s.attempts.length,0); assert.deepEqual(JSON.parse(fs.readFileSync(f.state)),state);
});
test('invalid recorded state fails closed before binding', async t => {
  const f=fixture(t), s=new FakeServer(); fs.writeFileSync(f.state,'{"project":"other"}');
  await assert.rejects(listenHarness(s,f),/Invalid recorded/); assert.equal(s.attempts.length,0);
});
test('fallback attempts only the block; all busy never binds or removes foreign state', async t => {
  const f=fixture(t), ports=[8785,8780,8781,8782,8783,8784,8786,8787,8788,8789], s=new FakeServer(ports);
  await assert.rejects(listenHarness(s,f),/All Aurora ports/);
  assert.deepEqual(s.attempts.map(x=>x.port),ports);assert(s.attempts.every(x=>x.host==='127.0.0.1'));
  assert(!fs.existsSync(f.state));assert(!fs.existsSync(f.lock));
});
test('occupied default falls back and preserves other registry rows', async t => {
  const f=fixture(t), s=new FakeServer([8785]), file=path.join(f.config,'local-ports.tsv');
  fs.writeFileSync(file,'name\tports\tdefault\trepo\n# keep\nother\t9000-9001\t9000\t/other\n');
  await listenHarness(s,f); assert.equal(s.port,8780);
  assert(fs.readFileSync(file,'utf8').includes('# keep\nother\t9000-9001\t9000\t/other\n'));
  await close(s);
});
test('pre-abort never acquires and active abort releases without signals', async t => {
  const f=fixture(t), a=new FakeServer(), first=new AbortController();first.abort();
  await assert.rejects(listenHarness(a,{...f,signal:first.signal}),/cancelled/);assert.equal(a.attempts.length,0);
  const b=new FakeServer(), second=new AbortController();await listenHarness(b,{...f,signal:second.signal});second.abort();
  await new Promise(resolve=>setTimeout(resolve,30));assert(!b.listening);assert(!fs.existsSync(f.lock));
});
test('replacement token is not removed at close', async t => {
  const f=fixture(t), s=new FakeServer();await listenHarness(s,f);
  const replacement={...JSON.parse(fs.readFileSync(f.state)),token:'b'.repeat(64)};fs.writeFileSync(f.state,JSON.stringify(replacement));
  await close(s);assert.deepEqual(JSON.parse(fs.readFileSync(f.state)),replacement);
});
test('dead owner state is replaced without retaining a lifetime lock', async t => {
  const f=fixture(t), s=new FakeServer();
  const child=require('node:child_process').spawnSync(process.execPath,['-e','']);
  fs.writeFileSync(f.state,JSON.stringify({project:'aurora',pid:child.pid,port:8785,started:'dead',token:'a'.repeat(64)}));
  await listenHarness(s,f); assert.equal(JSON.parse(fs.readFileSync(f.state)).pid,process.pid);
  assert(!fs.existsSync(f.lock));await close(s);
});
test('normal exit cleanup is token checked and refuses an occupied startup lock', async t => {
  const f=fixture(t), s=new FakeServer(), before=process.listeners('exit');
  await listenHarness(s,f);
  const cleanup=process.listeners('exit').find(fn=>!before.includes(fn));assert.equal(typeof cleanup,'function');
  fs.mkdirSync(f.lock);cleanup();assert(fs.existsSync(f.state));fs.rmdirSync(f.lock);
  const replacement={...JSON.parse(fs.readFileSync(f.state)),token:'c'.repeat(64)};
  fs.writeFileSync(f.state,JSON.stringify(replacement));cleanup();assert.deepEqual(JSON.parse(fs.readFileSync(f.state)),replacement);
  await close(s);assert(!process.listeners('exit').includes(cleanup));
  const b=new FakeServer();fs.rmSync(f.state);const prior=process.listeners('exit');await listenHarness(b,f);
  process.listeners('exit').find(fn=>!prior.includes(fn))();assert(!fs.existsSync(f.state));await close(b);
});
test('HTTP wrapper serves favicon, versionLine, HEAD and refuses shutdown', async t => {
  const f=fixture(t), s=new FakeServer();
  fs.writeFileSync(path.join(f.root,'build-info.json'),JSON.stringify({shortCommit:'1234abcd',version:'short',versionLine:'complete build'}));
  s.on('request',(_req,res)=>{res.writeHead(200,{'content-type':'text/html'});res.end('<html><head><title>Galaxy Guardians</title></head><body>x</body></html>');});
  const lines=[], log=console.log;console.log=line=>lines.push(line);
  try {await listenHarness(s,f);} finally {console.log=log;}
  assert.deepEqual(lines,['aurora running at http://127.0.0.1:8785/']);
  function get(url,method='GET'){
    const res={headers:{},getHeader(k){return this.headers[k];},removeHeader(k){delete this.headers[k];},writeHead(code,headers){this.code=code;Object.assign(this.headers,headers);return this;},end(body){this.body=body;return this;}};
    s.emit('request',{url,method,headers:{host:'127.0.0.1:8785'}},res);return res;
  }
  assert.equal(JSON.parse(get('/whoami').body).buildVersion,'complete build');
  const icon=get('/__aurora_favicon.svg');assert.equal(icon.code,200);assert.equal(icon.headers['Content-Type'],'image/svg+xml');assert.match(icon.body,/<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.equal(get('/__aurora_favicon.svg','HEAD').body,undefined);
  assert.equal(get('/whoami','HEAD').body,undefined);
  assert.equal(get('/__aurora_stop').code,403);
  const page=get('/').body;assert(page.includes('<title>Galaxy Guardians - aurora :8785</title>'));
  let title='';class Document {}Object.defineProperty(Document.prototype,'title',{get(){return title;},set(v){title=String(v);}});
  const window={},document=new Document();vm.runInNewContext(page.match(/<script>([\s\S]*?)<\/script>/)[1],{window,document,Document});
  assert.equal(window.AURORA_LOCAL_IDENTITY.mode,'harness');document.title='Aurora Galactica';assert.equal(document.title,'Aurora Galactica - aurora :8785');
  assert(!('shortSHA' in JSON.parse(get('/whoami').body)));
  assert(!get('/','HEAD').body.includes('__aurora_favicon'));
  await close(s);
});
test('static preflight blocks traversal, sibling and symlink escapes before handler dispatch', async t => {
  const f=fixture(t), s=new FakeServer();let calls=0;
  const sibling=f.root+'-sibling';fs.mkdirSync(sibling);fs.writeFileSync(path.join(sibling,'secret'),'private');
  fs.symlinkSync(sibling,path.join(f.root,'outside'));
  fs.symlinkSync(path.join(sibling,'secret'),path.join(f.root,'outside-file'));
  fs.symlinkSync(path.join(f.root,'index.html'),path.join(f.root,'inside.html'));
  s.on('request',(_req,res)=>{calls++;res.writeHead(200).end('allowed');});
  await listenHarness(s,f);
  const get=(url,method='GET')=>{
    const res={writeHead(code){this.code=code;return this;},end(){return this;},getHeader(){},removeHeader(){}};
    s.emit('request',{url,method,headers:{host:'127.0.0.1:8785'}},res);return res.code;
  };
  try {
    for(const url of ['/../site-sibling/secret','/%2e%2e/site-sibling/secret','/outside/secret','/outside-file','//outside','/a\\b','/%00']) assert.equal(get(url),403,url);
    assert.equal(get('/%ZZ'),400);assert.equal(get('/api/not-a-file'),404);assert.equal(get('/index.html','POST'),405);
    assert.equal(calls,0);assert.equal(get('/inside.html'),200);assert.equal(get('/index.html?x=1'),200);assert.equal(calls,2);
  } finally {await close(s);}
});
test('CSP fixture source hash is unchanged but decorated HTTP bytes are explicitly different', async t => {
  const f=fixture(t), s=new FakeServer(), file=path.join(f.root,'index.html');
  const source='<html><head><meta http-equiv="Content-Security-Policy" content="script-src &apos;none&apos;; style-src &apos;none&apos;"></head><body>frozen</body></html>';
  fs.writeFileSync(file,source);
  const hash=()=>require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex');const before=hash();
  s.on('request',(_req,res)=>{res.writeHead(200,{'content-type':'text/html','Content-Security-Policy':"script-src 'none'; style-src 'none'"});res.end(fs.readFileSync(file));});
  await listenHarness(s,f);
  try {
    const res={headers:{},getHeader(k){return this.headers[k];},removeHeader(k){delete this.headers[k];},writeHead(code,h){this.code=code;Object.assign(this.headers,h);return this;},end(body){this.body=body;return this;}};
    s.emit('request',{url:'/',method:'GET',headers:{host:'127.0.0.1:8785'}},res);
    assert.equal(hash(),before);assert.notEqual(res.body,source);
    assert.equal(res.headers['Content-Security-Policy'],"script-src 'none'; style-src 'none'");
    assert.match(res.body,/<script>/); // Requires browser CSP validation, not an equivalence assertion.
  } finally {await close(s);}
});
for(const failure of ['launch','newContext-and-close']){
  test(`actual input-mapping caller releases identity on ${failure} and preserves primary error`,async t=>{
    const f=fixture(t), s=new FakeServer(), primary=Error(failure);
    const {main}=require('../harness/check-input-mapping');
    let closed=false;
    await assert.rejects(main({root:f.root,startServer:()=>listenHarness(s,f),launch:async()=>{
      if(failure==='launch')throw primary;
      return {newContext:async()=>{throw primary;},close:async()=>{closed=true;throw Error('secondary browser close');}};
    }}),error=>error===primary);
    assert(!s.listening);assert(!fs.existsSync(f.state));assert(!fs.existsSync(f.lock));
    assert.equal(closed,failure!=='launch');
  });
}
test('cleanup attempts server after context and browser rejection and reports failure', async()=>{
  const {closeHarness}=require('../dev/harness-server'),calls=[];
  await assert.rejects(closeHarness({close:async()=>{calls.push('browser');throw Error('browser');}},
    {closeAllConnections(){calls.push('connections');},close(cb){calls.push('server');cb(Error('server'));}},
    undefined,{close:async()=>{calls.push('context');throw Error('context');}}),
  error=>error instanceof AggregateError && error.errors.length===3);
  assert.deepEqual(calls,['context','browser','connections','server']);
});
test('explicit audio fixture executes public-safe availability without changing Host or source file',()=>{
  const {publicSafeAudioFixture}=require('../harness/analyze-aurora-foreground-audio-balance');
  const file=path.resolve(__dirname,'../../src/js/00-boot.js');
  const source=fs.readFileSync(file,'utf8');
  const original=source.match(/function referenceAudioPubliclyAvailable\(\)\{[\s\S]*?\n\}/)[0];
  const context={BUILD_INFO:{publicArtifactBoundaryEnabled:true,releaseChannel:'development'},location:{hostname:'127.0.0.1'}};
  assert.equal(vm.runInNewContext(original+';referenceAudioPubliclyAvailable()',context),true);
  assert.equal(vm.runInNewContext(publicSafeAudioFixture(original)+';referenceAudioPubliclyAvailable()',context),false);
  assert.equal(context.location.hostname,'127.0.0.1');assert.equal(fs.readFileSync(file,'utf8'),source);
  assert.throws(()=>publicSafeAudioFixture('unrecognized bundle'),/exactly one/);
  assert.throws(()=>publicSafeAudioFixture(original+original),/exactly one/);
});
test('real fixture serves identity and injected HTML; never touches PHP8787', {skip:process.env.AURORA_HARNESS_REAL_FIXTURE !== '1'}, async t => {
  const shared=path.join(os.homedir(),'.config/aurora');
  if(fs.existsSync(path.join(shared,'server.json'))||fs.existsSync(path.join(shared,'server.lock'))) { t.skip('Human preview/lease exists; no real fixture');return; }
  fs.mkdirSync(shared,{recursive:true});
  await core.lock(path.join(shared,'server.lock'),async()=>{
  if(fs.existsSync(path.join(shared,'server.json'))) { t.skip('Preview acquired state; refusing fixture');return; }
  const f=fixture(t), s=http.createServer((_req,res)=>{res.writeHead(200,{'content-type':'text/html'});res.end('<html><head><title>old</title></head><body>fixture</body></html>');});
  // Never even attempt a bind on the legacy PHP port, including fallback.
  const listen=s.listen;s.listen=function(port,...args){if(port===8787)throw Error('Forbidden test bind8787');return listen.call(this,port,...args);};
  const {port}=await listenHarness(s,f);
  try {
    const get=url=>new Promise((resolve,reject)=>{http.get(localUrl(port,url),res=>{let body='';res.on('data',d=>body+=d);res.on('end',()=>resolve({code:res.statusCode,body}));}).on('error',reject);});
    const who=JSON.parse((await get('/whoami')).body);assert.equal(who.version,'1234abcd');assert.equal(who.mode,'harness');assert(!('token' in who));
    const page=await get('/');assert.equal(page.code,200);assert(page.body.includes(`<title>old - aurora :${port}</title>`));
    assert.equal((await get('/__aurora_stop')).code,403);
  } finally {await close(s);}
  });
});
