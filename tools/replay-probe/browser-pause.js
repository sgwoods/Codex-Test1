'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {listenHarness} = require('../dev/harness-server');
const {withHarnessPage} = require('../harness/browser-check-util');
const repo = path.resolve(__dirname,'../..');
const git = (...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8'}).trim();
const digest = file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');

function build(tmp) {
  // Copy the builder so its __dirname-based output paths resolve inside tmp.
  for (const name of git('ls-tree','--name-only','HEAD').split('\n')) {
    if (name.startsWith('.') || ['local-dev','tools','dist'].includes(name)) continue;
    fs.symlinkSync(path.join(repo,name),path.join(tmp,name));
  }
  fs.mkdirSync(path.join(tmp,'tools'));
  fs.cpSync(path.join(repo,'tools/build'),path.join(tmp,'tools/build'),{recursive:true});
  for (const name of ['dev','harness']) {
    fs.symlinkSync(path.join(repo,'tools',name),path.join(tmp,'tools',name));
  }
  execFileSync(process.execPath,['tools/build/build-index.js'],{
    cwd:tmp,env:{PATH:process.env.PATH,HOME:tmp,
      AURORA_HARNESS_BROWSER_PATH:require('playwright-core').chromium.executablePath()},
    stdio:['ignore','ignore','inherit']
  });
  return path.join(tmp,'dist/dev');
}

// Use the allocator's separate lease directory, never the human preview lease.
function startServer(root) {
  const server=require('node:http').createServer((req,res)=>{
    const name=decodeURIComponent(req.url.split('?')[0]);
    const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css',
      '.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
    fs.readFile(path.join(root,name==='/'?'index.html':name),(err,data)=>{
      if(err) return res.writeHead(404).end();
      res.writeHead(200,{'content-type':mime[path.extname(name)]||'application/octet-stream'});
      res.end(data);
    });
  });
  return listenHarness(server,{root,config:path.join(path.dirname(root),'lease')});
}

async function check({page,browser,port,root}) {
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  const identity = await page.evaluate(async()=>({
    owner:await (await fetch('/whoami')).json(),
    build:await (await fetch('/build-info.json')).json()
  }));
  assert.equal(identity.owner.root,fs.realpathSync(root));
  assert.equal(identity.owner.pid,process.pid);
  assert.equal(identity.owner.mode,'harness');
  assert(port>=8780 && port<=8789);
  assert.equal(identity.build.commit,git('rev-parse','HEAD'));
  const report = {commit:identity.build.commit,chromium:browser.version(),port,
    index:digest(path.join(root,'index.html')),method:digest(__filename),samples:[]};
  await page.evaluate(()=>{
    window.__auroraHarnessDisableRecording=1;
    window.__platinumHarnessDisableRecording=1;
    window.__galagaHarness__.start({stage:1,ships:3,seed:1979,controlledClock:true,autoVideo:false});
    window.focusLog=[];
    for (const type of ['focus','blur']) window.addEventListener(type,e=>focusLog.push([type,e.isTrusted]));
    document.querySelector('#c').focus();
  });
  async function sample(label,seconds=0) {
    const s = await page.evaluate(seconds=>{
      if(seconds) window.__galagaHarness__.advanceFor(seconds);
      const btn=document.querySelector('#pauseToggleBtn');
      const h=window.__galagaHarness__,s=h.snapshot(),i=h.inputState();
      return {paused:h.uiState().paused,pressed:btn.getAttribute('aria-pressed'),label:btn.getAttribute('aria-label'),
        sim:s.simT,stage:s.stageClock,x:i.playerX,vx:i.playerVx,
        hold:i.inputResetHoldT,right:i.keys.includes('ArrowRight'),fire:i.keys.includes('Space'),
        shots:h.sessionEvents().filter(e=>e.type==='player_shot').length,rng:s.rngState};
    },seconds);
    report.samples.push({name:label,...s});
    assert.equal(s.pressed,String(s.paused));
    assert.equal(s.label,s.paused?'Resume game':'Pause game');
    return s;
  }
  const initial=await sample('ready',1.5);
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('Space');
  const moving=await sample('held',.12);
  assert(moving.x>initial.x && moving.vx>0 && moving.shots>initial.shots,JSON.stringify(moving));
  await page.keyboard.press('p');
  const frozen=await sample('pause');
  assert(frozen.paused && frozen.right && frozen.fire);
  assert.deepEqual(await sample('paused advance',.4),frozen);
  // Focus a real child browsing context: no fabricated blur or key events.
  await page.evaluate(()=>{
    const frame=document.createElement('iframe');
    frame.id='focusSink';
    document.body.append(frame);
    frame.contentWindow.focus();
  });
  const blurred=await sample('blur');
  assert(!blurred.right && !blurred.fire && blurred.vx===0 && blurred.hold===.24,JSON.stringify(blurred));
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('Space');
  await page.locator('#c').focus();
  assert.deepEqual(await sample('refocus',.3),blurred);
  await page.locator('#pauseToggleBtn').click({timeout:3000});
  const resumed=await sample('resume',.5);
  assert(!resumed.paused && resumed.sim>blurred.sim && resumed.hold===0);
  assert.equal(resumed.x,blurred.x);
  assert.equal(resumed.shots,blurred.shots);
  await page.keyboard.down('ArrowLeft');
  await page.keyboard.down('Space');
  const fresh=await sample('fresh',.1);
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.up('Space');
  assert(fresh.x<resumed.x && fresh.shots>resumed.shots);
  // Control: a pause by itself must not look like input loss.
  await page.locator('#c').focus();
  await page.keyboard.down('ArrowRight');
  await page.keyboard.press('p');
  const control=await sample('pause without blur',.25);
  assert(control.paused && control.right);
  await page.keyboard.press('p');
  const continued=await sample('resume without blur',.15);
  assert(!continued.paused && continued.right && continued.x>control.x);
  await page.evaluate(()=>document.querySelector('#focusSink').contentWindow.focus());
  const active=await sample('active blur');
  assert(!active.paused && !active.right && active.vx===0 && active.hold===.24);
  await page.keyboard.up('ArrowRight');
  await page.locator('#c').focus();
  const recovered=await sample('active refocus',.35);
  assert(recovered.sim>active.sim && recovered.hold===0 && recovered.x===active.x);
  report.focus=await page.evaluate(()=>focusLog);
  assert.deepEqual(report.focus,[['blur',true],['focus',true],['blur',true],['focus',true]]);
  report.resets=await page.evaluate(()=>window.__galagaHarness__.sessionEvents()
    .filter(e=>e.type==='input_state_reset' && e.reason==='window_blur')
    .map(({reason,hadKeys,hadMotion})=>({reason,hadKeys,hadMotion})));
  assert.equal(report.resets.length,2);
  assert(report.resets.every(e=>e.hadKeys && e.hadMotion));
  assert.deepEqual(errors,[]);
  return report;
}

async function main() {
  const tmp = fs.mkdtempSync(path.join(__dirname,'.pause-'));
  try {
    const root=build(tmp);
    const result=await withHarnessPage({root,offline:true,skipStart:true,seed:1979,
      args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']},check,{startServer});
    console.log(JSON.stringify(result,null,2));
  } finally {
    fs.rmSync(tmp,{recursive:true,force:true});
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
