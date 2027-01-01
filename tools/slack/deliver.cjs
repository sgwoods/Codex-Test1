const fs = require('node:fs');
const {join} = require('node:path');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {channel} = require('./check.cjs');
const {windowFor} = require('../digest/review.cjs');

async function deliver(root,period,approval,call,now=new Date()) {
  const cutoff = windowFor(period,now).end;
  const date = cutoff.slice(0,10);
  const base = join(root,period+'-'+date);
  const text = fs.readFileSync(base+'.slack.txt','utf8');
  const title = 'Aurora Commander | '+(period==='weekly'?'Weekly':'Daily')+' | '+date;
  if (!text.startsWith(title+'\n') || /[<>@]|https?:/i.test(text) || text.length>900)
    throw Error('Unexpected preview');
  const digest = createHash('sha256').update(text).digest('hex');
  if (!approval) return {text,digest};
  if (approval !== digest) throw Error('Approval does not match preview');
  const {channel:c} = await call('conversations.info',{channel});
  if (c?.id !== channel || c.name !== 'cto-galaga-game' || !c.is_member || c.is_archived)
    throw Error('Channel mismatch');
  // A replacement Mac may not have the original sender's local receipts.
  const prior = await call('conversations.history',{
    channel,oldest:Date.parse(cutoff)/1000,inclusive:true,limit:100
  });
  if (!Array.isArray(prior.messages) || prior.has_more || prior.response_metadata?.next_cursor)
    throw Error('Incomplete Slack history; reconcile manually');
  if (prior.messages.some(m=>m.text?.split('\n',1)[0]===title))
    throw Error('Report already present; reconcile manually');
  // Retain the reservation even when Slack acceptance is uncertain.
  fs.writeFileSync(base+'.reserved',digest,{flag:'wx',mode:0o600});
  const sent = await call('chat.postMessage',{channel,text,mrkdwn:false,unfurl_links:false,unfurl_media:false});
  if (sent.channel !== channel || !sent.ts || !sent.message?.bot_id) throw Error('Check Slack manually');
  const history = await call('conversations.history',{channel,oldest:sent.ts,inclusive:true,limit:10});
  if (!history.messages.some(m=>m.ts===sent.ts && m.text===text && m.bot_id===sent.message.bot_id))
    throw Error('Check Slack manually');
  fs.writeFileSync(base+'.verified',sent.ts,{flag:'wx',mode:0o600});
  return {verified:true};
}

if (require.main===module) {
  const [period,flag,approval,...extra] = process.argv.slice(2);
  if (extra.length || (flag!==undefined && (flag!=='--approved' || !approval)))
    throw Error('Expected daily|weekly [--approved SHA256]');
  let token;
  async function call(method,params) {
    token ??= execFileSync('/usr/bin/security',['find-generic-password','-a',channel,
      '-s','Aurora Commander Slack','-w'],{encoding:'utf8',timeout:60000,stdio:'pipe'}).trim();
    const write = method==='chat.postMessage';
    const response = await fetch('https://slack.com/api/'+method+(write?'':'?'+new URLSearchParams(params)),{
      method:write?'POST':'GET',body:write?JSON.stringify(params):undefined,
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json; charset=utf-8'},
      redirect:'error',signal:AbortSignal.timeout(15000)
    });
    const data = await response.json();
    if (!response.ok || !data.ok) throw Error('Slack failed');
    return data;
  }
  deliver(join(require('node:os').homedir(),'Library/Application Support/Aurora/Digest'),period,approval,call)
    .then(console.log).catch(err=>{
      console.error(err.code==='ENOENT'?'No preview: check quiet window or missing draft':'Stopped; inspect reservation and Slack before retry.');
      process.exitCode=1;
    });
}
module.exports = {deliver};
