// Keep telemetry independent of score submission and signed-in sessions.
var sendPlatformCount;
var metricsEnabled=()=>false;
function platformMetric(event,game='platform',mode='human',stage=0,duration=0){
 try{sendPlatformCount?.(event,game,mode,stage,duration);}catch{}
}
(function(){
 if('{{PLATFORM_ANALYTICS}}'!=='on'||HARNESS_SUPABASE_BYPASS||!SUPABASE_URL||!SUPABASE_ANON_KEY)return;
 const lane={development:'dev','production beta':'beta',production:'production'}[RELEASE_CHANNEL];
 const panel=document.getElementById('usagePanel'), toggle=document.getElementById('usageConsent');
 if(!lane||!panel||!toggle)return;
 const key='platinum.usage.v1.'+lane;
 const events=new Set(['platform_open','game_selected','game_started','stage_reached','game_completed','game_abandoned','watch_started','replay_started','runtime_error']);
 const modes=new Set(['human','watch','rival','demo','test','replay']);
 let opened=false, recent=[], failedUntil=0;
 function enabled(){
  try{return localStorage.getItem(key)==='yes';}catch{return false;}
 }
 metricsEnabled=enabled;
 sendPlatformCount=(event,game,mode,stage,duration)=>{
  if(!enabled()||!events.has(event)||!modes.has(mode)||mode==='test'||mode==='demo')return;
  if(!['platform','aurora-galactica','galaxy-guardians-preview'].includes(game))return;
  const now=Date.now();
  if(now<failedUntil)return;
  recent=recent.filter(t=>now-t<60000);
  if(recent.length>=30)return;
  recent.push(now);
  const bounded=(n,max)=>Number.isFinite(n)?Math.min(max,Math.max(0,Math.floor(n))):0;
  const body=JSON.stringify({p_event:event,p_game:game,p_mode:mode,p_stage:bounded(stage,999),
   p_duration:event==='game_completed'||event==='game_abandoned'?bounded(duration,86400):0,
   p_build:BUILD,p_lane:lane});
  // Only a signed-in human start needs account deduplication.
  if(event==='game_started'&&['human','rival'].includes(mode)&&typeof LEADERBOARD!=='undefined'
     &&LEADERBOARD.user?.id&&!LEADERBOARD.user.is_anonymous&&LEADERBOARD.client){
   Promise.resolve(LEADERBOARD.client.rpc('record_platform_metric',JSON.parse(body)))
    .then(({error})=>{if(error)failedUntil=Date.now()+60000;})
    .catch(()=>{failedUntil=Date.now()+60000;});
   return;
  }
  fetch(SUPABASE_URL+'/rest/v1/rpc/record_platform_metric',{
   method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
   priority:event==='game_abandoned'?'high':'auto',
   headers:{apikey:SUPABASE_ANON_KEY,'Content-Type':'application/json'},body
  }).then(res=>{if(!res.ok)failedUntil=Date.now()+60000;}).catch(()=>{failedUntil=Date.now()+60000;});
 };
 function sync(){
  toggle.checked=enabled();
  if(!toggle.checked&&typeof discardMetricRun==='function')discardMetricRun();
  if(toggle.checked&&!opened){opened=true;platformMetric('platform_open');}
 }
 toggle.addEventListener('change',()=>{
  try{localStorage.setItem(key,toggle.checked?'yes':'no');}catch{}
  sync();
 });
 window.addEventListener('storage',sync);
 panel.hidden=false;
 sync();
})();
