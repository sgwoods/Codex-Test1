const test = require('node:test');
const assert = require('node:assert/strict');
const {check,channel} = require('./check.cjs');
const now = new Date('2026-12-31T14:45:00Z');
const info = {id:channel,name:'cto-galaga-game',is_member:true};
test('historical read caps at cutoff plus one hour and refuses future windows',async () => {
  const call = async (method,p) => {
    if (method === 'conversations.info') return {channel:info};
    assert.equal(p.latest,Date.parse('2026-12-30T15:00Z')/1000);
    return {messages:[{ts:String(p.latest-30),bot_id:'test',blocks:[{text:{text:'Codex-Test1 Daily'}}]}]};
  };
  const result = await check(call,'daily',now,'2026-12-30');
  assert.equal(result.end.slice(0,10),'2026-12-30');
  assert.equal(result.candidates,1);
  await assert.rejects(check(call,'daily',now,'2027-01-01'),/Future/);
});
test('wrong channel or missing membership stops before history',async () => {
  for (const change of [{id:'other'},{name:'other'},{is_member:false},{is_archived:true}])
    await assert.rejects(check(async method => {
      assert.equal(method,'conversations.info');
      return {channel:{...info,...change}};
    },'daily',now),/membership/);
});
test('split delivery window, deduplicate pages, suppress private content',async () => {
  const end = Date.parse('2026-12-31T14:00Z')/1000;
  const message = {ts:String(end),bot_id:'test',text:'Codex-Test1 Daily private'};
  const result = await check(async (method,p) => {
    if (method === 'conversations.info') return {channel:info};
    assert.equal(method,'conversations.history');
    if (!p.cursor) return {messages:[message],response_metadata:{next_cursor:'next'}};
    return {messages:[message,{ts:String(p.oldest)},{...message,ts:String(end+1),bot_id:null}]};
  },'daily',now);
  assert.equal(result.posts,1);
  assert.equal(result.candidates,1);
  assert(!JSON.stringify(result).includes('private'));
});
test('incomplete weekly results fail closed',async () => {
  await assert.rejects(check(async method => method === 'conversations.info' ?
    {channel:info} : {messages:[],has_more:true},'weekly',now),/Incomplete/);
});
