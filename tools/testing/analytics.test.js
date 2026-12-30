const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../../src/js/06-platform-metrics'),'utf8');
function setup({flag='on',consent=false,bypass=false,fail=false}={}){
  const panel={hidden:true}, requests=[], listeners={}, storage=new Map();
  const toggle={addEventListener:(name,fn)=>listeners[name]=fn};
  if(consent)storage.set('platinum.usage.v1.production','yes');
  const ctx={HARNESS_SUPABASE_BYPASS:bypass,SUPABASE_URL:'https://test.invalid',
    SUPABASE_ANON_KEY:'public',BUILD:'test',RELEASE_CHANNEL:'production',
    document:{getElementById:id=>id==='usagePanel'?panel:toggle},
    window:{addEventListener(){}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    fetch:async(url,opts)=>{requests.push({url,...opts});if(fail)throw Error('offline');return {ok:true};}};
  vm.runInNewContext(source.replace('{{PLATFORM_ANALYTICS}}',flag),ctx);
  return {ctx,panel,requests,metric:ctx.platformMetric,choose(value){toggle.checked=value;listeners.change();}};
}
test('registered player uses session RPC only for human and rival starts',()=>{
  const s=setup({consent:true}), calls=[];
  s.ctx.LEADERBOARD={user:{id:'private'},client:{rpc:(name,args)=>{calls.push(args);return {error:null};}}};
  for(const mode of ['human','watch','rival'])s.metric('game_started','aurora-galactica',mode);
  s.ctx.LEADERBOARD.user.is_anonymous=true;
  s.metric('game_started','aurora-galactica');
  s.choose(false);
  s.ctx.LEADERBOARD.user.is_anonymous=false;
  s.metric('game_started','aurora-galactica');
  assert.deepEqual(calls.map(x=>x.p_mode),['human','rival']);
  assert.doesNotMatch(JSON.stringify([calls,s.requests]),/private/);
});
test('abandonment remains anonymous keepalive and respects current consent',()=>{
  const s=setup({consent:true});
  s.ctx.LEADERBOARD={user:{id:'private'},client:{rpc:assert.fail}};
  s.metric('game_abandoned','aurora-galactica','human',2,3);
  s.choose(false);
  s.metric('game_abandoned','aurora-galactica');
  assert.equal(s.requests.length,2);
  const r=s.requests[1];
  assert.equal(r.keepalive,true);
  assert.equal(r.priority,'high');
  assert.equal(r.credentials,'omit');
  assert.equal(r.referrerPolicy,'no-referrer');
  assert.doesNotMatch(JSON.stringify(r),/private|Authorization/);
});
test('default build and harness cannot send',()=>{
  for(const options of [{flag:'off'},{bypass:true}]){
    const s=setup({...options,consent:true});
    s.metric('game_started');
    assert.equal(s.panel.hidden,true);
    assert.equal(s.requests.length,0);
  }
});
test('opt-in, payload boundaries, no duplicate opens and opt-out',()=>{
  const s=setup();
  s.metric('platform_open');
  assert.equal(s.requests.length,0);
  s.choose(true);
  s.metric('game_started','aurora-galactica','human',1,100);
  for(const mode of ['demo','test','unknown'])s.metric('game_started','aurora-galactica',mode);
  s.metric('raw_error');
  s.choose(false);
  s.metric('runtime_error');
  s.choose(true);
  assert.equal(s.requests.length,2);
  const request=s.requests[1];
  assert.equal(request.credentials,'omit');
  assert.equal(request.referrerPolicy,'no-referrer');
  assert.equal(request.headers.Authorization,undefined);
  assert.deepEqual(JSON.parse(request.body),{p_event:'game_started',p_game:'aurora-galactica',
    p_mode:'human',p_stage:1,p_duration:0,p_build:'test',p_lane:'production'});
});
test('network failure backs off without retry; bursts bounded',async()=>{
  const offline=setup({consent:true,fail:true});
  await new Promise(resolve=>setImmediate(resolve));
  offline.metric('runtime_error');
  assert.equal(offline.requests.length,1);
  const s=setup({consent:true});
  for(let i=0;i<100;i++)s.metric('runtime_error');
  assert.equal(s.requests.length,30);
});
