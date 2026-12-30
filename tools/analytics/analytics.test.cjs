const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const html = readFileSync(__dirname+'/index.html','utf8');
const script = html.split('<script>')[1].split('</script>')[0];
new vm.Script(script);
const {parse, summarize, mean, header} = vm.runInNewContext(
  script.split('const $ =')[0]+';({parse,summarize,mean,header})');
const row = '2026-02-28,orbit,human,game_completed,3,v1,beta,2,200';
const csv = (...rows) => [header,...rows].join('\r\n');

test('BOM, quoted fields, literal markup and empty export', () => {
  assert.equal(parse(header).length,0);
  const [record] = parse('\uFEFF'+csv(row.replace('v1','"<img>,""a"""'),''));
  assert.equal(record.build,'<img>,"a"');
  assert.doesNotMatch(script,/innerHTML|insertAdjacentHTML|document.write/);
});

test('invalid input rejects the entire import', () => {
  for (const bad of ['02-30','02-29']) assert.throws(() => parse(csv(row,row.replace('02-28',bad))));
  for (const [i,v] of [[1,''],[2,'bot'],[3,'runtime_error'],[4,'1000'],[5,'"oops'],
      [6,'live'],[7,'1.2'],[8,'172801'],[8,'-1'],[8,'9007199254740992']]) {
    const fields = row.split(',');
    fields[i] = v;
    assert.throws(() => parse(csv(row,fields.join(','))));
  }
  assert.throws(() => parse(csv(row)+','));
  assert.throws(() => parse('user,'+csv(row)));
});

test('weighted duration, stage, starts and inclusive filters', () => {
  const rows = parse(csv(row,
    '2026-02-28,orbit,human,game_abandoned,1,v1,beta,1,10',
    '2026-02-28,orbit,human,stage_reached,4,v1,beta,2,0',
    '2026-02-28,orbit,human,game_started,0,v1,beta,8,0',
    '2026-03-01,nova,test,game_started,0,v2,dev,5,0'));
  const result = summarize(rows,{});
  assert.equal(mean(result.all),70);
  assert.equal(result.days.get('2026-02-28').peak,4);
  assert.equal(result.stages.get(4),2);
  assert.equal(result.all.human,8);
  for (const f of [{game:'nova'},{lane:'dev'},{build:'v2'},{mode:'automated'},
      {mode:'test'},{from:'2026-03-01',to:'2026-03-01'}]) {
    const {all} = summarize(rows,f);
    assert.equal(all.automated,5);
    assert.equal(mean(all),null);
  }
  assert.equal(summarize(rows,{mode:'human'}).all.automated,0);
});
