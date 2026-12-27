import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import assert from 'node:assert/strict';

const questions = [
  ['Start A Run', 'Why did I begin on a later level?'],
  ['Basic Controls', 'Which key freezes play?'],
  ['Move Early, Not Late', 'Should I dodge at the last second?'],
  ['Know When To Stop Shooting', 'Why does hammering fire not produce more bullets?'],
  ['Recent Replays', 'Can I watch my previous attempts on this device?'],
  ['Bug Report', 'Where do I flag a graphical glitch?'],
  ['Shell And Presentation', 'Who draws the cabinet frame?'],
  ['Shared Contracts', 'What declares pack capability flags?'],
  ['Preflight Coverage', 'Which check catches an unregistered Supabase table?'],
  ['Future Tables', 'What safeguards should new YouTube posting records have?'],
  ['Current Vocabulary', 'What are the four skill labels called?'],
  ['Distribution Evidence', 'How should I interpret seeded persona runs?'],
];
const revision = 'f4f64ac7a816484a13bd85067a39f5b91a8fc564';
const model = 'qwen3-embedding:0.6b';
const cards = ['player-guide.json', 'platinum-guide.json'].flatMap(file =>
  JSON.parse(execFileSync('git', ['show', revision + ':' + file])).sections
    .flatMap(section => section.cards ?? []));
const titles = cards.map(c => c.title);
assert.equal(new Set(titles).size, 25);
for (const [gold] of questions) assert(titles.includes(gold));
const docs = cards.map(c => c.title + ' ' + c.body);

const tokens = s => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];
function lexical() {
  const rows = docs.map(tokens);
  const avg = rows.flat().length / rows.length;
  const df = new Map();
  for (const row of rows) for (const t of new Set(row)) df.set(t, (df.get(t) ?? 0) + 1);
  return q => {
    const terms = tokens(q);
    return rows.map(row => terms.reduce((sum, t) => {
      const tf = row.filter(x => x === t).length;
      if (!tf) return sum;
      const idf = Math.log((rows.length + 1) / (df.get(t) + 0.5));
      return sum + idf * tf * 2.2 / (tf + 1.2 * (0.25 + 0.75 * row.length / avg));
    }, 0));
  };
}

async function embed(input) {
  const res = await fetch('http://127.0.0.1:11434/api/embed', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(30000),
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({model, input, truncate:false, keep_alive:'30s',
      options:{num_thread:2, num_batch:128}})
  });
  if (!res.ok) throw Error(await res.text());
  const {embeddings} = await res.json();
  assert.equal(embeddings.length, input.length);
  return embeddings.map(v => {
    assert.equal(v.length, 1024);
    const norm = Math.hypot(...v);
    assert(Number.isFinite(norm) && norm > 0);
    return v.map(x => x / norm);
  });
}
async function dense() {
  const vectors = [];
  for (let i = 0; i < docs.length; i += 4)
    vectors.push(...await embed(docs.slice(i, i + 4)));
  return async q => {
    const [v] = await embed([q]);
    return vectors.map(row => row.reduce((sum, x, i) => sum + x * v[i], 0));
  };
}

for (const build of [lexical, dense]) {
  const start = performance.now();
  const search = await build();
  const indexMs = performance.now() - start;
  const ranks = [], times = [];
  for (const [gold, q] of questions) {
    const t = performance.now();
    const scores = await search(q);
    const order = titles.map((_, i) => i).sort((a,b) => scores[b] - scores[a]);
    times.push(performance.now() - t);
    const rank = order.indexOf(titles.indexOf(gold)) + 1;
    ranks.push(rank);
    console.log(gold, rank, titles[order[0]], times.at(-1).toFixed(3));
  }
  times.sort((a,b) => a-b);
  console.log(build.name, {indexMs, medianMs:(times[5]+times[6])/2, maxMs:times.at(-1),
    top1:ranks.filter(r => r === 1).length, top3:ranks.filter(r => r <= 3).length,
    mrr:ranks.reduce((s,r) => s + 1/r, 0)/ranks.length});
}
