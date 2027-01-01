const {execFileSync} = require('node:child_process');
const {windowFor,historicalWindow} = require('../digest/review.cjs');
const channel = 'C0AKM7KBW8N';

function client(token) {
  if (!/^xoxb-[\w-]+$/.test(token)) throw Error('Invalid bot credential');
  return async (method, params) => {
    const url = new URL('https://slack.com/api/' + method);
    url.search = new URLSearchParams({channel,...params});
    const response = await fetch(url, {
      headers:{Authorization:'Bearer ' + token}, redirect:'error', signal:AbortSignal.timeout(15000)
    });
    if (!response.ok) throw Error('Slack HTTP ' + response.status);
    const result = await response.json();
    if (!result.ok) throw Error(['not_in_channel','missing_scope','invalid_auth','channel_not_found'].includes(result.error)
      ? result.error : 'Slack request failed');
    return result;
  };
}

async function check(call, period, now = new Date(), cutoff) {
  const range = cutoff === undefined ? windowFor(period,now) : historicalWindow(period,cutoff);
  if (Date.parse(range.end) > +now) throw Error('Future cutoff');
  const {channel:info} = await call('conversations.info',{});
  if (info?.id !== channel || info.name !== 'cto-galaga-game' || !info.is_member || info.is_archived)
    throw Error('Expected active channel membership');
  const start = Date.parse(range.start)/1000, end = Date.parse(range.end)/1000;
  const latest = Math.min(+now/1000,end+3600);
  const heading = period === 'daily'
    ? /Codex-Test1(?:\s+Daily|:\s+last 24 hours)\b/i
    : /Codex-Test1\s+Weekly\b/i;
  const seen = new Set();
  let cursor = '', posts = 0, candidates = 0;
  for (let page = 0; page < 50; page++) {
    const data = await call('conversations.history',{
      oldest:start,latest,inclusive:true,limit:100,...(cursor ? {cursor} : {})
    });
    for (const m of data.messages) {
      const ts = Number(m.ts);
      if (!Number.isFinite(ts)) throw Error('Invalid timestamp');
      if (seen.has(m.ts) || ts < start || ts > latest) continue;
      seen.add(m.ts);
      if (ts < end) posts++;
      else if (m.bot_id) {
        if (heading.test(m.text) || m.blocks?.some(b=>heading.test(b.text?.text))) candidates++;
      }
    }
    cursor = data.response_metadata?.next_cursor;
    if (!cursor && !data.has_more) return {...range,posts,candidates};
    if (!cursor) break;
  }
  throw Error('Incomplete Slack history');
}

if (require.main === module) {
  (async () => {
    const period = process.argv[2] || 'daily';
    if (!['daily','weekly'].includes(period)) throw Error('Use daily or weekly');
    const args = process.argv.slice(3);
    if (args.length && (args.length !== 2 || args[0] !== '--end')) throw Error('Expected --end YYYY-MM-DD');
    let token;
    try {
      token = execFileSync('/usr/bin/security',['find-generic-password','-a',channel,
        '-s','Aurora Commander Slack','-w'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
    } catch (err) {
      if (err.status === 44) throw Error('Aurora bot entry not found; run swift tools/slack/setup.swift in Terminal');
      throw Error('Keychain read failed; check access in an unlocked macOS session');
    }
    console.log(await check(client(token),period,new Date(),args[1]));
  })().catch(err => {
    console.error(err instanceof SyntaxError ? 'Invalid Slack response' : err.message);
    process.exitCode = 1;
  });
}
module.exports = {check,channel};
