// Run from a private directory with a separate bare Git cache.
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const {windowFor, load, draft, preview} = require('./review.cjs');

function pending(now, exists) {
  const daily = windowFor('daily', now);
  const ranges = [daily];
  // Retry the latest Monday through the week, starting with the first trial Monday.
  const weekly = windowFor('weekly', now);
  if (weekly.end >= '2027-01-04') ranges.push(weekly);
  return ranges.map(range => ({range, name:range.period+'-'+range.end.slice(0,10)+'.txt'}))
    .filter(({name}) => !exists(name));
}

if (require.main === module) {
  process.umask(0o077);
  process.chdir(__dirname);
  const now = new Date();
  const jobs = pending(now,fs.existsSync);
  if (jobs.length) {
    process.env.GIT_DIR = __dirname+'/cache.git';
    process.env.GIT_TERMINAL_PROMPT = '0';
    process.env.GH_REPO = 'sgwoods/Codex-Test1';
    const git = (...args) => execFileSync('git',args,{stdio:'pipe'});
    if (!fs.existsSync('cache.git')) git('init','--bare','cache.git');
    git('fetch','--quiet','--filter=blob:none','https://github.com/sgwoods/Codex-Test1.git',
      '+refs/heads/main:refs/heads/main');
    const data = load(jobs.at(-1).range.start);
    for (const {name,range} of jobs) {
      const text = 'Collected '+now.toISOString()+'\n'+draft(range,data)+'\n';
      const summary = preview(range,data);
      if (summary) {
        const target = name.replace('.txt','.slack.txt');
        fs.writeFileSync(target+'.tmp',summary,{mode:0o600});
        fs.renameSync(target+'.tmp',target);
      }
      fs.writeFileSync(name+'.tmp',text,{mode:0o600});
      fs.renameSync(name+'.tmp',name);
      console.log('Created '+name);
    }
  }
}
module.exports = {pending};
