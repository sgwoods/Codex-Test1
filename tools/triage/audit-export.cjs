// Offline counts only. Never follow attachment URLs or emit player text.
const {execFileSync} = require('node:child_process');
const zip = require('node:path').resolve(process.argv[2]);
const read = (...args) => execFileSync('unzip',args,{encoding:'utf8',maxBuffer:128*1024*1024});
const members = read('-Z1',zip).split('\n');
function rows(resource) {
  const files = members.filter(name => name.startsWith(resource+'/') && /\/\d+\.jsonl$/.test(name));
  if (!files.length) throw Error('Missing '+resource);
  return files.flatMap(file => read('-p',zip,file).split('\n').filter(Boolean).map(line => {
    try { return JSON.parse(line); } catch { throw Error('Invalid '+resource+' record'); }
  }));
}
const topics = rows('topics'), groups = rows('groups'), messages = rows('messages');
const ids = new Set(messages.map(m => m.id));
const attachments = messages.flatMap(m => m.attachments || []);
const linked = topics.map(t => ({
  topic:t, messages:groups.filter(g => g.topic?.topicId === t.id).flatMap(g => g.messages)
}));
const complete = linked.filter(({topic:t,messages:ms}) =>
  t.title && t.summary && ms.length && ms.every(m => ids.has(m.id)) &&
  new Set(ms.map(m => m.id)).size === t.messageCount && ms.some(m => m.content));
console.log(JSON.stringify({topics:topics.length, groups:groups.length,messages:messages.length,
  topicsWithGroups:linked.filter(t => t.messages.length).length,
  topicsWithSummaryAndMatchingMessageCount:complete.length,
  attachmentReferences:attachments.length,attachmentIds:new Set(attachments.map(a => a.id)).size,
  attachmentUrls:new Set(attachments.map(a => a.url)).size}));
if (!complete.length || complete.length !== topics.length) process.exitCode = 1;
