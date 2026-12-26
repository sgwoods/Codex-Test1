'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const vm = require('node:vm');
const {spawn} = require('node:child_process');
const api = require('../dev/local-server');
const cli = path.resolve(__dirname,'../dev/local-server.js');
const sleep = ms => new Promise(r => setTimeout(r,ms));
test.before(async()=>{
  for(const port of [8780,8785,8789]){
    const server=http.createServer();
    await new Promise((resolve,reject)=>{
      server.once('error',()=>reject(Error(`Localhost tests require free127.0.0.1:${port}; existing owner was not stopped. Close your preview explicitly or use isolated CI.`)));
      server.listen(port,'127.0.0.1',()=>server.close(resolve));
    });
  }
});
function temp(t){
  const dir=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'aurora-server-test-')));
  t.after(async()=>{
    const state=path.join(dir,'config/aurora/server.json');
    if(fs.existsSync(state))await api.stopRecorded(JSON.parse(fs.readFileSync(state)));
    fs.rmSync(dir,{recursive:true,force:true});
  });
  return dir;
}
function fixture(t){
  const dir=temp(t),root=path.join(dir,'site'),config=path.join(dir,'config');fs.mkdirSync(root);fs.mkdirSync(config);
  fs.writeFileSync(path.join(root,'index.html'),'<html><head><title>Old</title><link rel="icon" href="old.ico"></head><body>game</body></html>');
  fs.writeFileSync(path.join(root,'other.html'),'<html><head><title>Other</title></head><body>other</body></html>');
  fs.writeFileSync(path.join(root,'build-info.json'),JSON.stringify({version:'package.1',versionLine:'test.1',shortCommit:'1234abcd',dirty:true}));
  return {dir,root,config,state:path.join(config,'aurora/server.json')};
}
function launch(f,args=[],entrypoint=cli){
  const child=spawn(process.execPath,[entrypoint,'--config-dir',f.config,'--root',f.root,...args],{stdio:['ignore','pipe','pipe']});
  child.output='';child.stdout.on('data',b=>child.output+=b);child.stderr.on('data',b=>child.output+=b);
  child.done=new Promise(resolve=>child.on('exit',(code,signal)=>resolve({code,signal,output:child.output})));
  return child;
}
async function ready(child){
  for(let i=0;i<150;i++){
    if(child.output.includes('aurora running at http://127.0.0.1:'))return;
    if(child.exitCode!==null)throw Error(child.output);
    await sleep(30);
  }
  throw Error('Server readiness timeout: '+child.output);
}
async function listen(t,handler,port){
  assert(api.PORTS.includes(port),'Test listeners must use an explicit Aurora block port');
  const server=http.createServer(handler);
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});
  t.after(()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve);}));return server;
}
function fetchLocal(port,url='/',options={}){
  return new Promise((resolve,reject)=>{
    const req=http.request({host:'127.0.0.1',port,path:url,agent:false,...options},res=>{let body='';res.on('data',b=>body+=b);res.on('end',()=>resolve({status:res.statusCode,body,headers:res.headers}));});
    req.on('error',reject);req.end(options.body);
  });
}

