const {execFileSync} = require('node:child_process');
const zone = new Intl.DateTimeFormat('en-CA', {
  timeZone:'America/Toronto', year:'numeric', month:'numeric', day:'numeric',
  hour:'numeric', hourCycle:'h23'
});
const parts = date => Object.fromEntries(zone.formatToParts(date).map(p => [p.type, Number(p.value)]));

function windowFor(period, now = new Date()) {
  if (!['daily','weekly'].includes(period)) throw Error('Usage: node tools/digest/review.cjs daily|weekly');
  const {year, month, day, hour} = parts(now);
  // Noon UTC is always the same calendar day in Toronto. Resolve each offset independently.
  const noon = new Date(Date.UTC(year, month-1, day - Number(hour < 9), 12));
  const weekly = period === 'weekly';
  if (weekly) noon.setUTCDate(noon.getUTCDate() - (noon.getUTCDay()+6)%7);
  function boundary() {
    return new Date(+noon + (9-parts(noon).hour)*3600000).toISOString();
  }
  const end = boundary();
  noon.setUTCDate(noon.getUTCDate() - (weekly ? 7 : 1));
  return {period, start:boundary(), end};
}

function preview({period,start,end}, {pulls,issues,commits}) {
  const inside = t => Date.parse(t) >= Date.parse(start) && Date.parse(t) < Date.parse(end);
  const opened = pulls.filter(p=>inside(p.created_at));
  const merged = pulls.filter(p=>inside(p.merged_at));
  const main = commits.filter(c=>inside(c.date)).length;
  const events = issues.filter(i=>!i.pull_request && [i.created_at,i.closed_at].some(inside));
  const active = main || opened.length || merged.length || events.length;
  // Only fixed vocabulary and counts may cross into the shared channel.
  const themes = [['Player experience',/player|gameplay|hud|replay/i],
    ['Feedback and support',/feedback|triage|slack|digest/i],
    ['Release quality',/release|test|verification|production/i],
    ['Recovery and portability',/archive|recovery|restore|portability/i],
    ['Usage reporting',/analytics|telemetry|usage reporting/i]];
  const focus = themes.filter(([,re])=>merged.some(p=>re.test(p.title))).map(([label])=>label);
  const lines = ['Aurora Commander | '+(period==='weekly'?'Weekly':'Daily')+' | '+end.slice(0,10),
    'Through 09:00 Toronto | First-parent commits: '+main+' | PRs opened: '+opened.length+
      ' | Merged: '+merged.length+' | Issues opened or closed: '+events.length];
  if (focus.length) lines.push('Merged work (not necessarily released): '+focus.join(', ')+'.');
  if (period==='weekly') {
    const feedback = issues.filter(i=>!i.pull_request && [i.created_at,i.updated_at,i.closed_at].some(inside)
      && i.labels?.some(l=>['feedback','triage'].includes(l.name)));
    if (feedback.length) lines.push('Feedback activity: '+feedback.length+' tagged issues. Review continues.');
    if (feedback.length) return lines.join('\n');
  }
  return active ? lines.join('\n') : '';
}

