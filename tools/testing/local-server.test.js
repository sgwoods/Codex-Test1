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
function temp(t){ const dir=fs.mkdtempSync(path.join(os.tmpdir(),'aurora-server-test-')); t.after(()=>fs.rmSync(dir,{recursive:true,force:true})); return dir; }
function fixture(t){
  const dir=temp(t),root=path.join(dir,'site'),config=path.join(dir,'config');fs.mkdirSync(root);fs.mkdirSync(config);
  fs.writeFileSync(path.join(root,'index.html'),'<html><head><title>Old</title><link rel="icon" href="old.ico"></head><body>game</body></html>');
  fs.writeFileSync(path.join(root,'other.html'),'<html><head><title>Other</title></head><body>other</body></html>');
  fs.writeFileSync(path.join(root,'build-info.json'),JSON.stringify({version:'test.1',shortCommit:'1234abcd'}));
  return {dir,root,config,state:path.join(config,'aurora/server.json')};
}
function launch(f,args=[]){
  const child=spawn(process.execPath,[cli,'--config-dir',f.config,'--root',f.root,...args],{stdio:['ignore','pipe','pipe']});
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
    const req=http.request({host:'127.0.0.1',port,path:url,...options},res=>{let body='';res.on('data',b=>body+=b);res.on('end',()=>resolve({status:res.statusCode,body,headers:res.headers}));});
    req.on('error',reject);req.end();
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
test('busy lock is bounded and never stolen',async t=>{
  const file=path.join(temp(t),'lock');fs.mkdirSync(file);
  await assert.rejects(api.lock(file,()=>assert.fail('entered'),50),/Lock busy/);assert(fs.existsSync(file));
});
test('HTML title survives runtime title changes, injection is local and escaped',()=>{
  const output=api.inject('<head><title>old</title></head><body>game</body>',{port:8785,version:'<unsafe>',shortSHA:'abcd'});
  assert(output.includes('aurora :8785'));assert(output.includes('&lt;unsafe&gt;'));assert(!output.includes('<unsafe>'));
  let callback;const document={title:'runtime changed',head:{}};
  vm.runInNewContext(output.match(/<script>([\s\S]*?)<\/script>/)[1],{document,MutationObserver:class{constructor(cb){callback=cb;}observe(){}}});
  callback();assert.equal(document.title,'aurora :8785');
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
test('escalation is bounded and uses only the reverified recorded PID',async t=>{
  const state={project:'aurora',pid:process.pid,port:8785,started:'now',token:'a'.repeat(64)},signals=[];
  await listen(t,(req,res)=>res.end(JSON.stringify(req.method==='POST'?{stopping:true}:state)),8785);
  await assert.rejects(api.stopRecorded(state,{waitMs:1,signal:(pid,sig)=>signals.push([pid,sig])}),/did not exit/);
  assert.deepEqual(signals,[[process.pid,'SIGTERM'],[process.pid,'SIGKILL']]);
});
test('real CLI serves loopback identity, containment and safe shutdown; restart reuses port',async t=>{
  const f=fixture(t),before=fs.readFileSync(path.join(f.root,'index.html'));let child=launch(f);await ready(child);
  t.after(async()=>{if(fs.existsSync(f.state)){const state=JSON.parse(fs.readFileSync(f.state));await api.stopRecorded(state);}});
  let state=JSON.parse(fs.readFileSync(f.state));assert.equal(state.port,8785);assert.equal(state.pid,child.pid);
  const who=await api.request(state.port);assert.equal(who.project,'aurora');assert.equal(who.version,'1234abcd');assert.equal(who.buildVersion,'test.1');assert.equal(who.shortSHA,'1234abcd');assert(!('token' in who));
  for(const file of ['/','/other.html']){const res=await fetchLocal(state.port,file);assert.equal(res.status,200);assert.match(res.body,/<title>aurora :8785<\/title>/);assert(res.body.includes('data-aurora-local'));}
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
test('legacy auxiliary entrypoints refuse before filesystem or network side effects',()=>{
  for(const relative of ['../dev/arcade-music-lab-server.js','../dev/youtube-player-demo-server.js','../log-viewer/server.js']){
    const source=fs.readFileSync(path.resolve(__dirname,relative),'utf8');
    assert.throws(()=>vm.runInNewContext(source,{require:name=>{
      if(name.endsWith('/refuse-legacy-server'))return require('../dev/refuse-legacy-server');
      throw Error('Unexpected side effect dependency: '+name);
    }}),/standalone listener disabled/);
  }
});
test('machine status uses recorded agreement identity, not legacy ports or cwd guesses',async t=>{
  const f=fixture(t),common=require('../dev/machine-common');
  const empty=await common.localServiceStatus(f.config);assert.equal(empty.game.ok,false);assert.equal(empty.viewer.supported,false);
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
