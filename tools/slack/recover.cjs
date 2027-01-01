// One pinned Modem snapshot. Never request an export-provided URL.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {channel} = require('./check.cjs');
const hash = data => createHash('sha256').update(data).digest('hex');

function inventory(zip) {
  if (hash(fs.readFileSync(zip)) !== 'aa31a66d7c7614deb3092e3e119907ff13043b8bd43db290025ac95a6ccb282f')
    throw Error('Unexpected snapshot');
  const lines = execFileSync('unzip',['-p',zip,'messages/*.jsonl'],{encoding:'utf8',maxBuffer:128*1024*1024});
  const files = lines.trim().split('\n').map(JSON.parse)
    .filter(m=>m.sourceUrl?.includes(channel))
    .flatMap(m=>m.attachments || [])
    .filter(a=>/^F[A-Z0-9]+$/.test(a.id) && a.url.startsWith('https://files.slack.com/files-pri/')
      && a.url.split('/')[4].endsWith('-'+a.id));
  if (files.length!==9 || new Set(files.map(f=>f.id)).size!==9) throw Error('Unexpected inventory');
  return files;
}

async function recover(a,get) {
  const info = await (await get('https://slack.com/api/files.info?file='+a.id)).json();
  if (!info.ok) return ['missing_scope','invalid_auth','file_not_found','not_authed'].includes(info.error)
    ? info.error : 'unavailable';
  const f = info.file;
  if (f.id!==a.id || f.size!==a.size || f.mimetype!==a.contentType) return 'metadataMismatch';
  const html = a.contentType==='text/html';
  const u = new URL(html ? f.url_private : (f.url_private_download || f.url_private));
  if (u.origin!=='https://files.slack.com' || !u.pathname.startsWith('/files-pri/') ||
      !u.pathname.split('/')[2].endsWith('-'+a.id)) return 'unexpectedURL';
  const res = await get(u.href);
  const bytes = Buffer.from(await res.arrayBuffer());
  const type = res.headers.get('content-type')?.split(';')[0];
  // Slack email HTML is a representation, not the original email.
  if (html && f.mode==='email' && type==='text/html' && bytes.length && bytes.length<=a.size)
    return {representation:bytes};
  if (bytes.length!==a.size) return 'sizeMismatch';
  if (type!==a.contentType) return type==='text/plain' ? 'plainText' :
    type==='application/octet-stream' ? 'binaryStream' : 'contentMismatch';
  if (a.contentType==='image/png' && bytes.readBigUInt64BE()!==0x89504e470d0a1a0an) return 'badPNG';
  if (a.contentType==='application/pdf' && !bytes.toString('ascii',0,5).startsWith('%PDF-')) return 'badPDF';
  return bytes;
}

async function main() {
  const files = inventory(path.resolve(process.argv[2]));
  console.log('Confirmed 9 distinct channel references');
  if (process.argv[3]!=='--recover') return;
  process.umask(0o077);
  const token = execFileSync('/usr/bin/security',['find-generic-password','-a',channel,
    '-s','Aurora Commander Slack','-w'],{encoding:'utf8',timeout:60000,stdio:'pipe'}).trim();
  const get = async url=>{
    const res = await fetch(url,{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)});
    if (!res.ok) throw Error('Request failed');
    return res;
  };
  const root = fs.mkdtempSync(path.join(require('node:os').homedir(),'Library/Application Support/Aurora/recovery-'));
  const counts = {};
  for (const file of files) {
    const result = await recover(file,get).catch(()=> 'requestFailed');
    const row = {ref:hash(file.url),status:Buffer.isBuffer(result)?'saved':result};
    if (result.representation) {
      row.status='emailRepresentation';
      row.sha=hash(result.representation);
      row.bytes=result.representation.length;
      row.expected=file.size;
      fs.writeFileSync(path.join(root,row.ref+'.partial'),result.representation,{flag:'wx'});
    }
    if (row.status==='saved') {
      row.sha = hash(result);
      fs.writeFileSync(path.join(root,row.ref),result,{flag:'wx'});
    }
    fs.appendFileSync(path.join(root,'receipt.jsonl'),JSON.stringify(row)+'\n');
    counts[row.status]=(counts[row.status]||0)+1;
    if (['missing_scope','invalid_auth','not_authed'].includes(row.status)) break;
  }
  console.log(path.basename(root), counts);
  if (counts.saved!==9) process.exitCode=1;
}
if (require.main===module) main().catch(()=>{console.error('Check snapshot, Keychain or private destination');process.exitCode=1;});
module.exports={recover};