test('registry preserves other projects, header and comments; warns on overlap; serializes writers',async t=>{
  const config=temp(t),file=path.join(config,'local-ports.tsv'),warnings=[];
  const other='other\t8788-8799\t8790\t/other';
  fs.writeFileSync(file,api.HEADER+'\n# preserved\n'+other+'\naurora\t1-2\t1\t/old\n');
  await Promise.all([api.register(config,'/first',s=>warnings.push(s)),api.register(config,'/second',s=>warnings.push(s))]);
  const lines=fs.readFileSync(file,'utf8').split('\n');
  assert.equal(lines[0],api.HEADER);assert(lines.includes(other));assert(lines.includes('# preserved'));
  assert.equal(lines.filter(l=>l.startsWith('aurora\t')).length,1);assert.equal(warnings.length,2);
});
test('registry keeps an existing alternate header and adds the agreed header only when missing',async t=>{
  for(const [initial,header] of [['name\tports\tdefault\trepo\nother\t8790-8799\t8795\t/o\n','name\tports\tdefault\trepo'],['other\t8790-8799\t8795\t/o\n',api.HEADER],['',api.HEADER]]){
    const config=temp(t),file=path.join(config,'local-ports.tsv');
    if(initial)fs.writeFileSync(file,initial);
    await api.register(config,'/repo',()=>{});
    const lines=fs.readFileSync(file,'utf8').trimEnd().split('\n');
    assert.equal(lines[0],header);assert.equal(lines.filter(l=>l.split('\t')[0]==='name').length,1);
    assert.equal(lines.at(-1),'aurora\t8780-8789\t8785\t/repo');
    if(initial)assert(lines.includes('other\t8790-8799\t8795\t/o'));
  }
  assert.equal(api.HEADER,'name\tfirst-last\tdefault\trepo');
});
test('local host configuration ignores external and localhost environment overrides',()=>{
  const source=fs.readFileSync(path.resolve(__dirname,'../dev/local-host-config.js'),'utf8'),module={exports:{}};
  vm.runInNewContext(source,{module,process:{env:{AURORA_LOCAL_BIND_HOST:'0.0.0.0',AURORA_LOCAL_BROWSER_HOST:'localhost'}}});
  assert.equal(module.exports.LOCAL_BIND_HOST,'127.0.0.1');assert.equal(module.exports.LOCAL_BROWSER_HOST,'127.0.0.1');
  assert.equal(module.exports.localUrl(8785,'/',{browser:true}),'http://127.0.0.1:8785/');
});
test('active harness identity refuses preview replacement without stop request',async t=>{
  const f=fixture(t),state={project:'aurora',mode:'harness',pid:process.pid,port:8785,started:'fixture',token:'a'.repeat(64)},posts=[];
  fs.mkdirSync(path.dirname(f.state));fs.writeFileSync(f.state,JSON.stringify(state));
  await listen(t,(req,res)=>{if(req.method==='POST')posts.push(req.url);res.end(JSON.stringify(state));},8785);
  try {
    const refused=await launch(f).done;assert.equal(refused.code,1);assert.match(refused.output,/Active harness/);assert.deepEqual(posts,[]);
  } finally {fs.rmSync(f.state);}
});
test('busy lock is bounded and never stolen',async t=>{
  const file=path.join(temp(t),'lock');fs.mkdirSync(file);
  await assert.rejects(api.lock(file,()=>assert.fail('entered'),50),/Lock busy/);assert(fs.existsSync(file));
});
test('suite preflight fails without disturbing an existing preview owner',async t=>{
  await listen(t,(_req,res)=>res.end('existing-owner'),8785);
  const env={...process.env};delete env.NODE_TEST_CONTEXT;
  const child=spawn(process.execPath,['--test',__filename],{env,stdio:['ignore','pipe','pipe']});
  let output='';child.stdout.on('data',data=>output+=data);child.stderr.on('data',data=>output+=data);
  const code=await new Promise(resolve=>child.once('exit',resolve));
  assert.equal(code,1,output);assert.match(output,/existing owner was not stopped/);
  assert.equal((await fetchLocal(8785)).body,'existing-owner');
});
function runHead(html){
  let value=/<title>([\s\S]*?)<\/title>/.exec(html)[1];
  class Document {}
  Object.defineProperty(Document.prototype,'title',{configurable:true,get(){return value;},set(v){value=String(v);}});
  const document=new Document(),window={};
  vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{window,document,Document});
  return {window,document};
}
test('HTML keeps app titles and appends local identity on runtime changes; injection is escaped',()=>{
  const output=api.inject('<head><title>Galaxy Guardians</title></head><body>game</body>',{port:8785,mode:'game',version:'<unsafe>'});
  assert(output.includes('<title>Galaxy Guardians - aurora :8785</title>'));assert(output.includes('&lt;unsafe&gt;'));assert(!output.includes('<unsafe>'));
  const {window,document}=runHead(output);
  assert.equal(document.title,'Galaxy Guardians - aurora :8785');
  document.title='Aurora Galactica';assert.equal(document.title,'Aurora Galactica - aurora :8785');
  document.title=document.title;assert.equal(document.title,'Aurora Galactica - aurora :8785');
  document.title='';assert.equal(document.title,'aurora :8785');
  assert.equal(window.AURORA_LOCAL_IDENTITY.mode,'game');
  assert(api.inject('<head></head><body></body>',{port:8781,version:'v'}).includes('<title>aurora :8781</title>'));
});
test('real bypass module sees only harness identity injected ahead of page scripts',()=>{
  const module=fs.readFileSync(path.resolve(__dirname,'../../src/js/04-local-identity.js'),'utf8');
  const page=`<html><head><title>Aurora Galactica</title><script>${module};result=harnessSupabaseBypassAllowed();</script></head><body></body></html>`;
  const bypass=(mode,seed)=>{
    const html=api.inject(page,{port:8785,mode,version:'v'});
    let title='';class Document {}Object.defineProperty(Document.prototype,'title',{get(){return title;},set(v){title=String(v);}});
    const context={document:new Document(),Document,location:{hostname:'127.0.0.1',port:'8785'},readPref:key=>key==='seed'?seed:null,SEED_PREF_KEY:'seed'};
    context.window=context;vm.createContext(context);
    const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match=>match[1]);
    for(const script of scripts.slice(0,2))vm.runInContext(script,context);
    return context.result;
  };
  assert.equal(bypass('game','42'),false);assert.equal(bypass('harness',''),false);assert.equal(bypass('harness','42'),true);
});
test('local label hides on protected overlap, unknown canvas and fullscreen',()=>{
  const rect=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
  const node=r=>({style:{},getBoundingClientRect:()=>r});
  const label=node(rect(0,0,200,18)),control=node(rect(10,0,40,30));
  let nodes=[],canvas=null,frame=null;
  const document={querySelector:s=>s==='[data-aurora-local]'?label:s==='canvas'?canvas:frame,querySelectorAll:()=>nodes,
    defaultView:{getComputedStyle:()=>({display:'block',visibility:'visible',opacity:'1'})},body:{classList:{contains:()=>false}}};
  api.updateLocalLabel(document);assert.equal(label.style.visibility,'visible');
  nodes=[control];api.updateLocalLabel(document);assert.equal(label.style.visibility,'hidden');
  nodes=[];canvas=node(rect(0,0,390,600));api.updateLocalLabel(document);assert.equal(label.style.visibility,'hidden');
  frame=node(rect(10,50,300,450));nodes=[frame];api.updateLocalLabel(document);assert.equal(label.style.visibility,'visible');
  document.fullscreenElement=canvas;api.updateLocalLabel(document);assert.equal(label.style.visibility,'hidden');
});
test('whoami version falls back to checkout only when served short commit is absent',async t=>{
  const f=fixture(t);fs.writeFileSync(path.join(f.root,'build-info.json'),JSON.stringify({version:'release-only'}));
  const child=launch(f);await ready(child);const state=JSON.parse(fs.readFileSync(f.state));
  try {
    const who=await api.request(state.port);assert.match(who.version,/^[a-f0-9]{8,}$/);
    assert.equal(who.version,who.checkoutSHA);assert.equal(who.buildVersion,'release-only');
  } finally {await api.stopRecorded(state);await child.done;}
});
test('recorded foreign PID, non-answer and out-of-block state never receive signals',async t=>{
  let signals=0;
  const server=await listen(t,(_req,res)=>res.end(JSON.stringify({project:'foreign',pid:process.pid})) ,8785);
  const state={project:'aurora',pid:process.pid,port:8785,started:'now',token:'a'.repeat(64)};
  await assert.rejects(api.stopRecorded(state,{signal:()=>signals++}),/foreign or not answering/);
  server.removeAllListeners('request');server.on('request',()=>{});
  await assert.rejects(api.stopRecorded(state,{signal:()=>signals++}),/foreign or not answering/);
  await assert.rejects(api.stopRecorded({...state,port:8000},{signal:()=>signals++}),/Invalid/);
  assert.equal(signals,0);
});
test('escalation reverifies identity after grace; changed identity prevents signal',async t=>{
  const state={project:'aurora',pid:process.pid,port:8785,started:'now',token:'a'.repeat(64)};let stopping=false,signals=0;
  await listen(t,(req,res)=>{
    if(req.method==='POST'){stopping=true;res.end('{"stopping":true}');}
    else res.end(JSON.stringify({...state,project:stopping?'foreign':'aurora'}));
  },8785);
  await assert.rejects(api.stopRecorded(state,{waitMs:10,signal:()=>signals++}),/identity no longer verified/);
  assert.equal(signals,0);
});
test('escalation requests authenticated self-stop without parent termination signals',async t=>{
  const state={project:'aurora',pid:process.pid,port:8785,started:'now',token:'a'.repeat(64)},signals=[],requests=[];
  await listen(t,(req,res)=>{requests.push({url:req.url,token:req.headers['x-aurora-stop-token']});res.end(JSON.stringify(req.method==='POST'?{stopping:true,forced:req.url==='/__aurora_force_stop'}:state));},8785);
  await assert.rejects(api.stopRecorded(state,{waitMs:1,signal:(pid,sig)=>signals.push([pid,sig])}),/did not exit/);
  assert.deepEqual(signals,[]);assert.equal(requests.filter(r=>r.url==='/__aurora_force_stop'&&r.token===state.token).length,1);
});
test('force-stop authenticates and invokes only server-local selfKill after acknowledgement',async t=>{
  const f=fixture(t);let killed=0;
  const server=api.createServer(f.root,{port:8785},'secret',()=>{}, {selfKill:()=>killed++});
  await listen(t,server.listeners('request')[0],8785);
  assert.equal((await fetchLocal(8785,'/__aurora_force_stop',{method:'POST'})).status,403);assert.equal(killed,0);
  assert.equal((await fetchLocal(8785,'/__aurora_force_stop',{method:'POST',headers:{'x-aurora-stop-token':'secret'}})).status,200);
  await sleep(0);assert.equal(killed,1);
});
test('real CLI serves loopback identity, containment and safe shutdown; restart reuses port',async t=>{
  const f=fixture(t),before=fs.readFileSync(path.join(f.root,'index.html'));let child=launch(f);await ready(child);
  t.after(async()=>{if(fs.existsSync(f.state)){const state=JSON.parse(fs.readFileSync(f.state));await api.stopRecorded(state);}});
  let state=JSON.parse(fs.readFileSync(f.state));assert.equal(state.port,8785);assert.equal(state.pid,child.pid);
  const who=await api.request(state.port);assert.equal(who.project,'aurora');assert.equal(who.version,'1234abcd');assert.equal(who.buildVersion,'test.1');assert(!('shortSHA' in who));assert(!('token' in who));
  for(const [file,title] of [['/','Old'],['/other.html','Other']]){const res=await fetchLocal(state.port,file);assert.equal(res.status,200);assert(res.body.includes(`<title>${title} - aurora :8785</title>`));assert(res.body.includes('data-aurora-local'));}
  fs.writeFileSync(path.join(f.dir,'secret'),'SECRET');fs.symlinkSync(path.join(f.dir,'secret'),path.join(f.root,'escape'));
  fs.symlinkSync(f.dir,path.join(f.root,'outside'));
  for(const file of ['/../secret','/%2e%2e/secret','/escape','/outside/secret','/.env','/%00','/%5csecret'])assert.equal((await fetchLocal(state.port,file)).status,403,file);
  assert.equal((await fetchLocal(state.port,'/%GG')).status,400);
  assert.equal((await fetchLocal(state.port,'/',{headers:{Host:'evil.test'}})).status,403);
  assert.equal((await fetchLocal(state.port,'/',{method:'PUT'})).status,405);
  for(const options of [{},{method:'POST'},{method:'POST',headers:{'x-aurora-stop-token':state.token,Origin:'http://evil.test'}}])assert.equal((await fetchLocal(state.port,'/__aurora_stop',options)).status,403);
  assert.equal((await fetchLocal(state.port,'/__aurora_stop',{method:'POST',headers:{'x-aurora-stop-token':'wrong'}})).status,403);
  assert.deepEqual(fs.readFileSync(path.join(f.root,'index.html')),before);
  const old=child;child=launch(f);await ready(child);await old.done;
  state=JSON.parse(fs.readFileSync(f.state));assert.equal(state.port,8785);assert.equal(state.pid,child.pid);
  const stopped=await launch(f,['--stop']).done;assert.equal(stopped.code,0,stopped.output);await child.done;assert(!fs.existsSync(f.state));
});
test('real server keeps identity during graceful drain so authenticated self-stop ends a hung copy',async t=>{
  const f=fixture(t);fs.writeFileSync(path.join(f.root,'large.webm'),Buffer.alloc(64*1024*1024));
  const child=launch(f);await ready(child);const state=JSON.parse(fs.readFileSync(f.state));
  const held=await new Promise((resolve,reject)=>{
    const req=http.get({host:'127.0.0.1',port:state.port,path:'/large.webm',agent:false},res=>{res.pause();resolve(req);});
    req.on('error',reject);
  });
  held.on('error',()=>{});
  try {
    await api.stopRecorded(state,{waitMs:300});
    const result=await child.done;assert.equal(result.signal,'SIGKILL',result.output);
  } finally {held.destroy();}
});
test('live recorded PID without matching identity refuses startup with recovery guidance',async t=>{
  const f=fixture(t);fs.mkdirSync(path.dirname(f.state));
  const state={project:'aurora',mode:'game',pid:process.pid,port:8785,started:'stale',token:'a'.repeat(64)};
  fs.writeFileSync(f.state,JSON.stringify(state));
  try {
    const result=await launch(f).done;assert.equal(result.code,1);
    assert(result.output.includes(`lsof -nP -p ${process.pid}`),result.output);assert(result.output.includes(`delete ${f.state}`),result.output);
    assert.deepEqual(JSON.parse(fs.readFileSync(f.state)),state);
  } finally {fs.rmSync(f.state);}
});
test('busy default falls back inside block and replacement retains selected port',async t=>{
  const f=fixture(t);await listen(t,(_q,r)=>r.end('foreign'),8785);
  const first=launch(f);await ready(first);let state=JSON.parse(fs.readFileSync(f.state));assert.equal(state.port,8780);
  const second=launch(f);await ready(second);await first.done;state=JSON.parse(fs.readFileSync(f.state));assert.equal(state.port,8780);
  await api.stopRecorded(state);await second.done;assert.equal((await fetchLocal(8785)).body,'foreign');
});
test('all-busy bind simulation reports holders and never attempts outside block',async t=>{
  // No real access to8787: the machine has an unrelated PHP listener there.
  const f=fixture(t),attempts=[],{EventEmitter}=require('node:events');
  const source=fs.readFileSync(cli,'utf8'),module={exports:{}};
  class BusyServer extends EventEmitter {
    listen(port,host){attempts.push({port,host});queueMicrotask(()=>this.emit('error',Object.assign(Error('busy'),{code:'EADDRINUSE'})));}
  }
  const load=name=>name==='node:http'?{createServer:()=>new BusyServer()}:name==='node:child_process'?{
    execFileSync:(command,args,options)=>command==='lsof'?'COMMAND PID USER\nforeign 123 fixture':require(name).execFileSync(command,args,options)
  }:require(name);
  vm.runInNewContext(source,{require:load,module,__dirname:path.dirname(cli),process,console,setTimeout,clearTimeout,queueMicrotask,Buffer});
  await assert.rejects(module.exports.start({config:f.config,root:f.root}),/All aurora ports[\s\S]*foreign 123/);
  assert.deepEqual(attempts.map(x=>x.port),[8785,8780,8781,8782,8783,8784,8786,8787,8788,8789]);
  assert(attempts.every(x=>x.host==='127.0.0.1'));assert(!fs.existsSync(f.state));
});
test('dead recorded PID falls back to default; cleanup cannot erase replacement state',async t=>{
  const f=fixture(t);fs.mkdirSync(path.dirname(f.state));
  fs.writeFileSync(f.state,JSON.stringify({project:'aurora',pid:2147483647,port:8789,started:'old',token:'a'.repeat(64)}));
  const child=launch(f);await ready(child);const state=JSON.parse(fs.readFileSync(f.state));assert.equal(state.port,8785);
  const replacement={...state,token:'b'.repeat(64)};fs.writeFileSync(f.state,JSON.stringify(replacement));
  await api.stopRecorded(state);await child.done;assert.deepEqual(JSON.parse(fs.readFileSync(f.state)),replacement);
});
test('concurrent startup serializes to one recorded server',async t=>{
  const f=fixture(t),a=launch(f),b=launch(f);await Promise.all([ready(a),ready(b)]);
  const state=JSON.parse(fs.readFileSync(f.state));assert([a.pid,b.pid].includes(state.pid));assert(await api.matches(state));
  const other=state.pid===a.pid?b:a;await other.done;
  await api.stopRecorded(state);await Promise.all([a.done,b.done]);assert(!fs.existsSync(f.state));
});
test('status checks all registered blocks without modifying config',async t=>{
  const config=temp(t),file=path.join(config,'local-ports.tsv');
  await listen(t,(_q,r)=>r.end(JSON.stringify({project:'other',pid:process.pid,port:8789,version:'other-v2'})),8789);
  const text=api.HEADER+'\naurora\t8780-8781\t8780\t/a\nother\t8789-8789\t8789\t/o\n';fs.writeFileSync(file,text);
  const result=await api.status(config);assert.equal(result.length,2);assert.equal(result[0].servers.length,0);assert.equal(result[1].servers[0].version,'other-v2');
  assert.equal(fs.readFileSync(file,'utf8'),text);
});
test('supported wrappers replace one preview through game, lab, demo and viewer modes',async t=>{
  const f=fixture(t);fs.copyFileSync(path.join(f.root,'index.html'),path.join(f.root,'share-embed-responsive.html'));
  fs.writeFileSync(path.join(f.root,'server.js'),'not a public viewer asset');
  let child=launch(f);await ready(child);
  t.after(async()=>{if(fs.existsSync(f.state))await api.stopRecorded(JSON.parse(fs.readFileSync(f.state)));});
  for(const [mode,relative] of [['lab','../dev/arcade-music-lab-server.js'],['demo','../dev/youtube-player-demo-server.js'],['viewer','../log-viewer/server.js'],['game','../dev/local-resume.js']]){
    const old=child;child=launch(f,[],path.resolve(__dirname,relative));await ready(child);await old.done;
    const state=JSON.parse(fs.readFileSync(f.state));assert.equal(state.pid,child.pid);assert.equal(state.port,8785);
    assert.equal((await api.request(state.port)).mode,mode);assert.equal((await fetchLocal(state.port)).status,200);
    if(mode==='viewer')assert.equal((await fetchLocal(state.port,'/server.js')).status,403);
  }
  fs.copyFileSync(path.join(f.root,'index.html'),path.join(f.root,'conformance-dashboard.html'));
  child=launch(f,['--mode','dashboard']);await ready(child);
  assert.equal((await api.request(8785)).mode,'dashboard');
  assert.equal((await fetchLocal(8785,'/')).status,200);
  assert.equal((await fetchLocal(8785,'/server.js')).status,403);
  fs.writeFileSync(path.join(f.root,'conformance-dashboard-data.json'),'{"games":[]}');
  const data=await fetchLocal(8785,'/conformance-dashboard-data.json?ts=1');
  assert.equal(data.status,200);assert.deepEqual(JSON.parse(data.body),{games:[]});
  const markdown=await fetchLocal(8785,'/RELEASE_CONFORMANCE_DASHBOARD.md');
  assert.equal(markdown.status,200);assert.match(markdown.headers['content-type'],/^text\/markdown/);assert.match(markdown.body,/^# Release Conformance Dashboard/);
  for(const url of ['/package.json','/README.md','/%2e%2e/package.json','/reference-artifacts/analyses/release-conformance-dashboard/latest.json'])
    assert.notEqual((await fetchLocal(8785,url)).status,200,url);
  child=launch(f);await ready(child);
  assert.equal((await fetchLocal(8785,'/RELEASE_CONFORMANCE_DASHBOARD.md')).status,404);
  // Missing lab assets cannot stop a working game preview.
  const missing=path.join(f.dir,'missing-lab');fs.mkdirSync(missing);
  const failed=await launch({...f,root:missing},[],path.resolve(__dirname,'../dev/arcade-music-lab-server.js')).done;
  assert.equal(failed.code,1);assert.match(failed.output,/existing preview was not replaced/);
  assert.equal((await api.request(8785)).pid,child.pid);
  for(const kind of ['directory','outside-symlink']){
    const entry=path.join(missing,'index.html');
    if(kind==='directory')fs.mkdirSync(entry);else fs.symlinkSync(path.join(f.root,'index.html'),entry);
    const bad=await launch({...f,root:missing},[],path.resolve(__dirname,'../dev/arcade-music-lab-server.js')).done;
    assert.equal(bad.code,1);assert.match(bad.output,/regular contained file/);assert.equal((await api.request(8785)).pid,child.pid);
    fs.rmSync(entry,{recursive:true});
  }
  await api.stopRecorded(JSON.parse(fs.readFileSync(f.state)));await child.done;
});
test('viewer API confines artifacts and preserves authorized clip/issue actions',async t=>{
  const f=fixture(t),artifacts=path.join(f.dir,'harness-artifacts'),run=path.join(artifacts,'run');fs.mkdirSync(run,{recursive:true});
  const outside=path.join(f.dir,'private.json');fs.writeFileSync(outside,'{"secret":true}');
  fs.writeFileSync(path.join(run,'summary.json'),JSON.stringify({files:[outside],state:{score:42}}));
  fs.symlinkSync(outside,path.join(run,'escape.json'));
  const issued=[];const app=require('../log-viewer/server').createApp({repo:f.dir,issueCreator:p=>{issued.push(p);return{url:'fixture-issue'};}});
  const server=api.createServer(f.root,{project:'aurora',port:8785,pid:process.pid,version:'fixture'},'token',()=>{}, {app,publicFiles:['index.html']});
  await listen(t,server.listeners('request')[0],8785);
  const runs=JSON.parse((await fetchLocal(8785,'/api/runs')).body);assert.equal(runs.runs[0].score,42);
  const detail=JSON.parse((await fetchLocal(8785,'/api/run?dir=run')).body);assert.equal(detail.session,null);
  for(const url of ['/artifacts/run/escape.json','/api/run?dir=../','/server.js'])assert([403,404].includes((await fetchLocal(8785,url)).status));
  const body=JSON.stringify({dataUrl:'data:image/png;base64,aGVsbG8=',runId:'fixture'});
  assert.equal((await fetchLocal(8785,'/api/clips',{method:'POST',body})).status,403);
  const headers={'x-aurora-action':'1',Origin:'http://127.0.0.1:8785'};
  const clip=await fetchLocal(8785,'/api/clips',{method:'POST',headers,body});assert.equal(clip.status,200);
  assert(fs.existsSync(JSON.parse(clip.body).file));
  assert.equal((await fetchLocal(8785,'/api/issues',{method:'POST',headers:{...headers,Origin:'http://foreign'},body:'{"title":"test"}'})).status,403);
  const issue=await fetchLocal(8785,'/api/issues',{method:'POST',headers,body:'{"title":"test"}'});assert.equal(issue.status,200);assert.equal(issued.length,1);
});
test('non-HTML HEAD reads no body; GET streams with Content-Length',async t=>{
  const f=fixture(t),file=path.join(f.root,'clip.webm');fs.writeFileSync(file,Buffer.alloc(4096,42));
  const server=api.createServer(f.root,{port:8785},'token',()=>{});await listen(t,server.listeners('request')[0],8785);
  const read=fs.promises.readFile,stream=fs.createReadStream;let streams=0;
  fs.promises.readFile=async function(target,...args){assert.notEqual(target,file,'Binary asset buffered');return read.call(this,target,...args);};
  fs.createReadStream=function(target,...args){if(target===file)streams++;return stream.call(this,target,...args);};
  try {
    const head=await fetchLocal(8785,'/clip.webm',{method:'HEAD'});assert.equal(head.body,'');assert.equal(head.headers['content-length'],'4096');assert.equal(streams,0);
    const get=await fetchLocal(8785,'/clip.webm');assert.equal(get.body.length,4096);assert.equal(streams,1);
  }finally{fs.promises.readFile=read;fs.createReadStream=stream;}
});
test('machine status uses recorded agreement identity, not legacy ports or cwd guesses',async t=>{
  const f=fixture(t),common=require('../dev/machine-common');
  const empty=await common.localServiceStatus(f.config);assert.equal(empty.game.ok,false);assert.equal(empty.viewer.supported,true);
  const child=launch(f);await ready(child);const state=JSON.parse(fs.readFileSync(f.state));
  try {
    const result=await common.localServiceStatus(f.config);
    assert.equal(result.game.identity.pid,child.pid);assert.equal(result.game.identity.version,'1234abcd');assert.equal(result.game.identity.buildVersion,'test.1');
    assert.equal(result.game.url,'http://127.0.0.1:8785/');assert.equal(result.game.root_ok,false);assert.equal(result.game.ok,false);
  } finally { await api.stopRecorded(state);await child.done; }
});
test('bootstrap does not launch foreground server or unsupported auxiliaries',async()=>{
  const commands=[],messages=[];
  const source=fs.readFileSync(path.resolve(__dirname,'../dev/machine-bootstrap.js'),'utf8');
  const common={ROOT:'/fixture',MACHINE_PROFILE_FILE:'/fixture/profile',currentIdentity:()=>({}),gitStatusSummary:()=>({branch:'main',dirty:false}),
    toolChecks:()=>({npm:{ok:true},python3:{ok:true},gh:{ok:true}}),buildMachineProfile:()=>({}),writeJson:()=>{},runCommandOrThrow:(command,args)=>commands.push([command,...args])};
  vm.runInNewContext(source,{require:name=>name==='./machine-common'?common:{gatherMachineSnapshot:async()=>({readiness:{development:'ready'},next:[]})},
    console:{log:s=>messages.push(s),error:()=>assert.fail('bootstrap error')},process:{exit:()=>assert.fail('unexpected exit')},setTimeout});
  await sleep(0);
  assert(commands.length>0);assert(!commands.some(command=>command.some(arg=>/^local:|http.server/.test(arg))));
  assert(messages.some(message=>message.includes('No legacy services were started or stopped')));
});
test('repository and private roots are refused before replacing a preview',async t=>{
  const f=fixture(t);
  const result=await launch({...f,root:path.resolve(__dirname,'../..')}).done;
  assert.equal(result.code,1);assert.match(result.output,/Refusing broad/);
  const secret=path.join(f.dir,'private-artifacts');fs.mkdirSync(secret);fs.writeFileSync(path.join(secret,'index.html'),'secret');
  const privateResult=await launch({...f,root:secret}).done;assert.equal(privateResult.code,1);assert.match(privateResult.output,/Refusing broad/);
  assert(!fs.existsSync(f.state));
});