function draft({period,start,end}, {url, pulls, issues, commits, verifiedReleases=[]}) {
  const inside = t => Date.parse(t) >= Date.parse(start) && Date.parse(t) < Date.parse(end);
  const merged = pulls.filter(p => inside(p.merged_at));
  const opened = pulls.filter(p => inside(p.created_at));
  const issueEvents = issues.filter(i => !i.pull_request && [i.created_at,i.closed_at].some(inside));
  const main = commits.filter(c => inside(c.date));
  const releases = verifiedReleases.filter(r => inside(r.date));
  const landed = new Set(pulls.filter(p => p.merged_at).map(p => p.merge_commit_sha));
  const direct = commits.filter(c => inside(c.date) && !landed.has(c.sha));
  const changed = issues.filter(i => !i.pull_request && [i.created_at,i.closed_at,i.updated_at].some(inside));
  const open = issues.filter(i => !i.pull_request && i.state === 'open');
  const clean = s => s.replace(/\s+/g,' ').trim();
  const item = i => '#' + i.number + ' ' + clean(i.title) + ' ' + i.html_url;
  const lines = ['Draft: '+period+' engineering | 09:00 Toronto ['+start+', '+end+')', url];
  function section(name, rows) {
    lines.push('',name+' ('+rows.length+')', ...rows.map(x => '- '+x));
  }
  lines.push('First-parent commits: '+main.length+'; PRs opened: '+opened.length+
    '; merged: '+merged.length+'; issues opened or closed: '+issueEvents.length);
  lines.push(preview({period,start,end},{pulls,issues,commits}) || releases.length
    ? 'Slack: human review required; do not forward this draft.'
    : 'Slack: skip (quiet window).');
  section('PRs opened in window', opened.map(item));
  section('Verified releases supplied', releases
    .map(r => [r.lane,r.version,r.playUrl].join(' ')));
  section('Merged (not release evidence)', merged.map(item));
  section('Possible direct pushes (unmatched first-parent commits)', direct.map(c =>
    clean(c.title)+' '+url+'/commit/'+c.sha));
  section('Research / proposals (not merged by cutoff)', pulls.filter(p =>
    (!p.merged_at || Date.parse(p.merged_at) >= Date.parse(end)) &&
    [p.created_at,p.updated_at,p.closed_at].some(inside)).map(item));
  section('Issue activity', changed.map(i => i.state+' '+item(i)));
  lines.push('', 'Open issues now: '+open.length+'. Review active requests above before sharing.');
  if (period === 'weekly') {
    section('Outstanding tagged feedback now', open.filter(i =>
      i.labels?.some(l=>['feedback','triage'].includes(l.name))).map(item));
    lines.push('Review: select up to five highlights. Verify fixes, release status, risks and next steps before sharing.');
    const links = [];
    for (const p of merged) {
      for (const i of issues) {
        if (!i.pull_request && new RegExp('\\b(?:fix(?:es|ed)?|clos(?:e|es|ed)|resolv(?:e|es|ed))\\s+#'+i.number+'\\b','i').test(p.title+'\n'+(p.body||'')))
          links.push(item(i)+' -> '+p.html_url);
      }
    }
    section('Feedback references in merged PRs (verify fixes)', links);
  }
  return lines.join('\n');
}

function historicalWindow(period, end) {
  // Late afternoon UTC is after 09:00 on the same Toronto calendar date.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(end)) throw Error('Expected --end YYYY-MM-DD');
  const range = windowFor(period,new Date(end+'T17:00:00Z'));
  if (!range.end.startsWith(end)) throw Error('Invalid date or non-Monday weekly end');
  return range;
}

function load(start) {
  const run = (cmd,...args) => execFileSync(cmd,args,{encoding:'utf8',maxBuffer:128*1024*1024});
  const api = path => JSON.parse(run('gh','api','repos/{owner}/{repo}'+path,'--paginate','--slurp')).flat();
  const [repo] = api('');
  const branch = encodeURIComponent(repo.default_branch);
  const [tip] = api('/branches/'+branch);
  const log = run('git','log','--first-parent','--since-as-filter='+start,
    '--format=%H%x09%cI%x09%s',tip.commit.sha,'--');
  const commits = log.split('\n').filter(Boolean).map(line => {
    const [sha,date,...title] = line.split('\t');
    return {sha,date,title:title.join(' ')};
  });
  return {url:repo.html_url, commits, pulls:api('/pulls?state=all&per_page=100'),
    issues:api('/issues?state=all&per_page=100')};
}

if (require.main === module) {
  const [period,...args] = process.argv.slice(2);
  const index = args.indexOf('--end');
  const range = index < 0 ? windowFor(period) : historicalWindow(period,args.splice(index,2)[1]);
  if (args.length > 1 || args[0]?.startsWith('-')) throw Error('Expected [--end YYYY-MM-DD] [releases.json]');
  // Optional private JSON array of manually verified {date,lane,version,playUrl}.
  const verifiedReleases = args.length ? JSON.parse(require('node:fs').readFileSync(args[0],'utf8')) : [];
  console.log(draft(range,{...load(range.start),verifiedReleases}));
}
module.exports = {windowFor,historicalWindow,draft,load,preview};
