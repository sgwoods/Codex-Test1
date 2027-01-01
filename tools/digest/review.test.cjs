const test = require('node:test');
const assert = require('node:assert/strict');
const {windowFor,historicalWindow,draft} = require('./review.cjs');
const {pending} = require('./shadow.cjs');
test('quiet outstanding feedback stays private and does not trigger delivery',()=>{
  const range=historicalWindow('weekly','2027-01-04');
  const data={commits:[],pulls:[],issues:[{number:7,title:'private detail',state:'open',labels:[{name:'feedback'}]}]};
  assert.match(draft(range,data),/Outstanding tagged feedback now \(1\)\n- #7 private detail/);
  assert.equal(require('./review.cjs').preview(range,data),'');
});
test('Monday includes feedback-only updates without publishing private titles',()=>{
  const range=historicalWindow('weekly','2027-01-04');
  const data={commits:[],pulls:[],issues:[{title:'private',labels:[{name:'triage'}],updated_at:range.start}]};
  const text=require('./review.cjs').preview(range,data);
  assert.match(text,/Feedback activity: 1/);
  assert.doesNotMatch(text,/private/);
  assert.match(draft(range,data),/human review required/);
});
test('Monday adds weekly once, and retries only missing output', () => {
  const monday = new Date('2027-01-04T14:01:00Z');
  assert.deepEqual(pending(monday,()=>false).map(j=>j.name),['daily-2027-01-04.txt','weekly-2027-01-04.txt']);
  assert.equal(pending(monday,n=>n.startsWith('daily'))[0].range.period,'weekly');
  assert.equal(pending(monday,()=>true).length,0);
  const tuesday = new Date('2027-01-05T14:01:00Z');
  assert.deepEqual(pending(tuesday,()=>false).map(j=>j.name),['daily-2027-01-05.txt','weekly-2027-01-04.txt']);
  assert.deepEqual(pending(tuesday,n=>n.startsWith('weekly')).map(j=>j.name),['daily-2027-01-05.txt']);
  assert.equal(pending(new Date('2027-01-04T13:59:00Z'),()=>false).length,1);
});

test('late merges cannot erase openings; edits alone do not trigger Slack', () => {
  const range = historicalWindow('daily','2026-12-29');
  const data = {url:'repo',commits:[],pulls:[],issues:[{title:'Edit',updated_at:range.start}]};
  assert.match(draft(range,data),/Slack: skip/);
  data.pulls.push({number:269,title:'Research',created_at:range.start,merged_at:range.end});
  const text = draft(range,data);
  assert.match(text,/PRs opened: 1; merged: 0/);
  assert.match(text,/not merged by cutoff\) \(1\)/);
  assert.match(text,/human review required/);
});

test('explicit Toronto end dates align seven days across DST and reject silent rollover', () => {
  const week = historicalWindow('weekly','2026-03-09');
  let cursor = week.start;
  for (let day=3; day<=9; day++) {
    const daily = historicalWindow('daily','2026-03-0'+day);
    assert.equal(daily.start,cursor);
    cursor = daily.end;
  }
  assert.equal(cursor,week.end);
  assert.equal(cursor,'2026-03-09T13:00:00.000Z');
  assert.throws(()=>historicalWindow('weekly','2026-03-08'));
  assert.throws(()=>historicalWindow('daily','2026-02-30'));
  assert.throws(()=>historicalWindow('daily',undefined));
});

test('daily uses the last completed Toronto day across DST', () => {
  const at = t => windowFor('daily',new Date(t));
  assert.equal(at('2026-03-08T12:59:59Z').end,'2026-03-07T14:00:00.000Z');
  assert.deepEqual(at('2026-03-08T13:00:00Z'),{
    period:'daily',start:'2026-03-07T14:00:00.000Z',end:'2026-03-08T13:00:00.000Z'
  });
  const fall = at('2026-11-01T14:00:00Z');
  assert.equal(Date.parse(fall.end)-Date.parse(fall.start),25*3600000);
});

test('weekly rolls Monday at 09:00, not midnight', () => {
  const before = windowFor('weekly',new Date('2026-11-02T13:59:59Z'));
  const after = windowFor('weekly',new Date('2026-11-02T14:00:00Z'));
  assert.equal(before.end,after.start);
  assert.equal(after.start,'2026-10-26T13:00:00.000Z');
  assert.equal(after.end,'2026-11-02T14:00:00.000Z');
});

test('half-open window, release separation, PR deduplication and feedback links', () => {
  const range = windowFor('weekly',new Date('2026-11-02T14:00:00Z'));
  const {start,end} = range;
  const output = draft(range,{
    url:'repo', pulls:[{number:5,title:'Fix',body:'private fixes #2 &#39; see #39',html_url:'pr',
      merged_at:start,merge_commit_sha:'abc'}],
    issues:[{number:2,title:'Bug',html_url:'issue',updated_at:start,state:'open'},
      {number:39,title:'unrelated'},{number:5,pull_request:{},updated_at:start}],
    commits:[{sha:'abc',title:'duplicate',date:start},{sha:'def',title:'direct',date:start},
      {sha:'ghi',title:'later',date:end}],
    verifiedReleases:[{date:start,lane:'dev',version:'123',playUrl:'play'}]
  });
  assert.match(output,/dev 123 play/);
  assert.match(output,/Merged \(not release evidence\) \(1\)/);
  assert.match(output,/direct repo\/commit\/def/);
  assert.match(output,/#2 Bug issue -> pr/);
  assert.doesNotMatch(output,/private|duplicate|later|unrelated/);
});
