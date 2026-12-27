#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawn, spawnSync} = require('node:child_process');
const {LOCAL_BIND_HOST, localOrigin, localUrl} = require('../dev/local-host-config');
const {lock, request, stopRecorded} = require('../dev/local-server');

async function main(){
  assert.equal(LOCAL_BIND_HOST, '127.0.0.1');
  assert.equal(localOrigin(8785), 'http://127.0.0.1:8785');
  assert.equal(localUrl(8780, '/', {browser:true}), 'http://127.0.0.1:8780/');
  const configPath = path.join(__dirname, '../dev/local-host-config.js');
  const override = spawnSync(process.execPath, ['-e',
    `const c=require(${JSON.stringify(configPath)});console.log(JSON.stringify([c.localOrigin(8785),c.localUrl(8785,'x',{browser:true,protocol:'https'})]));`
  ], {encoding:'utf8', env:{...process.env,AURORA_LOCAL_BIND_HOST:'127.0.0.2',AURORA_LOCAL_BROWSER_HOST:'review.localhost'}});
  assert.equal(override.status,0,override.stderr);
  assert.deepEqual(JSON.parse(override.stdout),['http://127.0.0.1:8785','https://127.0.0.1:8785/x']);
  const shared = path.join(os.homedir(),'.config/aurora');
  fs.mkdirSync(shared,{recursive:true});
  // Prevent a preview starting while the disposable-config fixture owns a port.
  await lock(path.join(shared,'server.lock'), async () => {
    assert(!fs.existsSync(path.join(shared,'server.json')), 'Preview state exists; fixture refuses to replace it');
    const config = fs.mkdtempSync(path.join(os.tmpdir(),'aurora-origin-'));
    const stateFile = path.join(config,'aurora/server.json');
    const viewer = spawn(process.execPath,[path.join(__dirname,'../log-viewer/server.js'),'--config-dir',config],
      {stdio:['ignore','pipe','pipe']});
    let stdout='', stderr='', ended=false;
    viewer.stderr.on('data',data=>{stderr+=data;});
    const exit = new Promise(resolve=>{
      viewer.once('exit',()=>{ended=true;resolve();});
      viewer.once('error',()=>{ended=true;resolve();});
    });
    try {
      const url = await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('Viewer startup timeout: '+stderr)),8000);
        viewer.once('error',e=>{clearTimeout(timer);reject(e);});
        viewer.once('exit',code=>{clearTimeout(timer);reject(Error('Viewer exited '+code+': '+stderr));});
        viewer.stdout.on('data',data=>{
          stdout+=data;
          const match=stdout.match(/^aurora running at (http:\/\/127\.0\.0\.1:878[0-9]\/)$/m);
          if(match){clearTimeout(timer);resolve(match[1]);}
        });
      });
      const state=JSON.parse(fs.readFileSync(stateFile));
      assert.equal(state.pid,viewer.pid);
      assert.equal(state.port,Number(new URL(url).port));
      const who=await request(state.port);
      assert.equal(who.pid,viewer.pid);assert.equal(who.started,state.started);
      assert.equal(who.mode,'viewer');assert.equal(who.version,who.checkoutSHA);assert(!('shortSHA' in who));assert(!('token' in who));
      for(const pathname of ['', 'api/runs']){
        const response=await fetch(new URL(pathname,url),{signal:AbortSignal.timeout(5000)});
        assert.equal(response.status,200);
        if(pathname) assert(Array.isArray((await response.json()).runs));
      }
      console.log(JSON.stringify({ok:true,bindHost:LOCAL_BIND_HOST,browserUrl:url,overrideCheck:'pass'}));
    } finally {
      if(!ended){
        assert(fs.existsSync(stateFile),'Missing viewer identity; no signal sent, inspect '+config);
        const state=JSON.parse(fs.readFileSync(stateFile));
        assert.equal(state.pid,viewer.pid,'Replacement owner; no shutdown requested');
        await stopRecorded(state);
        let timer;
        try { await Promise.race([exit,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Viewer exit unverified; retained '+config)),6000);})]); }
        finally {clearTimeout(timer);}
      }
      if(ended) fs.rmSync(config,{recursive:true,force:true});
    }
  });
}
main().catch(error=>{console.error(error.stack);process.exitCode=1;});
