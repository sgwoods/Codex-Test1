#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const BUILT_INDEX = path.join(__dirname, '..', '..', 'dist', 'dev', 'index.html');

function fail(message, payload){
  console.error(message);
  if(payload) console.error(JSON.stringify(payload, null, 2));
  process.exit(1);
}

function readFeedbackConfig(){
  const src = fs.readFileSync(BUILT_INDEX, 'utf8');
  const accessKeyMatch = src.match(/const WEB3FORMS_ACCESS_KEY='([^']+)'/);
  if(!accessKeyMatch) throw new Error('Could not locate WEB3FORMS_ACCESS_KEY in built dev output');
  const accessKey = accessKeyMatch[1];
  return {
    accessKey,
    endpoint: 'https://api.web3forms.com/submit'
  };
}

async function main(){
  if(process.env.AURORA_ALLOW_LIVE_FEEDBACK !== 'yes') throw new Error('Live email disabled; authorize a synthetic delivery explicitly');
  const { accessKey, endpoint } = readFeedbackConfig();
  const result=await probe(accessKey,endpoint,fetch);
  console.log(JSON.stringify(result,null,2));
}

async function probe(accessKey,endpoint,send){
  if(!accessKey || accessKey.includes('{{')){
    fail('Feedback transport probe is missing WEB3FORMS_ACCESS_KEY in the built source');
  }
  const stamp = new Date().toISOString();
  const subject = '[Bug Report] Aurora delivery verification '+stamp;
  const form = new FormData();
  form.set('access_key', accessKey);
  form.set('subject', subject);
  form.set('from_name', 'Aurora Galactica');
  form.set('botcheck', '');
  form.set('type', 'Bug Report');
  form.set('title', subject.slice('[Bug Report] '.length));
  form.set('message', 'Synthetic release check. No player data. No issue triage required.');

  const response = await send(endpoint, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: form,
    redirect: 'error',
    signal: AbortSignal.timeout(15000)
  });
  const contentType = String(response.headers.get('content-type') || '').toLowerCase();
  const reply=contentType.includes('application/json') ? await response.json().catch(()=>null) : null;
  if(!response.ok || reply?.success!==true){
    throw new Error('Feedback acceptance unconfirmed: HTTP '+response.status);
  }
  return {providerAccepted:true,inboxVerified:false,subject};
}

if(require.main===module)main().catch(err => fail(err.message));
module.exports={probe};
